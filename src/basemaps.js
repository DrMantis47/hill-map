import L from 'leaflet';

export function createBasemaps() {
  return {
    street: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      className: 'grayscale',
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    }),
    satellite: L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}', {
      maxNativeZoom: 16,
      maxZoom: 19,
      attribution: '<a href="https://www.usgs.gov/">USGS</a> imagery',
    }),
  };
}
