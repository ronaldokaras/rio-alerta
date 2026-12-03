(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  /* ---------------- Checklists ---------------- */

  var CHECK_ALERTA = [
    'Desligar a chave geral de energia e gás',
    'Subir produtos e eletrônicos para prateleiras altas',
    'Proteger documentos importantes em sacos plásticos',
    'Levantar o que for possível do chão',
    'Fechar bem portas e travar entradas de água'
  ];

  var CHECK_RETORNO = [
    'Inspecionar a estrutura, paredes e teto antes de entrar',
    'Garantir que o ambiente foi limpo e desinfetado com cloro',
    'Aguardar a liberação oficial da concessionária de energia',
    'Verificar se a água encanada está própria para uso',
    'Testar os equipamentos elétricos com cautela'
  ];

  function renderChecklist(containerId, items, progressId, barId, doneId) {
    var box = $(containerId);
    if (!box) return;

    var progress = progressId ? $(progressId) : null;
    var bar = barId ? $(barId) : null;
    var done = doneId ? $(doneId) : null;

    box.innerHTML = '';

    items.forEach(function (txt, i) {
      var label = document.createElement('label');
      var input = document.createElement('input');
      input.type = 'checkbox';

      var span = document.createElement('span');
      span.textContent = (i + 1) + '. ' + txt;

      label.appendChild(input);
      label.appendChild(span);
      box.appendChild(label);
    });

    function update() {
      if (!progress || !bar) return;

      var inputs = box.querySelectorAll('input[type="checkbox"]');
      var checked = 0;
      for (var i = 0; i < inputs.length; i++) {
        if (inputs[i].checked) checked++;
      }

      progress.textContent = checked + ' de ' + inputs.length + ' feitos';
      bar.style.width = (checked / inputs.length * 100) + '%';

      if (done) done.hidden = checked < inputs.length;
    }

    box.addEventListener('change', update);
    update();
  }

  /* ---------------- Comunidade (Mock) ---------------- */

  function renderComunidade() {
    var quick = $('quickRow');
    if (quick) {
      quick.innerHTML = `
        <button class="quick-btn">Sem energia</button>
        <button class="quick-btn">Água na rua</button>
        <button class="quick-btn">Rua interditada</button>
      `;
    }
    var posts = $('postsBox');
    if (posts) {
      posts.innerHTML = `
        <div class="post">
          <div style="width:40px;height:40px;border-radius:50%;background:#e0f2fe;display:grid;place-items:center;font-weight:800;color:#0284c7;flex:0 0 auto;">MC</div>
          <div><strong>Mercado do Centro</strong><br><span style="font-size:13px;color:var(--muted);">Tenho espaço no freezer para guardar coisas de vizinhos.</span></div>
        </div>
        <div class="post">
          <div style="width:40px;height:40px;border-radius:50%;background:#fef3c7;display:grid;place-items:center;font-weight:800;color:#d97706;flex:0 0 auto;">JP</div>
          <div><strong>João Padaria</strong><br><span style="font-size:13px;color:var(--muted);">A rua está alagada na altura do 500. Evitem passar.</span></div>
        </div>
      `;
    }
  }

  /* ---------------- Clima (5 dias) ---------------- */

  function renderWeather() {
    var row = $('weatherRow');
    if (!row) return;

    var names = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    var today = new Date().getDay();

    var forecast = [
      { i: 'sun', t: 'Sol firme' },
      { i: 'sun', t: 'Sol' },
      { i: 'cloud', t: 'Nublado' },
      { i: 'cloud-rain', t: 'Chuva' },
      { i: 'cloud-rain', t: 'Chuva forte' }
    ];

    row.innerHTML = '';

    forecast.forEach(function (d, idx) {
      var label = idx === 0 ? 'Hoje' : (idx === 1 ? 'Amanhã' : names[(today + idx) % 7]);

      var el = document.createElement('div');
      el.className = 'day';
      el.innerHTML =
        '<span class="day-label">' + label + '</span>' +
        '<span class="day-ico"><svg><use href="#i-' + d.i + '"/></svg></span>' +
        '<span class="day-txt">' + d.t + '</span>';

      row.appendChild(el);
    });
  }

  /* ---------------- Vento ---------------- */

  function renderWind() {
    var ico = $('windIco');
    var txt = $('windTxt');
    if (ico) ico.innerHTML = '<svg><use href="#i-wind"/></svg>';
    if (txt) txt.textContent = 'Vento fraco — sem risco para toldos e placas.';
  }

  /* ---------------- Nível do Rio Dinâmico ---------------- */
  
  var currentLevel = 4.09;
  function animateRiver() {
    setInterval(function () {
      // Varia entre -0.02 e +0.02 a cada 3 segundos
      var change = (Math.random() * 0.04) - 0.02; 
      currentLevel += change;
      
      // Trava de segurança: fica entre 3.95 e 4.20 para não chegar perto de enchente
      if (currentLevel > 4.20) currentLevel = 4.20;
      if (currentLevel < 3.95) currentLevel = 3.95;

      var levelEl = $('levelNum');
      if (levelEl) {
        levelEl.textContent = currentLevel.toFixed(2).replace('.', ',');
      }
    }, 3000);
  }

  /* ---------------- WhatsApp & Localização ---------------- */

  function bindWhatsApp() {
    var btn = $('btnWa');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var phone = $('waPhone').value;
      if (!phone || phone.length < 8) {
        alert('Digite um número de WhatsApp válido.');
        return;
      }
      btn.textContent = 'Salvo!';
      btn.style.background = '#166534';
      $('waPhone').value = '';
      $('waPhone').placeholder = 'Número cadastrado ✅';
    });
  }

  function bindLocate() {
    var btn = $('btnLocate');
    if (!btn) return;
    btn.addEventListener('click', function () {
      btn.innerHTML = '⏳ Localizando...';
      setTimeout(function () {
        btn.innerHTML = '📍 Localização ativa';
        btn.style.color = '#15803d';
        btn.style.borderColor = '#86efac';
      }, 1000);
    });
  }

  /* ---------------- Voz ---------------- */

  function bindSpeak() {
    var btn = $('btnSpeak');
    if (!btn) return;

    btn.addEventListener('click', function () {
      if (!('speechSynthesis' in window)) {
        alert('Seu navegador não suporta leitura em voz alta.');
        return;
      }

      var title = $('statusTitle') ? $('statusTitle').textContent : '';
      var desc = $('statusDesc') ? $('statusDesc').textContent : '';
      var level = $('levelNum') ? $('levelNum').textContent : '';

      var frase = title + '. Nível do rio: ' + level + ' metros. ' + desc;

      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(frase);
      u.lang = 'pt-BR';
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    });
  }

  /* ---------------- Navegação entre abas ---------------- */

  function bindNav() {
    var items = document.querySelectorAll('.nav-item');

    items.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-tab');

        document.querySelectorAll('.tab').forEach(function (t) { t.hidden = true; });
        var tab = $('tab-' + target);
        if (tab) tab.hidden = false;

        items.forEach(function (n) { n.removeAttribute('aria-current'); });
        btn.setAttribute('aria-current', 'page');

        document.body.setAttribute('data-tab', target);

        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  /* ---------------- Init ---------------- */

  document.addEventListener('DOMContentLoaded', function () {
    renderWeather();
    renderWind();
    renderComunidade();
    renderChecklist('checklistAlerta', CHECK_ALERTA, 'ckProgress', 'ckBar', 'ckDone');
    renderChecklist('checklistRetorno', CHECK_RETORNO, null, null, null);
    bindNav();
    bindSpeak();
    bindWhatsApp();
    bindLocate();
    animateRiver();
  });
})();