const unpaved = new Set(['unpaved', 'gravel', 'fine_gravel', 'compacted', 'dirt', 'earth', 'ground', 'grass', 'sand', 'mud', 'clay', 'pebblestone']);

function key(point) {
  return point.join(',');
}

function vector(a, b) {
  const latitude = (a[1] + b[1]) / 2 * Math.PI / 180;
  return [(b[0] - a[0]) * Math.cos(latitude), b[1] - a[1]];
}

function turnAngle(a, b) {
  const [x, y] = a;
  const [u, v] = b;
  return Math.atan2(Math.abs(x * v - y * u), x * u + y * v) * 180 / Math.PI;
}

export function findStretches(features, settings) {
  const pieces = features.filter(({ properties: p }) => p.grade >= settings.grade
    && !unpaved.has(p.surface) && !(settings.hideBusy && ['primary', 'secondary'].includes(p.highway)));
  const starts = new Map();
  pieces.forEach((piece, index) => {
    const start = key(piece.geometry.coordinates[0]);
    if (!starts.has(start)) starts.set(start, []);
    starts.get(start).push(index);
  });
  const next = pieces.map((piece, index) => {
    if (settings.stop && piece.properties.stop) return -1;
    const coords = piece.geometry.coordinates;
    const end = coords.at(-1);
    const incoming = vector(coords.at(-2), end);
    const choices = (starts.get(key(end)) ?? []).filter((i) => i !== index).map((i) => {
      const candidate = pieces[i];
      const points = candidate.geometry.coordinates;
      return { index: i, same: Boolean(piece.properties.name && piece.properties.name === candidate.properties.name),
        angle: turnAngle(incoming, vector(points[0], points[1])) };
    });
    choices.sort((a, b) => Number(b.same) - Number(a.same) || a.angle - b.angle || a.index - b.index);
    const best = choices[0];
    return best && (best.same || best.angle < 45) ? best.index : -1;
  });
  const hasIncoming = new Set(next.filter((index) => index >= 0));
  const used = new Set();
  const stretches = [];
  function collect(start) {
    const chain = [];
    for (let i = start; i >= 0 && !used.has(i); i = next[i]) {
      used.add(i);
      chain.push(pieces[i]);
    }
    if (!chain.length) return;
    const length = chain.reduce((sum, p) => sum + p.properties.length, 0);
    if (length * 3.28084 < settings.minLength) return;
    const drop = chain.reduce((sum, p) => sum + p.properties.drop, 0);
    const name = chain.find((p) => p.properties.name)?.properties.name || 'Unnamed road';
    stretches.push({ pieces: chain, name, length, drop, grade: drop / length * 100,
      direction: chain[0].properties.direction });
  }
  pieces.forEach((_, i) => { if (!hasIncoming.has(i)) collect(i); });
  pieces.forEach((_, i) => { if (!used.has(i)) collect(i); });
  return stretches.sort((a, b) => b.length * b.grade - a.length * a.grade);
}
