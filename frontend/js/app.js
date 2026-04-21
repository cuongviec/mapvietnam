'use strict';

const PMTILES_URL = '/data/vietnam.pmtiles';

const VIETNAM_CENTER = [108.2, 16.05];
const VIETNAM_BOUNDS = [[102.14, 8.18], [109.46, 23.39]];

// ── Dữ liệu đảo Hoàng Sa & Trường Sa ──────────────────────────────────────
const ISLANDS_GEOJSON = {
  type: 'FeatureCollection',
  features: [
    // ── Hoàng Sa (Paracel Islands) ─────────────────────────────────────────
    { type:'Feature', properties:{ name:'Đảo Phú Lâm', group:'hoangsa', size:'large' }, geometry:{ type:'Point', coordinates:[112.352, 16.839] } },
    { type:'Feature', properties:{ name:'Đảo Hoàng Sa', group:'hoangsa', size:'medium' }, geometry:{ type:'Point', coordinates:[111.613, 16.519] } },
    { type:'Feature', properties:{ name:'Đảo Tri Tôn', group:'hoangsa', size:'medium' }, geometry:{ type:'Point', coordinates:[111.208, 15.787] } },
    { type:'Feature', properties:{ name:'Đảo Linh Côn', group:'hoangsa', size:'medium' }, geometry:{ type:'Point', coordinates:[112.720, 16.680] } },
    { type:'Feature', properties:{ name:'Đảo Cây', group:'hoangsa', size:'small' }, geometry:{ type:'Point', coordinates:[112.267, 16.988] } },
    { type:'Feature', properties:{ name:'Đảo Duy Mộng', group:'hoangsa', size:'small' }, geometry:{ type:'Point', coordinates:[111.738, 16.457] } },
    { type:'Feature', properties:{ name:'Đảo Quang Ảnh', group:'hoangsa', size:'small' }, geometry:{ type:'Point', coordinates:[111.457, 16.450] } },
    { type:'Feature', properties:{ name:'Đảo Hữu Nhật', group:'hoangsa', size:'small' }, geometry:{ type:'Point', coordinates:[111.563, 16.530] } },
    // ── Trường Sa (Spratly Islands) ────────────────────────────────────────
    { type:'Feature', properties:{ name:'Đảo Trường Sa Lớn', group:'truongsa', size:'large' }, geometry:{ type:'Point', coordinates:[111.920, 8.643] } },
    { type:'Feature', properties:{ name:'Đảo Song Tử Tây', group:'truongsa', size:'large' }, geometry:{ type:'Point', coordinates:[114.333, 11.432] } },
    { type:'Feature', properties:{ name:'Đảo Nam Yết', group:'truongsa', size:'medium' }, geometry:{ type:'Point', coordinates:[114.358, 10.180] } },
    { type:'Feature', properties:{ name:'Đảo Sơn Ca', group:'truongsa', size:'medium' }, geometry:{ type:'Point', coordinates:[114.462, 10.380] } },
    { type:'Feature', properties:{ name:'Đảo Sinh Tồn', group:'truongsa', size:'medium' }, geometry:{ type:'Point', coordinates:[114.330, 9.883] } },
    { type:'Feature', properties:{ name:'Đảo An Bang', group:'truongsa', size:'medium' }, geometry:{ type:'Point', coordinates:[112.918, 7.875] } },
    { type:'Feature', properties:{ name:'Đảo Phan Vinh', group:'truongsa', size:'small' }, geometry:{ type:'Point', coordinates:[113.673, 8.958] } },
    { type:'Feature', properties:{ name:'Đảo Trường Sa Đông', group:'truongsa', size:'small' }, geometry:{ type:'Point', coordinates:[112.596, 8.936] } },
    { type:'Feature', properties:{ name:'Đảo Tiên Nữ', group:'truongsa', size:'small' }, geometry:{ type:'Point', coordinates:[114.650, 8.892] } },
    { type:'Feature', properties:{ name:'Đá Lát', group:'truongsa', size:'small' }, geometry:{ type:'Point', coordinates:[111.677, 8.670] } },
    { type:'Feature', properties:{ name:'Bãi Tư Chính', group:'truongsa', size:'small' }, geometry:{ type:'Point', coordinates:[112.875, 8.578] } },
    { type:'Feature', properties:{ name:'Đảo Thuyền Chài', group:'truongsa', size:'small' }, geometry:{ type:'Point', coordinates:[113.191, 8.192] } },
  ]
};

// Vùng bao quanh 2 quần đảo (dùng để vẽ đường viền)
const ISLAND_ZONES_GEOJSON = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'Quần đảo Hoàng Sa', group: 'hoangsa' },
      geometry: {
        type: 'Polygon',
        coordinates: [[[110.3,15.5],[113.2,15.5],[113.2,17.6],[110.3,17.6],[110.3,15.5]]]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'Quần đảo Trường Sa', group: 'truongsa' },
      geometry: {
        type: 'Polygon',
        coordinates: [[[111.0,7.5],[115.8,7.5],[115.8,12.0],[111.0,12.0],[111.0,7.5]]]
      }
    }
  ]
};

// ── Đăng ký PMTiles protocol với MapLibre ──────────────────────────────────
const protocol = new pmtiles.Protocol();
maplibregl.addProtocol('pmtiles', protocol.tile.bind(protocol));

// ── Các theme bản đồ ───────────────────────────────────────────────────────
const THEMES = {
  'Sáng':  { bg: '#f2f0ed', color: '#2563eb' },
  'Tối':   { bg: '#1a1a2e', color: '#818cf8' },
  'Vệ tinh tên': { bg: '#1a1a2e', color: '#f59e0b' },
};

let currentTheme = 'Sáng';

// ── Load style và patch tile source về local PMTiles ──────────────────────
async function loadStyle(theme) {
  const res = await fetch('/lib/osm-liberty.json');
  const style = await res.json();

  // Chỉ thay source openmaptiles → local PMTiles, GIỮ các source khác
  style.sources.openmaptiles = {
    type: 'vector',
    url: `pmtiles://${window.location.origin}${PMTILES_URL}`,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  };

  if (theme === 'Tối' || theme === 'Vệ tinh tên') applyDarkFilter(style);

  return style;
}

function applyDarkFilter(style) {
  // Đảo màu background + water sang dark mode
  style.layers.forEach(layer => {
    if (layer.type === 'background') {
      layer.paint = { 'background-color': '#1a1a2e' };
    }
  });
}

// ── Khởi tạo map ───────────────────────────────────────────────────────────
let map;

async function initMap() {
  const style = await loadStyle(currentTheme);

  map = new maplibregl.Map({
    container: 'map',
    style,
    center: VIETNAM_CENTER,
    zoom: 5.5,
    minZoom: 4,
    maxZoom: 19,
    maxBounds: [[98, 5], [118, 26]],
    attributionControl: false,
  });

  // ── Controls ─────────────────────────────────────────────────────────────
  map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
  map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right');
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
  map.addControl(new maplibregl.GeolocateControl({
    positionOptions: { enableHighAccuracy: true },
    trackUserLocation: false,
  }), 'top-right');

  // ── Coordinate display ───────────────────────────────────────────────────
  const latEl  = document.getElementById('coord-lat');
  const lngEl  = document.getElementById('coord-lng');
  const zoomEl = document.getElementById('coord-zoom');

  map.on('mousemove', e => {
    latEl.textContent  = e.lngLat.lat.toFixed(5);
    lngEl.textContent  = e.lngLat.lng.toFixed(5);
  });
  map.on('zoom', () => {
    zoomEl.textContent = map.getZoom().toFixed(1);
  });
  zoomEl.textContent = map.getZoom().toFixed(1);

  // ── Click popup ──────────────────────────────────────────────────────────
  map.on('click', e => {
    const features = map.queryRenderedFeatures(e.point);
    const f = features.find(x => x.properties && (x.properties.name || x.properties['name:vi']));
    if (!f) return;

    const name = f.properties['name:vi'] || f.properties.name || '';
    if (!name) return;

    new maplibregl.Popup({ closeButton: true, maxWidth: '240px' })
      .setLngLat(e.lngLat)
      .setHTML(`<strong>${name}</strong><br><small>${f.layer.id}</small>`)
      .addTo(map);
  });

  map.on('mouseenter', 'poi-level-1', () => map.getCanvas().style.cursor = 'pointer');
  map.on('mouseleave', 'poi-level-1', () => map.getCanvas().style.cursor = '');

  map.on('load', addIslandLayers);
}

// ── Vẽ Hoàng Sa & Trường Sa ───────────────────────────────────────────────
function addIslandLayers() {
  // Vùng bao quanh (đường viền nét đứt)
  map.addSource('island-zones', { type: 'geojson', data: ISLAND_ZONES_GEOJSON });

  map.addLayer({
    id: 'island-zone-fill-hoangsa',
    type: 'fill',
    source: 'island-zones',
    filter: ['==', ['get', 'group'], 'hoangsa'],
    paint: { 'fill-color': '#ef4444', 'fill-opacity': 0.04 }
  });
  map.addLayer({
    id: 'island-zone-fill-truongsa',
    type: 'fill',
    source: 'island-zones',
    filter: ['==', ['get', 'group'], 'truongsa'],
    paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.04 }
  });
  map.addLayer({
    id: 'island-zone-line-hoangsa',
    type: 'line',
    source: 'island-zones',
    filter: ['==', ['get', 'group'], 'hoangsa'],
    paint: { 'line-color': '#ef4444', 'line-width': 1.5, 'line-dasharray': [4, 3], 'line-opacity': 0.7 }
  });
  map.addLayer({
    id: 'island-zone-line-truongsa',
    type: 'line',
    source: 'island-zones',
    filter: ['==', ['get', 'group'], 'truongsa'],
    paint: { 'line-color': '#f59e0b', 'line-width': 1.5, 'line-dasharray': [4, 3], 'line-opacity': 0.7 }
  });
  map.addLayer({
    id: 'island-zone-label',
    type: 'symbol',
    source: 'island-zones',
    layout: {
      'text-field': ['get', 'name'],
      'text-font': ['Roboto Medium'],
      'text-size': ['interpolate', ['linear'], ['zoom'], 4, 10, 8, 13],
      'text-anchor': 'center',
      'text-justify': 'center',
    },
    paint: {
      'text-color': ['case', ['==', ['get', 'group'], 'hoangsa'], '#ef4444', '#d97706'],
      'text-halo-color': '#ffffff',
      'text-halo-width': 2.5,
    }
  });

  // Điểm đảo
  map.addSource('islands', { type: 'geojson', data: ISLANDS_GEOJSON });

  map.addLayer({
    id: 'island-circle',
    type: 'circle',
    source: 'islands',
    paint: {
      'circle-color': ['case', ['==', ['get', 'group'], 'hoangsa'], '#ef4444', '#f59e0b'],
      'circle-radius': ['case',
        ['==', ['get', 'size'], 'large'],  7,
        ['==', ['get', 'size'], 'medium'], 5,
        3
      ],
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 1.5,
      'circle-opacity': 0.9,
    }
  });

  map.addLayer({
    id: 'island-label',
    type: 'symbol',
    source: 'islands',
    minzoom: 5,
    layout: {
      'text-field': ['get', 'name'],
      'text-font': ['Roboto Regular'],
      'text-size': ['interpolate', ['linear'], ['zoom'],
        5, ['case', ['==', ['get', 'size'], 'large'], 11, 0],
        7, ['case', ['==', ['get', 'size'], 'large'], 13, ['==', ['get', 'size'], 'medium'], 12, 10],
        10, 13
      ],
      'text-anchor': 'left',
      'text-offset': [0.8, 0],
      'text-optional': true,
    },
    paint: {
      'text-color': ['case', ['==', ['get', 'group'], 'hoangsa'], '#b91c1c', '#b45309'],
      'text-halo-color': '#ffffff',
      'text-halo-width': 2,
    }
  });

  // Click popup cho đảo
  map.on('click', 'island-circle', e => {
    const p = e.features[0].properties;
    const groupLabel = p.group === 'hoangsa' ? 'Quần đảo Hoàng Sa' : 'Quần đảo Trường Sa';
    new maplibregl.Popup({ maxWidth: '200px' })
      .setLngLat(e.features[0].geometry.coordinates)
      .setHTML(`<strong>${p.name}</strong><br><small style="color:#64748b">${groupLabel}</small>`)
      .addTo(map);
  });
  map.on('mouseenter', 'island-circle', () => map.getCanvas().style.cursor = 'pointer');
  map.on('mouseleave', 'island-circle', () => map.getCanvas().style.cursor = '');
}

// ── Theme switcher ─────────────────────────────────────────────────────────
function buildThemeList() {
  const list = document.getElementById('theme-list');
  Object.entries(THEMES).forEach(([name, meta]) => {
    const item = document.createElement('div');
    item.className = 'layer-item' + (name === currentTheme ? ' active' : '');
    item.dataset.theme = name;
    item.innerHTML = `
      <span class="layer-dot" style="background:${meta.color}"></span>
      <span>${name}</span>
    `;
    item.addEventListener('click', async () => {
      if (name === currentTheme) return;
      currentTheme = name;
      document.querySelectorAll('.layer-item').forEach(el =>
        el.classList.toggle('active', el.dataset.theme === name)
      );
      const newStyle = await loadStyle(name);
      map.setStyle(newStyle);
      map.once('styledata', addIslandLayers);
    });
    list.appendChild(item);
  });
}

// ── Geocoder / tìm kiếm ───────────────────────────────────────────────────
let searchTimer = null;
const searchInput   = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  const q = searchInput.value.trim();
  if (q.length < 2) { searchResults.innerHTML = ''; return; }
  searchTimer = setTimeout(() => doSearch(q), 400);
});

async function doSearch(q) {
  const params = `q=${encodeURIComponent(q)}&countrycodes=vn&format=json&limit=5&accept-language=vi`;
  const urls = [`/nominatim/search?${params}`, `https://nominatim.openstreetmap.org/search?${params}`];
  for (const url of urls) {
    try {
      const res  = await fetch(url, { signal: AbortSignal.timeout(5000) });
      const data = await res.json();
      renderSearchResults(data);
      return;
    } catch {}
  }
  searchResults.innerHTML = '<div class="search-item">Lỗi kết nối</div>';
}

function renderSearchResults(items) {
  if (!items.length) {
    searchResults.innerHTML = '<div class="search-item search-empty">Không tìm thấy</div>';
    return;
  }
  searchResults.innerHTML = items.map(item => `
    <div class="search-item" data-lat="${item.lat}" data-lon="${item.lon}">
      ${item.display_name.split(',').slice(0, 2).join(',')}
    </div>
  `).join('');

  searchResults.querySelectorAll('.search-item[data-lat]').forEach(el => {
    el.addEventListener('click', () => {
      const lat = parseFloat(el.dataset.lat);
      const lon = parseFloat(el.dataset.lon);
      map.flyTo({ center: [lon, lat], zoom: 14, speed: 1.5 });
      searchResults.innerHTML = '';
      searchInput.value = el.textContent.trim();
    });
  });
}

document.addEventListener('click', e => {
  if (!e.target.closest('.search-box')) searchResults.innerHTML = '';
});

// ── Routing ───────────────────────────────────────────────────────────────
let routeMarkers  = [];
let allRoutes     = [];
let activeRouteIdx = 0;

const ROUTE_COLORS = ['#2563eb', '#9333ea', '#16a34a'];
const ROUTE_LABELS = ['Nhanh nhất', 'Phương án 2', 'Phương án 3'];

async function geocodeVN(query) {
  const params = `q=${encodeURIComponent(query)}&countrycodes=vn&format=json&limit=1&accept-language=vi`;
  // Ưu tiên Nominatim local, fallback sang public nếu chưa sẵn sàng
  const urls = [`/nominatim/search?${params}`, `https://nominatim.openstreetmap.org/search?${params}`];
  let lastErr;
  for (const url of urls) {
    try {
      const res  = await fetch(url, { signal: AbortSignal.timeout(5000) });
      const data = await res.json();
      if (data.length) return { lng: parseFloat(data[0].lon), lat: parseFloat(data[0].lat), name: data[0].display_name };
    } catch (e) { lastErr = e; }
  }
  throw new Error(`Không tìm thấy: "${query}"`);
}

async function fetchRoutes(a, b) {
  const url = `https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?alternatives=3&overview=full&geometries=geojson&steps=false`;
  const res  = await fetch(url);
  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes.length) throw new Error('Không tìm được tuyến đường');
  return data.routes;
}

function formatDuration(s) {
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  return h > 0 ? `${h} giờ ${m} phút` : `${m} phút`;
}
function formatDistance(m) {
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`;
}

function clearRoute() {
  ['route-inactive-casing','route-inactive','route-active-casing','route-active'].forEach(id => {
    if (map.getLayer(id)) map.removeLayer(id);
  });
  if (map.getSource('routes')) map.removeSource('routes');
  routeMarkers.forEach(m => m.remove());
  routeMarkers = [];
  allRoutes = [];
  const info = document.getElementById('route-info');
  info.className = '';
  info.innerHTML = '';
  document.getElementById('route-clear-btn').style.display = 'none';
}

function buildRoutesGeoJSON(routes, activeIdx) {
  return {
    type: 'FeatureCollection',
    features: routes.map((r, i) => ({
      type: 'Feature',
      properties: { index: i, active: i === activeIdx, color: ROUTE_COLORS[i] || '#64748b' },
      geometry: r.geometry
    }))
  };
}

function drawRoutes(routes, startPt, endPt, activeIdx = 0) {
  clearRoute();
  allRoutes     = routes;
  activeRouteIdx = activeIdx;

  // Single source, all routes as FeatureCollection
  map.addSource('routes', { type: 'geojson', data: buildRoutesGeoJSON(routes, activeIdx) });

  // Inactive routes (below active)
  map.addLayer({ id: 'route-inactive-casing', type: 'line', source: 'routes',
    filter: ['!=', ['get', 'active'], true],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#ffffff', 'line-width': 7, 'line-opacity': 0.6 }
  });
  map.addLayer({ id: 'route-inactive', type: 'line', source: 'routes',
    filter: ['!=', ['get', 'active'], true],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-width': 4, 'line-opacity': 0.45 }
  });

  // Active route (on top)
  map.addLayer({ id: 'route-active-casing', type: 'line', source: 'routes',
    filter: ['==', ['get', 'active'], true],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#ffffff', 'line-width': 10, 'line-opacity': 0.9 }
  });
  map.addLayer({ id: 'route-active', type: 'line', source: 'routes',
    filter: ['==', ['get', 'active'], true],
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-width': 6, 'line-opacity': 1 }
  });

  // Click inactive route → select it
  map.on('click', 'route-inactive', e => selectRoute(e.features[0].properties.index));
  map.on('mouseenter', 'route-inactive', () => map.getCanvas().style.cursor = 'pointer');
  map.on('mouseleave', 'route-inactive', () => map.getCanvas().style.cursor = '');

  // Start / End markers
  const mkEl = (color, label) => {
    const el = document.createElement('div');
    el.style.cssText = `width:16px;height:16px;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.35)`;
    el.title = label;
    return el;
  };
  routeMarkers.push(new maplibregl.Marker({ element: mkEl('#22c55e', startPt.name) }).setLngLat([startPt.lng, startPt.lat]).addTo(map));
  routeMarkers.push(new maplibregl.Marker({ element: mkEl('#ef4444', endPt.name)   }).setLngLat([endPt.lng,   endPt.lat  ]).addTo(map));

  // Fit all routes
  const allCoords = routes.flatMap(r => r.geometry.coordinates);
  const bounds = allCoords.reduce((b, c) => b.extend(c), new maplibregl.LngLatBounds(allCoords[0], allCoords[0]));
  map.fitBounds(bounds, { padding: { top: 60, bottom: 60, left: 320, right: 60 } });

  renderRouteCards(routes, activeIdx);
  document.getElementById('route-clear-btn').style.display = 'block';
}

function selectRoute(idx) {
  activeRouteIdx = idx;
  map.getSource('routes').setData(buildRoutesGeoJSON(allRoutes, idx));
  renderRouteCards(allRoutes, idx);
}

function renderRouteCards(routes, activeIdx) {
  const fastest  = routes[0].duration;
  const info = document.getElementById('route-info');
  info.innerHTML = routes.map((r, i) => {
    const diffMin = Math.round((r.duration - fastest) / 60);
    const badge   = i === 0 ? `<span class="rc-badge rc-fastest">Nhanh nhất</span>`
                  : `<span class="rc-badge">+${diffMin} phút</span>`;
    return `
      <div class="route-card ${i === activeIdx ? 'route-card--active' : ''}" data-idx="${i}">
        <div class="rc-left">
          <span class="rc-dot" style="background:${ROUTE_COLORS[i] || '#64748b'}"></span>
          <div>
            <div class="rc-label">${ROUTE_LABELS[i] || 'Phương án ' + (i+1)}</div>
            <div class="rc-sub">${formatDistance(r.distance)}</div>
          </div>
        </div>
        <div class="rc-right">
          <div class="rc-time">${formatDuration(r.duration)}</div>
          ${badge}
        </div>
      </div>`;
  }).join('');
  info.className = 'visible';

  info.querySelectorAll('.route-card').forEach(el => {
    el.addEventListener('click', () => selectRoute(+el.dataset.idx));
  });
}

function initRouting() {
  const btn = document.getElementById('route-btn');
  document.getElementById('route-clear-btn').addEventListener('click', clearRoute);
  ['route-start','route-end'].forEach(id =>
    document.getElementById(id).addEventListener('keydown', e => { if (e.key==='Enter') btn.click(); })
  );

  btn.addEventListener('click', async () => {
    const startQ = document.getElementById('route-start').value.trim();
    const endQ   = document.getElementById('route-end').value.trim();
    if (!startQ || !endQ) return;
    btn.disabled = true; btn.textContent = 'Đang tìm...';
    document.getElementById('route-info').className = '';
    document.getElementById('route-info').innerHTML = '';
    try {
      const [startPt, endPt] = await Promise.all([geocodeVN(startQ), geocodeVN(endQ)]);
      const routes = await fetchRoutes(startPt, endPt);
      drawRoutes(routes, startPt, endPt, 0);
    } catch (err) {
      const info = document.getElementById('route-info');
      info.innerHTML = `<span class="route-error">${err.message}</span>`;
      info.className = 'visible';
    } finally {
      btn.disabled = false; btn.textContent = 'Tìm đường';
    }
  });
}

// ── Nút điều hướng đảo ────────────────────────────────────────────────────
document.getElementById('nav-hoangsa').addEventListener('click', () => {
  map.flyTo({ center: [111.9, 16.5], zoom: 8, speed: 1.2 });
});
document.getElementById('nav-truongsa').addEventListener('click', () => {
  map.flyTo({ center: [113.5, 9.5], zoom: 7, speed: 1.2 });
});

// ── Start ──────────────────────────────────────────────────────────────────
buildThemeList();
initRouting();
initMap();
