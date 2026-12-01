var CONFIG = {
  // === SUPABASE ===
  API_URL: '',
  SUPABASE_URL: 'https://zdrfkajovtojdmnsrwdb.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpkcmZrYWpvdnRvamRtbnNyd2RiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMjY5NzUsImV4cCI6MjExMTcwMjk3NX0.TVB-KWF5EPBVytMPqdPiBdmnQBamyPVGQsf6-ftw_SU',
  TABLE_REQUESTS: 'rioalerta_requests',
  TABLE_PROFILES: 'rioalerta_profiles',

  // true = tenta buscar nível real (precisa de proxy ou backend)
  USE_REAL_DATA: false,
  ANA_STATION: '65310001',
  // Se subir um proxy simples (Cloudflare Worker / Vercel), coloque a URL aqui.
  // Exemplo de resposta esperada: { "level": 3.45, "source": "ANA", "updatedAt": "2026-12-01T12:00:00Z" }
  RIVER_PROXY_URL: '',

  RISK_ATTENTION: 4.3,
  RISK_ALERT: 4.9,
  RISK_STORE: 6.5,
  GAUGE_MAX: 10,

  DEFAULT_LAT: -26.2284,
  DEFAULT_LNG: -51.0865,
  DEFAULT_CITY: 'União da Vitória / Porto União',

  MURAL_RADIUS_M: 800
};

var CITIES = {
  'uniao-vitoria': {
    name: 'União da Vitória / Porto União',
    shortName: 'União da Vitória · Porto União',
    state: 'PR / SC',
    lat: -26.2284, lng: -51.0865,
    station: '65310001', stationLabel: 'ANA 65310001',
    riskAttention: 4.3, riskAlert: 4.9, riskStore: 6.5,
    sources: ['ANA', 'Copel', 'Simepar']
  },
  'mafra': {
    name: 'Mafra', shortName: 'Mafra · SC', state: 'SC',
    lat: -26.1117, lng: -49.8053,
    station: '65310000', stationLabel: 'ANA 65310000',
    riskAttention: 4.5, riskAlert: 5.0, riskStore: 6.5,
    sources: ['ANA', 'Epagri/Ciram', 'Celesc']
  },
  'rio-do-sul': {
    name: 'Rio do Sul', shortName: 'Rio do Sul · SC', state: 'SC',
    lat: -27.2144, lng: -49.6431,
    station: '83500000', stationLabel: 'ANA 83500000',
    riskAttention: 4.5, riskAlert: 5.5, riskStore: 7.0,
    sources: ['ANA', 'Epagri/Ciram', 'Celesc']
  },
  'blumenau': {
    name: 'Blumenau', shortName: 'Blumenau · SC', state: 'SC',
    lat: -26.9194, lng: -49.0661,
    station: '83800002', stationLabel: 'ANA 83800002',
    riskAttention: 4.0, riskAlert: 6.0, riskStore: 8.0,
    sources: ['ANA', 'Epagri/Ciram', 'Celesc']
  },
  'brusque': {
    name: 'Brusque', shortName: 'Brusque · SC', state: 'SC',
    lat: -27.0978, lng: -48.9128,
    station: '83900000', stationLabel: 'ANA 83900000',
    riskAttention: 5.0, riskAlert: 6.5, riskStore: 8.0,
    sources: ['ANA', 'Epagri/Ciram', 'Celesc']
  },
  'itajai': {
    name: 'Itajaí', shortName: 'Itajaí · SC', state: 'SC',
    lat: -26.9078, lng: -48.6619,
    station: '83700000', stationLabel: 'ANA 83700000',
    riskAttention: 3.5, riskAlert: 5.0, riskStore: 6.5,
    sources: ['ANA', 'Epagri/Ciram', 'Celesc']
  },
  'joinville': {
    name: 'Joinville', shortName: 'Joinville · SC', state: 'SC',
    lat: -26.3045, lng: -48.8487,
    station: '83400000', stationLabel: 'ANA 83400000',
    riskAttention: 3.5, riskAlert: 5.0, riskStore: 6.5,
    sources: ['ANA', 'Epagri/Ciram', 'Celesc']
  },
  'tubarao': {
    name: 'Tubarão', shortName: 'Tubarão · SC', state: 'SC',
    lat: -28.4667, lng: -49.0069,
    station: '84000000', stationLabel: 'ANA 84000000',
    riskAttention: 3.0, riskAlert: 4.5, riskStore: 6.0,
    sources: ['ANA', 'Epagri/Ciram', 'Celesc']
  }
};

(function () {
  'use strict';

  var KEY = 'rioalerta.mvp.v4';
  var TYPES = {
    espaco: {
      icon: '🏠', label: 'Preciso de espaço seco', offerLabel: 'Ofereço espaço seco',
      fallback: 'Preciso de lugar alto e seco para guardar mercadorias.',
      offerFallback: 'Tenho espaço seco disponível para mercadorias de vizinhos.'
    },
    transporte: {
      icon: '🚚', label: 'Preciso de transporte / caminhonete', offerLabel: 'Ofereço transporte',
      fallback: 'Preciso de caminhonete para tirar mercadoria da área de risco.',
      offerFallback: 'Tenho caminhonete disponível para ajudar.'
    },
    bracos: {
      icon: '💪', label: 'Preciso de braços para subir estoque', offerLabel: 'Posso ajudar com braços',
      fallback: 'Preciso de ajuda para subir o estoque.',
      offerFallback: 'Posso ajudar a subir estoque e mercadorias.'
    }
  };
  var CHECKLIST = [
    'Desliguei a chave geral de energia',
    'Tirei fotos do estrago',
    'Separei o que foi perdido',
    'Limpei e sequei o piso'
  ];

  function seed(cityId) {
    var now = Date.now();
    var c = CITIES[cityId] || CITIES['uniao-vitoria'];
    return {
      cityId: cityId || 'uniao-vitoria',
      level: Math.max(0, c.riskAttention - 1.1),
      levelSource: 'simulado',
      levelUpdatedAt: now,
      filter: 'all',
      checklist: [false, false, false, false],
      notifyEnabled: false,
      lastNotifiedBand: null,
      userLat: null,
      userLng: null,
      storeName: 'Sua loja',
      requests: [
        {
          id: 'r1', kind: 'help', type: 'bracos',
          author: 'Mercado do Centro', initials: 'MC',
          lat: c.lat + 0.0014, lng: c.lng - 0.0013, distance: null,
          createdAt: now - 4 * 60000, status: 'open',
          text: 'Precisa de ajuda para levantar 3 geladeiras antes da água chegar.'
        },
        {
          id: 'r2', kind: 'offer', type: 'espaco',
          author: 'Confecções União', initials: 'CU',
          lat: c.lat + 0.0028, lng: c.lng + 0.0025, distance: null,
          createdAt: now - 12 * 60000, status: 'open',
          text: 'Tem 1 sala vazia no 2º andar para guardar caixas e mercadorias.'
        },
        {
          id: 'r3', kind: 'help', type: 'transporte',
          author: 'Padaria Porto', initials: 'PP',
          lat: c.lat - 0.0024, lng: c.lng - 0.0030, distance: null,
          createdAt: now - 9 * 60000, status: 'open',
          text: 'Precisa de caminhonete para levar freezer e 12 sacas de farinha.'
        }
      ]
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return seed('uniao-vitoria');
      var s = JSON.parse(raw);
      if (!s || typeof s.level !== 'number' || !Array.isArray(s.requests)) {
        return seed('uniao-vitoria');
      }
      if (!s.cityId || !CITIES[s.cityId]) s.cityId = 'uniao-vitoria';
      s.filter = s.filter || 'all';
      if (!Array.isArray(s.checklist) || s.checklist.length !== CHECKLIST.length)
        s.checklist = [false, false, false, false];
      return s;
    } catch (e) { return seed('uniao-vitoria'); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  var state = load();
  var selectedType = null;
  var sheetMode = 'help';
  var toastTimer = null;
  var supabaseClient = null;
  var authToken = null;
  var authUser = null;

  try {
    authToken = localStorage.getItem('rioalerta.token');
    var u = localStorage.getItem('rioalerta.user');
    if (u) authUser = JSON.parse(u);
  } catch (e) {}

  function $(id) { return document.getElementById(id); }
  function fmt(n) { return (Math.round(n * 10) / 10).toFixed(1).replace('.', ','); }
  function relTime(ts) {
    var m = Math.floor((Date.now() - ts) / 60000);
    if (m < 1) return 'agora';
    if (m < 60) return 'há ' + m + ' min';
    return 'há ' + Math.floor(m / 60) + ' h';
  }
  function h(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }
  function openWhatsApp(msg) {
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  }
  function nowLabel() {
    return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  function distanceM(lat1, lng1, lat2, lng2) {
    if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return null;
    var R = 6371000;
    var toRad = function (d) { return d * Math.PI / 180; };
    var dLat = toRad(lat2 - lat1);
    var dLng = toRad(lng2 - lng1);
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }
  function bandFor(lv) {
    if (lv >= CONFIG.RISK_STORE) return 'danger';
    if (lv >= CONFIG.RISK_ALERT) return 'watch';
    if (lv >= CONFIG.RISK_ATTENTION) return 'watch';
    return 'safe';
  }
  function initialsOf(name) {
    if (!name) return '??';
    var parts = String(name).trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  function formatPhone(p) {
    if (!p) return '';
    var d = String(p).replace(/\D/g, '');
    if (d.length === 11) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
    if (d.length === 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return p;
  }
  function validatePhone(phone) {
    var d = String(phone || '').replace(/\D/g, '');
    return d.length >= 10 && d.length <= 11;
  }

  function applyCityConfig(c) {
    CONFIG.DEFAULT_LAT    = c.lat;
    CONFIG.DEFAULT_LNG    = c.lng;
    CONFIG.DEFAULT_CITY   = c.name;
    CONFIG.RISK_ATTENTION = c.riskAttention;
    CONFIG.RISK_ALERT     = c.riskAlert;
    CONFIG.RISK_STORE     = c.riskStore;
    CONFIG.ANA_STATION    = c.station;
    CONFIG.GAUGE_MAX      = Math.max(10, Math.ceil(c.riskStore + 2));
  }

  function switchCity(id) {
    var c = CITIES[id];
    if (!c) return;
    state.cityId = id;
    applyCityConfig(c);
    state.level = Math.max(0, c.riskAttention - 1.1);
    state.levelSource = 'simulado';
    state.levelUpdatedAt = Date.now();
    recomputeDistances();
    save();
    renderSourceBadges(c);
    renderCityHeader(c);
    renderStatus();
    renderMural();
    $('levelSlider').max = CONFIG.GAUGE_MAX;
    $('gauge').setAttribute('aria-valuemax', CONFIG.GAUGE_MAX);
  }

  function renderSourceBadges(c) {
    var box = $('sourcesBox');
    if (!box) return;
    box.innerHTML = '';
    var modeBadge = h('span', 'src-badge sim', 'Simulado');
    modeBadge.id = 'badgeMode';
    box.appendChild(modeBadge);
    c.sources.forEach(function (s) {
      var label = s + (s === 'ANA' ? ' ' + c.station : '');
      box.appendChild(h('span', 'src-badge', label));
    });
  }

  function renderCityHeader(c) {
    $('brandLoc').textContent = c.shortName;
    $('metaStation').textContent = '📍 Estação ' + c.stationLabel;
    $('gaugeRiskLabel').textContent =
      'atenção ' + fmt(c.riskAttention) + ' · alerta ' + fmt(c.riskAlert) + ' m';
    var sel = $('citySelect');
    if (sel) sel.value = state.cityId;
  }

  function setAuthUI() {
    var label = $('authLabel');
    if (!label) return;
    if (authUser) {
      label.textContent = authUser.store_name || authUser.name || 'Conta';
      if (authUser.store_name) state.storeName = authUser.store_name;
      try { upsertProfileToCloud(authUser); } catch (e) {}
    } else {
      label.textContent = 'Entrar';
    }
  }

  function initSupabase() {
    if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) {
      console.info('[RioAlerta] Supabase não configurado — modo offline.');
      return;
    }
    function onReady() {
      supabaseClient = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
      console.info('[RioAlerta] Supabase conectado.');
      fetchRequestsFromCloud();
      // atualiza mural a cada 45s
      setInterval(fetchRequestsFromCloud, 45000);
    }
    if (window.supabase && window.supabase.createClient) {
      onReady();
      return;
    }
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
    s.onload = function () {
      if (window.supabase) onReady();
    };
    s.onerror = function () { console.warn('[RioAlerta] Falha ao carregar Supabase JS'); };
    document.head.appendChild(s);
  }

  async function fetchRequestsFromCloud() {
    if (!supabaseClient) return;
    try {
      var res = await supabaseClient
        .from(CONFIG.TABLE_REQUESTS)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(60);
      if (res.error) throw res.error;
      if (res.data && res.data.length) {
        var myIds = {};
        state.requests.forEach(function (r) { if (r.mine) myIds[r.id] = true; });
        state.requests = res.data.map(function (r) {
          return {
            id: r.id,
            kind: r.kind,
            type: r.type,
            author: r.author,
            initials: r.initials || (r.author || '??').slice(0, 2).toUpperCase(),
            lat: r.lat, lng: r.lng, distance: null,
            createdAt: new Date(r.created_at).getTime(),
            status: r.status || 'open',
            mine: !!myIds[r.id],
            text: r.text
          };
        });
        // mantém os "meus" pedidos locais que ainda não sincronizaram
        // (já cobertos pelo myIds acima)
        recomputeDistances();
        renderMural();
      }
    } catch (e) {
      console.warn('[RioAlerta] Supabase fetch requests:', e.message || e);
    }
  }

  async function upsertProfileToCloud(profile) {
    if (!supabaseClient) return null;
    try {
      var payload = {
        phone: profile.phone,
        name: profile.name,
        store_name: profile.store_name,
        address: profile.address || null,
        city_id: profile.city_id || null,
        lat: profile.lat || null,
        lng: profile.lng || null,
        is_business: !!profile.is_business,
        updated_at: new Date().toISOString()
      };
      var res = await supabaseClient
        .from(CONFIG.TABLE_PROFILES)
        .upsert(payload, { onConflict: 'phone' })
        .select()
        .maybeSingle();
      if (res.error) {
        console.warn('[RioAlerta] profile upsert:', res.error.message);
        return null;
      }
      return res.data;
    } catch (e) {
      console.warn('[RioAlerta] profile:', e);
      return null;
    }
  }

  async function publishToCloud(req) {
    if (!supabaseClient) return;
    try {
      await supabaseClient.from(CONFIG.TABLE_REQUESTS).insert([{
        kind: req.kind, type: req.type, author: req.author, initials: req.initials,
        lat: req.lat, lng: req.lng, text: req.text, status: req.status,
        created_at: new Date(req.createdAt).toISOString()
      }]);
    } catch (e) { console.warn('Supabase insert:', e); }
  }


  // ---------- Nível do rio (real + fallback) ----------
  async function fetchRiverLevel() {
    if (!CONFIG.USE_REAL_DATA) return null;

    // 1) Proxy próprio (recomendado para produção)
    if (CONFIG.RIVER_PROXY_URL) {
      try {
        var r = await fetch(CONFIG.RIVER_PROXY_URL + (CONFIG.RIVER_PROXY_URL.indexOf('?') >= 0 ? '&' : '?') + 'station=' + encodeURIComponent(CONFIG.ANA_STATION) + '&city=' + encodeURIComponent(state.cityId || ''), { cache: 'no-store' });
        if (r.ok) {
          var j = await r.json();
          if (typeof j.level === 'number') {
            return {
              level: j.level,
              source: j.source || 'ANA/proxy',
              updatedAt: j.updatedAt ? new Date(j.updatedAt).getTime() : Date.now()
            };
          }
        }
      } catch (e) { console.warn('Proxy river:', e); }
    }

    // 2) Tentativa direta em endpoints públicos conhecidos (pode falhar por CORS)
    // Mantemos só como best-effort. Em produção use o proxy.
    try {
      // Placeholder: se no futuro houver endpoint CORS-friendly, coloque aqui.
    } catch (e) {}

    return null;
  }

  async function refreshRiver() {
    var data = await fetchRiverLevel();
    var badge = $('badgeMode');
    if (data) {
      state.level = data.level;
      state.levelSource = data.source;
      state.levelUpdatedAt = data.updatedAt;
      if (badge) { badge.textContent = 'Ao vivo'; badge.className = 'src-badge live'; }
    } else {
      // mantém o valor atual (simulado ou último conhecido)
      if (state.levelSource !== 'simulado' && badge) {
        // se já estava ao vivo e falhou, avisa
        badge.textContent = 'Simulado';
        badge.className = 'src-badge sim';
        state.levelSource = 'simulado';
      }
    }
    save();
    renderStatus();
  }

  function renderStatus() {
    var lv = state.level;
    var band = bandFor(lv);
    document.body.dataset.state = band;
    var city = CITIES[state.cityId] || CITIES['uniao-vitoria'];

    var titles = {
      safe: 'Tudo tranquilo na região.',
      watch: 'O rio está subindo. Fique de olho.',
      danger: 'ATENÇÃO: nível de risco atingido.'
    };
    var pills = {
      safe: city.shortName,
      watch: 'Atenção · rio subindo',
      danger: 'Alerta ativo · atualizado agora'
    };

    var desc;
    if (band === 'safe') {
      desc = 'O nível do rio em <strong>' + city.name + '</strong> está em <strong>' +
             fmt(lv) + ' m</strong>. Cotas: atenção <strong>' + fmt(city.riskAttention) +
             ' m</strong> · alerta <strong>' + fmt(city.riskAlert) + ' m</strong>.';
    } else if (band === 'watch') {
      var falta = Math.max(0, city.riskStore - lv);
      desc = 'Faltam <strong>' + fmt(falta) + ' m</strong> para o nível de risco típico de ' +
             'lojas/casas baixas (' + fmt(city.riskStore) + ' m). Deixe o essencial pronto.';
    } else {
      desc = 'O nível pode atingir áreas baixas nas próximas horas. Peça ajuda agora, enquanto ainda dá tempo.';
    }

    $('pillText').textContent = pills[band];
    $('statusTitle').textContent = titles[band];
    $('statusDesc').innerHTML = desc;
    $('levelNum').textContent = fmt(lv);

    var pct = Math.max(0, Math.min(100, (lv / CONFIG.GAUGE_MAX) * 100));
    $('gaugeFill').style.width = pct + '%';
    $('gauge').setAttribute('aria-valuenow', lv);
    $('gauge').setAttribute('aria-valuemax', CONFIG.GAUGE_MAX);
    $('gaugeMark').style.left = (city.riskAttention / CONFIG.GAUGE_MAX * 100) + '%';
    $('gaugeRiskLabel').textContent =
      'atenção ' + fmt(city.riskAttention) + ' · alerta ' + fmt(city.riskAlert) + ' m';

    $('toggleText').textContent = band === 'danger' ? 'Voltar ao normal' : 'Simular emergência';
    $('levelSlider').value = lv;
    $('levelSlider').max = CONFIG.GAUGE_MAX;
    $('sliderVal').textContent = fmt(lv) + ' m';

    var srcLabel = state.levelSource === 'simulado'
      ? '📡 Fonte: simulado'
      : '📡 Fonte: ' + state.levelSource;
    $('metaSource').textContent = srcLabel;
    $('metaUpdated').textContent = '🕒 ' + (state.levelUpdatedAt
      ? new Date(state.levelUpdatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      : nowLabel());
    $('metaStation').textContent = '📍 Estação ' + city.stationLabel;
    $('footUpdated').textContent = 'Última atualização às ' + nowLabel();

    if (state.notifyEnabled && band === 'danger' && state.lastNotifiedBand !== 'danger') {
      tryNotify('Alerta RioAlerta', 'Nível de risco atingido em ' + city.name + '.');
      state.lastNotifiedBand = 'danger';
      save();
    } else if (band !== 'danger') {
      state.lastNotifiedBand = band;
    }
  }

  function tryNotify(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    new Notification(title, {
      body: body,
      icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🌊</text></svg>'
    });
  }

  function recomputeDistances() {
    state.requests.forEach(function (r) {
      r.distance = distanceM(state.userLat, state.userLng, r.lat, r.lng);
    });
  }

  function requestGeo() {
    if (!navigator.geolocation) {
      toast('Geolocalização não disponível neste navegador.');
      return;
    }
    $('geoLabel').textContent = 'Localizando…';
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        state.userLat = pos.coords.latitude;
        state.userLng = pos.coords.longitude;
        recomputeDistances();
        save();
        renderMural();
        $('geoStatus').textContent = 'Localização ativa';
        $('geoDetail').textContent = state.userLat.toFixed(5) + ', ' + state.userLng.toFixed(5) +
          ' · distâncias recalculadas';
        $('geoLabel').textContent = 'Localização OK';
        toast('Localização ativada. Distâncias atualizadas.');
      },
      function () {
        $('geoLabel').textContent = 'Minha localização';
        toast('Não foi possível obter a localização. Verifique a permissão.');
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }

  function openHelpCount() {
    return state.requests.filter(function (r) {
      return r.kind === 'help' && r.status === 'open';
    }).length;
  }
  function renderAidCount() {
    var n = openHelpCount();
    $('aidCount').textContent = n === 0 ? 'Nenhum pedido aberto' :
      n + (n === 1 ? ' pedido aberto' : ' pedidos abertos');
  }

  function cardFor(r) {
    var card = h('article', 'card' + (r.mine ? ' own' : ''));
    var top = h('div', 'card-top');
    var av = 'avatar';
    if (r.kind === 'offer') av += ' offer';
    if (r.mine) av += ' you';
    top.appendChild(h('div', av, r.initials));

    var idBox = h('div', 'card-id');
    idBox.appendChild(h('h3', null, r.author));
    var distStr = r.distance != null
      ? (r.distance < 1000 ? r.distance + ' m' : (r.distance / 1000).toFixed(1) + ' km')
      : '—';
    var meta = r.mine
      ? 'sua loja · ' + relTime(r.createdAt)
      : distStr + ' · ' + (r.kind === 'help' ? 'pedido ' : 'oferta ') + relTime(r.createdAt);
    idBox.appendChild(h('p', 'meta', meta));
    top.appendChild(idBox);

    var tag;
    if (r.mine) tag = h('span', 'tag tag-you', r.kind === 'offer' ? 'Sua oferta' : 'Seu pedido');
    else if (r.kind === 'help') tag = h('span', 'tag tag-help', 'Precisa de ajuda');
    else tag = h('span', 'tag tag-offer', 'Oferece');
    top.appendChild(tag);
    card.appendChild(top);
    card.appendChild(h('p', 'card-text', r.text));
    card.appendChild(actionFor(r));
    return card;
  }

  function actionFor(r) {
    var btn = h('button', 'btn-mini');
    btn.type = 'button';
    if (r.mine) {
      if (r.status === 'claimed') {
        btn.className = 'btn-mini btn-wa';
        btn.textContent = 'Você assumiu · WhatsApp';
        btn.onclick = function () {
          openWhatsApp('Olá! Vi seu pedido no RioAlerta: "' + r.text + '" — vou ajudar.');
        };
      } else {
        btn.className = 'btn-mini btn-ghost-mini';
        btn.textContent = r.kind === 'offer' ? 'Cancelar minha oferta' : 'Cancelar meu pedido';
        btn.onclick = function () {
          state.requests = state.requests.filter(function (x) { return x.id !== r.id; });
          save(); renderMural();
          toast(r.kind === 'offer' ? 'Oferta cancelada.' : 'Pedido cancelado.');
        };
      }
      return btn;
    }
    if (r.status === 'claimed') {
      btn.className = 'btn-mini btn-wa';
      btn.textContent = 'Combinar pelo WhatsApp';
      btn.onclick = function () {
        openWhatsApp('Olá! Vi seu ' + (r.kind === 'help' ? 'pedido' : 'oferta') +
          ' no RioAlerta: "' + r.text + '" — vamos combinar?');
      };
      return btn;
    }
    btn.className = 'btn-mini btn-reserve';
    btn.textContent = r.kind === 'help' ? 'Vou ajudar' : 'Reservar';
    btn.onclick = function () {
      r.status = 'claimed'; r.claimedBy = 'Você';
      save(); renderMural();
      toast(r.kind === 'help'
        ? 'Você assumiu esse pedido. Combine pelo WhatsApp.'
        : 'Reservado. Combine pelo WhatsApp.');
    };
    return btn;
  }

  function renderMural() {
    var box = $('mural');
    box.innerHTML = '';
    var items = state.requests.filter(function (r) {
      return state.filter === 'all' || r.kind === state.filter;
    }).slice().sort(function (a, b) {
      if (a.distance != null && b.distance != null) return a.distance - b.distance;
      return b.createdAt - a.createdAt;
    });

    if (!items.length) {
      box.appendChild(h('div', 'empty',
        state.filter === 'help' ? 'Ninguém pedindo ajuda agora.' :
        state.filter === 'offer' ? 'Nenhuma oferta no momento.' :
        'Nada por aqui ainda. Publique um pedido ou ofereça algo.'));
    } else {
      items.forEach(function (r) { box.appendChild(cardFor(r)); });
    }
    document.querySelectorAll('#segFilter button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.filter === state.filter ? 'true' : 'false');
    });
    renderAidCount();
  }

  function renderOptions() {
    var box = $('sheetOptions');
    box.innerHTML = '';
    Object.keys(TYPES).forEach(function (key) {
      var t = TYPES[key];
      var label = sheetMode === 'offer' ? t.offerLabel : t.label;
      var b = h('button', 'opt', t.icon + '  ' + label);
      b.type = 'button';
      b.dataset.type = key;
      b.setAttribute('aria-pressed', selectedType === key ? 'true' : 'false');
      b.onclick = function () { selectedType = key; renderOptions(); };
      box.appendChild(b);
    });
    $('sheetConfirm').disabled = !selectedType;
  }

  function openSheet(mode, preType) {
    sheetMode = mode || 'help';
    selectedType = preType || null;
    $('sheetNote').value = '';
    $('sheetTitle').textContent = sheetMode === 'offer' ? 'Oferecer ajuda' : 'Pedir ajuda';
    $('sheetSub').textContent = sheetMode === 'offer'
      ? 'Escolha o que pode oferecer. Aparece no mural da vizinhança.'
      : 'Escolha o que precisa. Seu pedido vai para o mural.';
    $('sheetConfirm').textContent = sheetMode === 'offer' ? 'Publicar oferta' : 'Publicar pedido';
    $('sheetConfirm').classList.toggle('offer-mode', sheetMode === 'offer');
    renderOptions();
    $('sheet').classList.add('open');
    $('backdrop').classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeSheet() {
    $('sheet').classList.remove('open');
    $('backdrop').classList.remove('open');
    document.body.style.overflow = '';
  }

  function publishRequest() {
    if (!selectedType) return;
    var note = $('sheetNote').value.trim();
    var t = TYPES[selectedType];
    var isOffer = sheetMode === 'offer';
    var city = CITIES[state.cityId] || CITIES['uniao-vitoria'];
    var authorName = (authUser && (authUser.store_name || authUser.name)) || state.storeName || 'Sua loja';
    var req = {
      id: 'u' + Date.now(),
      kind: isOffer ? 'offer' : 'help',
      type: selectedType,
      author: authorName,
      initials: initialsOf(authorName),
      lat: state.userLat || (authUser && authUser.lat) || city.lat,
      lng: state.userLng || (authUser && authUser.lng) || city.lng,
      distance: 0,
      createdAt: Date.now(),
      status: 'open',
      mine: true,
      text: note || (isOffer ? t.offerFallback : t.fallback)
    };
    state.requests.unshift(req);
    state.filter = 'all';
    save();
    publishToCloud(req);
    renderMural();
    closeSheet();
    toast(isOffer ? 'Oferta publicada.' : 'Pedido publicado no mural.');
    $('muralSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderChecklist() {
    var box = $('checklist');
    box.innerHTML = '';
    CHECKLIST.forEach(function (label, i) {
      var lab = document.createElement('label');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!state.checklist[i];
      cb.onchange = function () {
        state.checklist[i] = cb.checked;
        save();
        updateReportButton();
      };
      lab.appendChild(cb);
      lab.appendChild(h('span', null, label));
      box.appendChild(lab);
    });
    updateReportButton();
  }
  function updateReportButton() {
    $('btnReport').disabled = !state.checklist.every(Boolean);
  }
  function buildReport() {
    var now = new Date();
    var lv = fmt(state.level);
    var band = bandFor(state.level);
    var bandLabel = { safe: 'Normal', watch: 'Atenção', danger: 'Alerta' }[band];
    var city = CITIES[state.cityId] || CITIES['uniao-vitoria'];
    var date = now.toLocaleDateString('pt-BR') + ' às ' +
               now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    var rows = CHECKLIST.map(function (c, i) {
      return '<li>' + (state.checklist[i] ? '✅' : '⬜') + ' ' + c + '</li>';
    }).join('');
    return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">' +
      '<title>Comprovante RioAlerta</title><style>' +
      'body{font-family:system-ui,sans-serif;max-width:640px;margin:40px auto;padding:0 20px;color:#0f172a;line-height:1.6}' +
      'h1{font-size:22px;margin:0 0 4px}h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#64748b;margin:28px 0 8px}' +
      'table{width:100%;border-collapse:collapse;font-size:14px}td{padding:8px 0;border-bottom:1px solid #e2e8f0}td:first-child{color:#64748b;width:42%}' +
      'ul{padding-left:0;list-style:none}li{padding:7px 0;border-bottom:1px dashed #e2e8f0}' +
      '.box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-top:8px}' +
      '.foot{margin-top:32px;font-size:11px;color:#94a3b8}@media print{body{margin:20px}}' +
      '</style></head><body>' +
      '<h1>Comprovante de ocorrência</h1>' +
      '<p style="color:#64748b;font-size:13px;margin:0">Emitido pelo RioAlerta em ' + date + '</p>' +
      '<h2>Região</h2>' +
      '<table><tr><td>Município</td><td><strong>' + city.name + ' (' + city.state + ')</strong></td></tr>' +
      '<tr><td>Rio / bacia</td><td>Monitoramento local</td></tr></table>' +
      '<h2>Dados do rio</h2>' +
      '<table><tr><td>Nível registrado</td><td><strong>' + lv + ' m</strong></td></tr>' +
      '<tr><td>Cota atenção / alerta</td><td>' + fmt(city.riskAttention) + ' m / ' + fmt(city.riskAlert) + ' m</td></tr>' +
      '<tr><td>Situação</td><td><strong>' + bandLabel + '</strong></td></tr>' +
      '<tr><td>Estação</td><td>' + city.stationLabel + ' · Fonte: ' + (state.levelSource || 'simulado') + '</td></tr></table>' +
      '<h2>Checklist de vistoria</h2><div class="box"><ul>' + rows + '</ul></div>' +
      '<p class="foot">Documento gerado pelo RioAlerta. Anexe fotos ao registro. Válido para Prefeitura e seguradora.</p>' +
      '</body></html>';
  }
  function downloadReport() {
    var blob = new Blob([buildReport()], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var win = window.open(url, '_blank');
    if (!win) {
      var a = document.createElement('a');
      a.href = url; a.download = 'comprovante-rioalerta.html'; a.click();
    }
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
    toast('Comprovante gerado.');
  }

  /* ========== AUTH / CADASTRO EMPRESA (offline-first) ========== */
  function fillCitySelect(selectId, selected) {
    var sel = $(selectId);
    if (!sel) return;
    sel.innerHTML = '';
    Object.keys(CITIES).forEach(function (id) {
      var opt = document.createElement('option');
      opt.value = id;
      opt.textContent = CITIES[id].name;
      if (id === selected) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function showAuthStep(step) {
    ['authStepChoose', 'authStepLogin', 'authStepRegister', 'authStepCode', 'authStepLogged'].forEach(function (id) {
      var el = $(id);
      if (el) el.style.display = 'none';
    });
    var map = {
      choose: 'authStepChoose',
      login: 'authStepLogin',
      register: 'authStepRegister',
      code: 'authStepCode',
      logged: 'authStepLogged'
    };
    var target = $(map[step]);
    if (target) target.style.display = 'block';

    if (step === 'choose') {
      $('authTitle').textContent = 'Entrar no RioAlerta';
      $('authSub').textContent = 'Acesse sua conta ou cadastre sua loja / empresa.';
    } else if (step === 'login') {
      $('authTitle').textContent = 'Entrar na conta';
      $('authSub').textContent = 'Use o telefone cadastrado. Código demo: 123456.';
    } else if (step === 'register') {
      $('authTitle').textContent = 'Cadastrar loja / empresa';
      $('authSub').textContent = 'Preencha os dados. Depois você confirma com o código.';
    } else if (step === 'code') {
      $('authTitle').textContent = 'Confirmar telefone';
      $('authSub').textContent = 'Digite o código enviado (demo: 123456).';
    } else if (step === 'logged') {
      $('authTitle').textContent = 'Sua conta';
      $('authSub').textContent = 'Gerencie seus dados no RioAlerta.';
    }
  }

  function openAuthSheet() {
    if (authUser) {
      showAuthStep('logged');
      $('authUserName').textContent = authUser.store_name || authUser.name || '—';
      $('authUserPhone').textContent = formatPhone(authUser.phone) || '';
      $('authUserAddress').textContent = authUser.address || 'Endereço não informado';
      $('authUserCity').textContent = (CITIES[authUser.city_id] && CITIES[authUser.city_id].name) || authUser.city_id || '—';
      $('authUserType').textContent = authUser.is_business ? '🏢 Empresa / Loja' : '👤 Pessoa física';
    } else {
      showAuthStep('choose');
    }
    $('authSheet').classList.add('open');
    $('backdrop').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeAuthSheet() {
    $('authSheet').classList.remove('open');
    if (!$('sheet').classList.contains('open')) {
      $('backdrop').classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  function bindAuth() {
    $('btnAuth').onclick = openAuthSheet;
    $('authClose').onclick = closeAuthSheet;

    $('authGoLogin').onclick = function () {
      showAuthStep('login');
      $('loginPhone').value = '';
      $('loginPhone').focus();
    };
    $('authGoRegister').onclick = function () {
      showAuthStep('register');
      fillCitySelect('regCity', state.cityId || 'uniao-vitoria');
      $('regName').value = '';
      $('regStoreName').value = '';
      $('regPhone').value = '';
      $('regAddress').value = '';
      $('regBusiness').checked = true;
      $('regName').focus();
    };
    $('authBackChoose').onclick = function () { showAuthStep('choose'); };
    $('authBackChoose2').onclick = function () { showAuthStep('choose'); };
    $('authBackLogin').onclick = function () { showAuthStep('login'); };
    $('authBackRegister').onclick = function () { showAuthStep('register'); };

    $('authSendLoginCode').onclick = function () {
      var phone = $('loginPhone').value.trim().replace(/\D/g, '');
      if (!validatePhone(phone)) {
        toast('Telefone inválido. Use DDD + número.');
        return;
      }
      window._pendingAuth = { mode: 'login', phone: phone };
      toast('Código enviado (demo: 123456)');
      showAuthStep('code');
      $('authBackLogin').style.display = 'block';
      $('authBackRegister').style.display = 'none';
      $('authCode').value = '123456';
      $('authCode').focus();
    };

    $('authSendRegCode').onclick = function () {
      var name = $('regName').value.trim();
      var storeName = $('regStoreName').value.trim();
      var phone = $('regPhone').value.trim().replace(/\D/g, '');
      var address = $('regAddress').value.trim();
      var cityId = $('regCity').value;
      var isBusiness = $('regBusiness').checked;

      if (!name || name.length < 2) { toast('Informe seu nome completo.'); return; }
      if (isBusiness && (!storeName || storeName.length < 2)) {
        toast('Informe o nome da loja / empresa.'); return;
      }
      if (!validatePhone(phone)) { toast('Telefone inválido. Use DDD + número.'); return; }
      if (!address || address.length < 5) { toast('Informe o endereço (rua e número).'); return; }

      var city = CITIES[cityId] || CITIES['uniao-vitoria'];
      window._pendingAuth = {
        mode: 'register',
        phone: phone,
        name: name,
        store_name: isBusiness ? (storeName || name) : name,
        address: address,
        city_id: cityId,
        lat: state.userLat || city.lat,
        lng: state.userLng || city.lng,
        is_business: isBusiness
      };
      toast('Código enviado (demo: 123456)');
      showAuthStep('code');
      $('authBackLogin').style.display = 'none';
      $('authBackRegister').style.display = 'block';
      $('authCode').value = '123456';
      $('authCode').focus();
    };

    $('authVerify').onclick = function () {
      var code = $('authCode').value.trim();
      if (code !== '123456') {
        toast('Código inválido. Use 123456 na demonstração.');
        return;
      }
      var pending = window._pendingAuth;
      if (!pending) { toast('Volte e informe o telefone.'); return; }

      var user;
      if (pending.mode === 'login') {
        // Demo login: cria conta básica se não existir
        user = {
          id: 'local-' + pending.phone.slice(-4),
          phone: pending.phone,
          name: 'Usuário ' + pending.phone.slice(-4),
          store_name: 'Loja ' + pending.phone.slice(-4),
          address: '',
          city_id: state.cityId,
          lat: state.userLat,
          lng: state.userLng,
          is_business: true
        };
      } else {
        user = {
          id: 'local-' + pending.phone.slice(-4),
          phone: pending.phone,
          name: pending.name,
          store_name: pending.store_name,
          address: pending.address,
          city_id: pending.city_id,
          lat: pending.lat,
          lng: pending.lng,
          is_business: pending.is_business
        };
      }

      authUser = user;
      authToken = 'local-' + Date.now();
      try {
        localStorage.setItem('rioalerta.token', authToken);
        localStorage.setItem('rioalerta.user', JSON.stringify(authUser));
      } catch (e) {}

      state.storeName = authUser.store_name;
      try { upsertProfileToCloud(authUser); } catch (e) {}
      if (authUser.city_id && CITIES[authUser.city_id] && authUser.city_id !== state.cityId) {
        switchCity(authUser.city_id);
      }
      if (authUser.lat && authUser.lng && !state.userLat) {
        state.userLat = authUser.lat;
        state.userLng = authUser.lng;
        recomputeDistances();
      }
      save();
      setAuthUI();
      closeAuthSheet();
      toast('Bem-vindo, ' + (authUser.store_name || authUser.name) + '!');
      window._pendingAuth = null;
      renderMural();
    };

    $('authLogout').onclick = function () {
      authToken = null;
      authUser = null;
      try {
        localStorage.removeItem('rioalerta.token');
        localStorage.removeItem('rioalerta.user');
      } catch (e) {}
      setAuthUI();
      closeAuthSheet();
      toast('Você saiu.');
    };

    $('regUseGeo').onclick = function () {
      if (!navigator.geolocation) {
        toast('Geolocalização não disponível.');
        return;
      }
      $('regUseGeo').textContent = 'Localizando…';
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          if (window._pendingAuth) {
            window._pendingAuth.lat = pos.coords.latitude;
            window._pendingAuth.lng = pos.coords.longitude;
          }
          state.userLat = pos.coords.latitude;
          state.userLng = pos.coords.longitude;
          $('regUseGeo').textContent = '📍 Localização capturada';
          toast('Localização da loja capturada.');
        },
        function () {
          $('regUseGeo').textContent = '📍 Usar minha localização';
          toast('Não foi possível obter a localização.');
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    };
  }

  function bind() {
    $('citySelect').onchange = function (e) {
      switchCity(e.target.value);
      toast('Cidade: ' + CITIES[e.target.value].name);
      try {
        var u = new URL(location.href);
        u.searchParams.set('cidade', e.target.value);
        history.replaceState(null, '', u.toString());
      } catch (err) {}
    };

    $('levelSlider').oninput = function (e) {
      state.level = parseFloat(e.target.value);
      state.levelSource = 'simulado';
      state.levelUpdatedAt = Date.now();
      save(); renderStatus();
    };
    $('toggle').onclick = function () {
      state.level = bandFor(state.level) === 'danger' ? 3.2 : (CONFIG.RISK_STORE + 0.5);
      state.levelSource = 'simulado';
      state.levelUpdatedAt = Date.now();
      save(); renderStatus();
    };
    $('btnHelp').onclick = function () { openSheet('help', null); };
    $('btnOffer').onclick = function () { openSheet('offer', null); };
    $('btnAid').onclick = function () {
      state.filter = 'help'; save(); renderMural();
      $('muralSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast('Mostrando quem precisa de ajuda.');
    };
    document.querySelectorAll('#chips .chip').forEach(function (c) {
      c.onclick = function () { openSheet('help', c.dataset.type); };
    });
    document.querySelectorAll('#segFilter button').forEach(function (b) {
      b.onclick = function () {
        state.filter = b.dataset.filter; save(); renderMural();
      };
    });
    $('sheetConfirm').onclick = publishRequest;
    $('sheetClose').onclick = closeSheet;
    $('backdrop').onclick = function () {
      closeSheet();
      closeAuthSheet();
    };
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeSheet();
        closeAuthSheet();
      }
    });
    $('btnReport').onclick = downloadReport;
    $('btnShare').onclick = function () {
      var city = CITIES[state.cityId] || CITIES['uniao-vitoria'];
      var text = 'RioAlerta · ' + city.name + '\nNível do rio: ' +
                 fmt(state.level) + ' m\n' + $('statusTitle').textContent +
                 '\n' + location.href;
      if (navigator.share) navigator.share({ title: 'RioAlerta', text: text }).catch(function () {});
      else openWhatsApp(text);
    };
    $('btnNotify').onclick = function () {
      if (!('Notification' in window)) { toast('Notificações não suportadas.'); return; }
      if (Notification.permission === 'granted') {
        state.notifyEnabled = true; save(); toast('Alertas já ativos.'); return;
      }
      Notification.requestPermission().then(function (p) {
        if (p === 'granted') {
          state.notifyEnabled = true; save();
          toast('Alertas ativados.');
        } else toast('Permissão negada.');
      });
    };
    $('btnGeo').onclick = requestGeo;
    $('btnReset').onclick = function () {
      var keepCity = state.cityId || 'uniao-vitoria';
      try { localStorage.removeItem(KEY); } catch (e) {}
      state = seed(keepCity);
      save();
      switchCity(keepCity);
      renderChecklist();
      $('geoStatus').textContent = 'Localização não ativada';
      $('geoDetail').textContent = 'Clique em “Minha localização” para calcular distâncias reais';
      $('geoLabel').textContent = 'Minha localização';
      toast('Demonstração reiniciada.');
    };

    bindAuth();
  }

  var urlCity = null;
  try {
    urlCity = new URLSearchParams(location.search).get('cidade');
  } catch (e) {}

  var initialCity = (urlCity && CITIES[urlCity]) ? urlCity
                   : (state.cityId && CITIES[state.cityId]) ? state.cityId
                   : 'uniao-vitoria';

  switchCity(initialCity);
  renderChecklist();
  bind();
  setAuthUI();
  initSupabase();
  refreshRiver();
  if (CONFIG.USE_REAL_DATA) {
    setInterval(refreshRiver, 120000);
  }

  setInterval(function () {
    $('metaUpdated').textContent = '🕒 ' + nowLabel();
    $('footUpdated').textContent = 'Última atualização às ' + nowLabel();
  }, 60000);

})();
