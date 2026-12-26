export const towns = {
  longmont: {
    name: 'Longmont',
    bounds: { south: 40.12, west: -105.18, north: 40.22, east: -105.05 },
    center: [40.17, -105.105],
    zoom: 13,
    data: 'roads.geojson',
  },
  loveland: {
    name: 'Loveland',
    bounds: { south: 40.36, west: -105.17, north: 40.46, east: -105.04 },
    center: [40.40, -105.08],
    zoom: 13,
    data: 'loveland-roads.geojson',
  },
};

export default towns.longmont;
