import 'leaflet/dist/leaflet.css';
import './style.css';
import L from 'leaflet';
import town from '../town.config.js';
import { createBasemaps } from './basemaps.js';

const map = L.map('map', {
  zoomSnap: 1,
  zoomDelta: 1,
}).setView(town.center, town.zoom);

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
