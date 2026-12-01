var CENTER = [-26.2284, -51.0865];
var map, userMarker;

// 1. DEFINIÇÃO DAS MANCHAS (Polígonos)
// Formato Turf.js: [Longitude, Latitude]

// Mancha Vermelha (Risco Alto) - Colada no rio
var RED_ZONE_GEOJSON = turf.polygon([[
  [-51.0880, -26.2200], [-51.0850, -26.2280], [-51.0820, -26.2350], 
  [-51.0800, -26.2380], [-51.0830, -26.2400], [-51.0860, -26.2350], 
  [-51.0890, -26.2280], [-51.0900, -26.2200], [-51.0880, -26.2200]
]]);

// Mancha Amarela (Risco Moderado) - Um pouco mais afastada
var YELLOW_ZONE_GEOJSON = turf.polygon([[
  [-51.0920, -26.2150], [-51.0880, -26.2200], [-51.0850, -26.2280], 
  [-51.0820, -26.2350], [-51.0780, -26.2420], [-51.0830, -26.2450], 
  [-51.0880, -26.2400], [-51.0920, -26.2300], [-51.0950, -26.2200], 
  [-51.0920, -26.2150]
]]);

var state = {
  level: 4.09,
  userLat: null,
  userLng: null
};

function $(id) { return document.getElementById(id); }
function fmt(n) { return n.toFixed(2).replace('.', ','); }

function initMap() {
  if (!document.getElementById('map')) return;
  
  map = L.map('map', { minZoom: 12, maxZoom: 18 }).setView(CENTER, 14);
  
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap',
    maxZoom: 19
  }).addTo(map);

  // Desenha as Zonas no Mapa (Bem visíveis)
  L.geoJSON(YELLOW_ZONE_GEOJSON, {
    coordsToLatLng: function(coords) { return new L.LatLng(coords[1], coords[0]); },
    style: { color: '#f59e0b', fillColor: '#f59e0b', fillOpacity: 0.3, weight: 2, dashArray: '5, 5' }
  }).addTo(map);

  L.geoJSON(RED_ZONE_GEOJSON, {
    coordsToLatLng: function(coords) { return new L.LatLng(coords[1], coords[0]); },
    style: { color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.4, weight: 2 }
  }).addTo(map);

  // Bonequinho
  const iconePessoa = L.divIcon({
    className: '',
    html: '<div class="icone-boneco">🚶</div>',
    iconSize: [40, 40],
    iconAnchor: [20, 40]
  });

  userMarker = L.marker(CENTER, {
    icon: iconePessoa, draggable: true, zIndexOffset: 1000
  }).addTo(map);

  userMarker.on('dragend', function(e) {
    var pos = e.target.getLatLng();
    state.userLat = pos.lat;
    state.userLng = pos.lng;
    checkUserLocation();
  });

  map.on('click', function(e) {
    userMarker.setLatLng(e.latlng);
    state.userLat = e.latlng.lat;
    state.userLng = e.latlng.lng;
    checkUserLocation();
  });

  // Ponto inicial na sua localização do print (Porto União)
  state.userLat = -26.2284;
  state.userLng = -51.0865;
  
  checkUserLocation();
}

function checkUserLocation() {
  if (!state.userLat || !state.userLng) return;

  var point = turf.point([state.userLng, state.userLat]);
  var lv = state.level;

  var inRedZone = turf.booleanPointInPolygon(point, RED_ZONE_GEOJSON);
  var inYellowZone = turf.booleanPointInPolygon(point, YELLOW_ZONE_GEOJSON);

  // A LÓGICA REAL DE DESASTRE:
  var isDanger = false;
  var isWarning = false;

  // Se o rio passar de 5.50m, a mancha vermelha alaga
  if (lv >= 5.50 && inRedZone) {
    isDanger = true;
  } 
  // Se o rio passar de 8.37m (Enchente 2023), a mancha amarela alaga
  else if (lv >= 8.37 && (inRedZone || inYellowZone)) {
    isDanger = true;
  }
  // Se o rio estiver subindo e a loja estiver no caminho
  else if (lv >= 4.20 && (inRedZone || inYellowZone)) {
    isWarning = true;
  }

  updateMarkerPopup(isDanger, isWarning, inRedZone, inYellowZone);
  renderUI(isDanger, isWarning);
}

function updateMarkerPopup(isDanger, isWarning, inRed, inYellow) {
  if (!userMarker) return;
  
  var text = '';
  if (isDanger) {
    text = `<div class="popup-distancia" style="color:#b91c1c;">
              <b>⚠️ Água Chegou!</b><br>
              Sua loja está na área de alagamento.
            </div>`;
  } else if (isWarning) {
    text = `<div class="popup-distancia" style="color:#d97706;">
              <b>⚠️ Atenção</b><br>
              Sua loja está na rota da água.
            </div>`;
  } else {
    text = `<div class="popup-distancia" style="color:#22c55e;">
              <b>✅ Zona Segura</b><br>
              Sua loja está fora do risco atual.
            </div>`;
  }
  
  userMarker.bindPopup(text, { closeButton: false, offset: [0, -20] }).openPopup();
}

function renderUI(isDanger, isWarning) {
  var lv = state.level;
  $('levelNum').textContent = fmt(lv);
  $('simLevelText').textContent = fmt(lv) + ' m';
  
  var statusTitle = $('statusTitle');
  var statusDesc = $('statusDesc');
  var pillText = $('pillText');

  if (isDanger) {
    document.body.dataset.state = 'danger';
    pillText.textContent = "Perigo na sua loja!";
    statusTitle.textContent = "A água atinge o seu ponto";
    statusDesc.innerHTML = "O nível do rio (<strong>" + fmt(lv) + "m</strong>) já alaga a área onde você está.";
  } else if (isWarning) {
    document.body.dataset.state = 'watch';
    pillText.textContent = "Atenção na sua loja";
    statusTitle.textContent = "O rio está subindo";
    statusDesc.innerHTML = "Sua loja está na rota da água. Se o rio chegar a <strong>5,50m</strong> ou <strong>8,37m</strong>, a área será atingida.";
  } else {
    document.body.dataset.state = 'safe';
    pillText.textContent = "Sua loja está segura";
    statusTitle.textContent = "Fora da área de risco";
    statusDesc.innerHTML = "Sua localização está fora das áreas de alagamento para a cota atual (" + fmt(lv) + "m).";
  }
}

function requestGeo() {
  if (!navigator.geolocation) {
    alert('Geolocalização não suportada.');
    return;
  }
  
  var btn = $('btnGeo');
  btn.innerHTML = 'Localizando...';

  navigator.geolocation.getCurrentPosition(
    function(pos) {
      state.userLat = pos.coords.latitude;
      state.userLng = pos.coords.longitude;
      userMarker.setLatLng([state.userLat, state.userLng]);
      map.flyTo([state.userLat, state.userLng], 16, { duration: 1.5 });
      btn.innerHTML = '<svg><use href="#i-pin"/></svg> Localização Ativa';
      btn.style.background = '#22c55e';
      checkUserLocation();
    },
    function(err) {
      alert('Erro ao obter localização.');
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

function bindEvents() {
  // AQUI ESTÁ A MÁGICA: Quando mexe no slider, recalcula o risco!
  $('waterSlider').oninput = function(e) {
    state.level = parseFloat(e.target.value);
    checkUserLocation(); 
  };

  $('btnGeo').onclick = requestGeo;

  document.querySelectorAll('.nav-item').forEach(function(b) {
    b.onclick = function() {
      document.querySelectorAll('.tab').forEach(function(t) { t.hidden = true; });
      $('tab-' + b.dataset.tab).hidden = false;
      document.querySelectorAll('.nav-item').forEach(function(n) { n.setAttribute('aria-current', 'false'); });
      b.setAttribute('aria-current', 'page');
    };
  });
}

function renderPlaceholderData() {
  var wrow = $('weatherRow'); if(!wrow) return;
  var days = [{l:'Hoje', i:'sun', t:'Sol firme'}, {l:'Amanhã', i:'sun', t:'Sol'}, {l:'Depois', i:'cloud-rain', t:'Nublado'}];
  wrow.innerHTML = '';
  days.forEach(function (d) {
    var el = document.createElement('div'); el.className = 'day';
    el.innerHTML = '<span class="day-label">'+d.l+'</span><span class="day-ico"><svg><use href="#i-'+d.i+'"/></svg></span><span class="day-txt">'+d.t+'</span>';
    wrow.appendChild(el);
  });
  $('windIco').innerHTML = '<svg><use href="#i-wind"/></svg>';
  $('windTxt').textContent = 'Vento fraco — sem risco para toldos e placas.';
}

window.onload = function() {
  initMap();
  bindEvents();
  renderPlaceholderData();
};