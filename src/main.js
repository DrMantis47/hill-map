import 'leaflet/dist/leaflet.css';
import './style.css';
import L from 'leaflet';
import { towns } from '../town.config.js';
import { createBasemaps } from './basemaps.js';
import { findStretches } from './runs.js';

let townId = 'longmont';
const map = L.map('map', {
  zoomSnap: 1,
  zoomDelta: 1,
  preferCanvas: true,
}).setView(towns[townId].center, towns[townId].zoom);
map.attributionControl.addAttribution('<a href="https://www.usgs.gov/">USGS</a> elevation');

const basemaps = createBasemaps();
let activeLayer = basemaps.street.addTo(map);
const buttons = document.querySelectorAll('[data-basemap]');

for (const button of buttons) {
  button.addEventListener('click', () => {
    const nextLayer = basemaps[button.dataset.basemap];
    if (nextLayer === activeLayer) return;

    map.removeLayer(activeLayer);
    activeLayer = nextLayer.addTo(map);
    for (const other of buttons) {
      other.setAttribute('aria-pressed', String(other === button));
    }
  });
}

new ResizeObserver(() => map.invalidateSize()).observe(document.getElementById('map'));

const byId = (id) => document.getElementById(id);
const filterPanel = byId('filter-panel');
const filterButton = byId('open-filters');

function setFiltersOpen(open) {
  filterPanel.classList.toggle('hidden', !open);
  filterButton.setAttribute('aria-expanded', String(open));
}

filterButton.addEventListener('click', () => setFiltersOpen(true));
byId('close-filters').addEventListener('click', () => {
  setFiltersOpen(false);
  filterButton.focus();
});
map.on('click', () => setFiltersOpen(false));
window.matchMedia('(min-width: 768px) and (min-height: 501px)').addEventListener('change', () => setFiltersOpen(false));

const roadLayer = L.layerGroup().addTo(map);
const stretchLayer = L.layerGroup().addTo(map);
const feet = (meters) => Math.round(meters * 3.28084).toLocaleString('en-US');
const latLngs = (piece) => piece.geometry.coordinates.map(([lon, lat]) => [lat, lon]);
const color = (grade) => grade >= 10 ? '#ef4444' : grade >= 6 ? '#fb923c' : '#fde047';

function popup(stretch) {
  const content = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = stretch.name;
  content.append(title);
  for (const line of [
    `Length: ${feet(stretch.length)} ft`,
    `Average grade: ${stretch.grade.toFixed(1)}%`,
    `Drop: ${feet(stretch.drop)} ft`,
    `Downhill: ${stretch.direction}`,
  ]) {
    const row = document.createElement('div');
    row.textContent = line;
    content.append(row);
  }
  return content;
}

function stretchPoints(stretch) {
  return stretch.pieces.flatMap((piece, index) => latLngs(piece).slice(index ? 1 : 0));
}

function render(features) {
  const settings = {
    minLength: Number(byId('length').value),
    grade: Number(byId('grade').value),
    stop: byId('stop').checked,
    hideBusy: byId('busy').checked,
  };
  byId('length-value').textContent = ` · ${settings.minLength.toLocaleString('en-US')} ft`;
  byId('grade-value').textContent = ` · ${settings.grade}%`;
  const stretches = findStretches(features, settings);
  byId('count').textContent = `${stretches.length} matching stretches`;
  stretchLayer.clearLayers();
  byId('best').replaceChildren();
  for (const [index, stretch] of stretches.entries()) {
    const points = stretchPoints(stretch);
    const line = L.polyline(points, {
      color: color(stretch.grade),
      weight: stretch.grade >= 10 ? 8 : stretch.grade >= 6 ? 6 : 4,
      opacity: 0.95,
    }).addTo(stretchLayer).bindPopup(() => popup(stretch));
    L.circleMarker(points[0], {
      radius: 4, color: '#475569', weight: 1, fillColor: '#fff', fillOpacity: 1, interactive: false,
    }).addTo(stretchLayer);
    if (index >= 12) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'min-h-11 shrink-0 rounded-lg bg-slate-800 px-3 py-1 text-left text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-amber-400';
    const title = document.createElement('span');
    title.className = 'block text-sm leading-5 font-semibold';
    title.textContent = stretch.name;
    const details = document.createElement('span');
    details.className = 'block text-xs leading-4 text-slate-300 md:[@media(min-height:501px)]:text-sm';
    details.textContent = `${feet(stretch.length)} ft · ${stretch.grade.toFixed(1)}%`;
    button.append(title, details);
    button.addEventListener('click', () => {
      setFiltersOpen(false);
      map.fitBounds(line.getBounds(), { padding: [30, 30], maxZoom: 17 });
      line.openPopup(line.getBounds().getCenter());
    });
    byId('best').append(button);
  }
}

const cache = new Map();
let features = [];
let request = 0;
let frame;
const townSelect = byId('town');
for (const [id, town] of Object.entries(towns)) {
  townSelect.add(new Option(town.name, id));
}
townSelect.value = townId;

async function loadTown(id) {
  const currentRequest = ++request;
  townId = id;
  const town = towns[id];
  byId('title').textContent = `${town.name} hills`;
  document.title = `${town.name} hills`;
  byId('map-section').setAttribute('aria-label', `${town.name} map`);
  byId('count').textContent = 'Loading stretches…';
  features = [];
  roadLayer.clearLayers();
  stretchLayer.clearLayers();
  byId('best').replaceChildren();
  setFiltersOpen(false);
  map.setView(town.center, town.zoom, { animate: false });
  try {
    if (!cache.has(id)) {
      const response = await fetch(`${import.meta.env.BASE_URL}${town.data}`);
      if (!response.ok) throw new Error('Road data could not be loaded.');
      const data = await response.json();
      if (!Array.isArray(data.features)) throw new Error('Invalid road data.');
      cache.set(id, data.features);
    }
    if (currentRequest !== request) return;
    features = cache.get(id);
    L.geoJSON({ type: 'FeatureCollection', features }, {
      interactive: false,
      style: { color: '#64748b', weight: 1.5, opacity: 0.38 },
    }).addTo(roadLayer);
    render(features);
  } catch (error) {
    if (currentRequest !== request) return;
    byId('count').textContent = 'Road data could not be loaded. Try selecting the city again.';
    console.error(error);
  }
}

townSelect.addEventListener('change', () => loadTown(townSelect.value));
for (const id of ['length', 'grade', 'stop', 'busy']) {
  byId(id).addEventListener('input', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { if (features.length) render(features); });
  });
}
loadTown(townId);
