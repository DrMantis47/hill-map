import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fromArrayBuffer } from 'geotiff';
import { towns } from '../town.config.js';

const townId = process.argv[2] ?? 'longmont';
const town = towns[townId];
if (!town) throw new Error(`Unknown town: ${townId}. Choose ${Object.keys(towns).join(' or ')}.`);
const prefix = townId === 'longmont' ? '' : `${townId}-`;

const radians = (degrees) => degrees * Math.PI / 180;
const earthRadius = 6371000;

function distance(a, b) {
  const lat1 = radians(a[1]);
  const lat2 = radians(b[1]);
  const dLat = lat2 - lat1;
  const dLon = radians(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.min(1, Math.sqrt(h)));
}

function direction(a, b) {
  const lat1 = radians(a[1]);
  const lat2 = radians(b[1]);
  const dLon = radians(b[0] - a[0]);
  const angle = Math.atan2(Math.sin(dLon) * Math.cos(lat2),
    Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon));
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(Math.round(angle * 180 / Math.PI / 45) + 8) % 8];
}

async function readOsm(file) {
  let contents;
  try {
    contents = await readFile(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(`Missing ${file}. Download the raw OSM JSON export into the project folder.`);
    throw error;
  }
  const data = JSON.parse(contents.replace(/^\uFEFF/, ''));
  if (!Array.isArray(data.elements)) throw new Error(`${file} must contain an OSM elements array.`);
  if (data.remark) throw new Error(`${file} contains an Overpass error: ${data.remark}`);
  return data.elements;
}

async function loadElevation() {
  const { west, south, east, north } = town.bounds;
  const url = new URL('https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage');
  url.search = new URLSearchParams({
    f: 'image', format: 'tiff', pixelType: 'F32', bboxSR: '4326', imageSR: '4326',
    bbox: [west, south, east, north].join(','), size: '1300,1000',
  }).toString();
  // Avoid reusing a cached gateway timeout when retrying the USGS export.
  url.searchParams.set('_retry', String(Date.now()));
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(180000) });
  if (!response.ok) throw new Error(`USGS elevation request failed: HTTP ${response.status}. Try again later.`);
  const tiff = await fromArrayBuffer(await response.arrayBuffer());
  const image = await tiff.getImage();
  const [westEdge, southEdge, eastEdge, northEdge] = image.getBoundingBox();
  const width = image.getWidth();
  const height = image.getHeight();
  const values = await image.readRasters({ samples: [0], interleave: true });
  const noData = image.getGDALNoData();
  return ([lon, lat]) => {
    const x = (lon - westEdge) / (eastEdge - westEdge) * width - 0.5;
    const y = (northEdge - lat) / (northEdge - southEdge) * height - 0.5;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    if (x0 < 0 || y0 < 0 || x0 + 1 >= width || y0 + 1 >= height) return null;
    const samples = [values[y0 * width + x0], values[y0 * width + x0 + 1],
      values[(y0 + 1) * width + x0], values[(y0 + 1) * width + x0 + 1]];
    if (samples.some((value) => !Number.isFinite(value) || value === noData)) return null;
    const dx = x - x0;
    const dy = y - y0;
    return samples[0] * (1 - dx) * (1 - dy) + samples[1] * dx * (1 - dy)
      + samples[2] * (1 - dx) * dy + samples[3] * dx * dy;
  };
}

function splitRoad(points) {
  const lengths = points.slice(1).map((point, i) => distance(points[i], point));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  if (!total) return [];
  const count = Math.max(1, Math.round(total / 50));
  const pieces = [];
  let piece = [points[0]];
  let traveled = 0;
  let boundary = 1;
  for (let i = 0; i < lengths.length; i++) {
    const length = lengths[i];
    if (!length) continue;
    while (boundary < count && traveled + length >= total * boundary / count) {
      const fraction = (total * boundary / count - traveled) / length;
      const a = points[i];
      const b = points[i + 1];
      const point = [a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction];
      piece.push(point);
      pieces.push({ coordinates: piece, length: total / count });
      piece = [point];
      boundary++;
    }
    piece.push(points[i + 1]);
    traveled += length;
  }
  if (piece.length > 1) pieces.push({ coordinates: piece, length: total / count });
  return pieces;
}

// Measure distance to each line segment in a local meter-based coordinate system.
function nearSegment(point, a, b) {
  const scaleX = earthRadius * Math.cos(radians(point[1])) * Math.PI / 180;
  const scaleY = earthRadius * Math.PI / 180;
  const ax = (a[0] - point[0]) * scaleX;
  const ay = (a[1] - point[1]) * scaleY;
  const dx = (b[0] - a[0]) * scaleX;
  const dy = (b[1] - a[1]) * scaleY;
  const t = dx || dy ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy) <= 1;
}

function indexStops(elements) {
  const cells = new Map();
  for (const node of elements) {
    if (node.type !== 'node' || !['stop', 'traffic_signals'].includes(node.tags?.highway)) continue;
    const key = `${Math.floor(node.lon * 1000)},${Math.floor(node.lat * 1000)}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push([node.lon, node.lat]);
  }
  return cells;
}

function hasStop(coordinates, cells) {
  const xs = coordinates.map((p) => p[0]);
  const ys = coordinates.map((p) => p[1]);
  // Include a one-meter margin around the piece.
  for (let x = Math.floor((Math.min(...xs) - 0.00002) * 1000); x <= Math.floor((Math.max(...xs) + 0.00002) * 1000); x++) {
    for (let y = Math.floor((Math.min(...ys) - 0.00001) * 1000); y <= Math.floor((Math.max(...ys) + 0.00001) * 1000); y++) {
      for (const stop of cells.get(`${x},${y}`) ?? []) {
        if (coordinates.slice(1).some((b, i) => nearSegment(stop, coordinates[i], b))) return true;
      }
    }
  }
  return false;
}

async function main() {
  const roads = await readOsm(`${prefix}roads-raw.json`);
  const stops = indexStops(await readOsm(`${prefix}stops-raw.json`));
  console.log('Requesting USGS elevation data...');
  const elevation = await loadElevation();
  const features = [];
  const round = (number) => Math.round(number * 100) / 100;
  for (const road of roads) {
    const tags = road.tags ?? {};
    if (road.type !== 'way' || !Array.isArray(road.geometry) || !tags.highway) continue;
    if (['bridge', 'tunnel'].some((tag) => tags[tag] && tags[tag] !== 'no')) continue;
    if (road.geometry.some((p) => !Number.isFinite(p.lon) || !Number.isFinite(p.lat))) continue;
    const points = road.geometry.map((p) => [p.lon, p.lat]);
    if (points.length < 2) continue;
    for (const piece of splitRoad(points)) {
      if (piece.length < 20) continue;
      const coordinates = piece.coordinates;
      const first = elevation(coordinates[0]);
      const last = elevation(coordinates.at(-1));
      if (first === null || last === null) continue;
      const drop = Math.abs(first - last);
      if (first < last) coordinates.reverse();
      const downhill = direction(coordinates[0], coordinates.at(-1));
      const stop = hasStop(coordinates, stops);
      features.push({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: coordinates.map((p) => p.map((n) => Number(n.toFixed(5)))) },
        properties: {
          name: tags.name ?? '', highway: tags.highway, surface: tags.surface ?? '',
          length: round(piece.length), grade: round(drop / piece.length * 100),
          drop: round(drop), direction: downhill, stop,
        },
      });
    }
  }
  await mkdir('public', { recursive: true });
  await writeFile(`public/${town.data}`, JSON.stringify({ type: 'FeatureCollection', features }));
  console.log(`Wrote public/${town.data} with ${features.length} road pieces.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
