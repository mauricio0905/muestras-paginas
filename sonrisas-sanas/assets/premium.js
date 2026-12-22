/* premium.js: "abierto ahora" en español y el asistente de la página (sin servicios externos: no envía ni guarda nada) */
(function () {
  var data;
  try { data = JSON.parse(document.getElementById('bot-data').textContent); } catch (e) { return; }
  var DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  var NOMBRE = { sun: 'el domingo', mon: 'el lunes', tue: 'el martes', wed: 'el miércoles', thu: 'el jueves', fri: 'el viernes', sat: 'el sábado' };

  function spansFor(day) {
    for (var k in data.spans) {
      var set = [];
      var m = k.match(/^(\w{3})-(\w{3})$/);
      if (m) { var a = DAYS.indexOf(m[1]), b = DAYS.indexOf(m[2]); for (var d = a; ; d = (d + 1) % 7) { set.push(DAYS[d]); if (d === b) break; } }
      else set = k.split(',');
      if (set.indexOf(day) >= 0) return data.spans[k];
    }
    return [];
  }
  function now() {
    try {
      var p = {};
      new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Mexico_City' })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      return { day: DAYS.indexOf(p.weekday.slice(0, 3).toLowerCase()), min: (+p.hour % 24) * 60 + (+p.minute) };
    } catch (e) { return null; }
  }
  function hm(h, m) { return h === 24 ? '12:00 a. m.' : ((h % 12) || 12) + ':' + (m < 10 ? '0' : '') + m + (h < 12 ? ' a. m.' : ' p. m.'); }
  function estado() {
    var t = now(); if (!t) return null;
    var hoy = spansFor(DAYS[t.day]);
    for (var i = 0; i < hoy.length; i++) {
      var s = hoy[i], a = s[0] * 60 + s[1], c = s[2] * 60 + s[3];
      if (t.min >= a && t.min < c) return { open: true, text: (a === 0 && c === 1440) ? 'Abierto ahora, las 24 horas' : 'Abierto ahora, hasta las ' + hm(s[2], s[3]) };
    }
    for (var k = 0; k < 8; k++) {
      var d = (t.day + k) % 7, sp = spansFor(DAYS[d]);
      for (var j = 0; j < sp.length; j++) {
        var o = sp[j][0] * 60 + sp[j][1];
        if (k === 0 && o <= t.min) continue;
        return { open: false, text: 'Cerrado ahora, abre ' + (k === 0 ? 'hoy' : k === 1 ? 'mañana' : NOMBRE[DAYS[d]]) + ' a las ' + hm(sp[j][0], sp[j][1]) };
      }
    }
    return null;
  }
  var est = estado();
  document.querySelectorAll('[data-abierto]').forEach(function (el) {
    if (!est) return; el.textContent = est.text; el.classList.toggle('is-closed', !est.open);
  });

  /* ---------- asistente ---------- */
  var root = document.querySelector('[data-bot]'); if (!root) return;
  var btn = root.querySelector('.bot__open'), panel = root.querySelector('.bot__panel'), log = root.querySelector('.bot__log'),
      chips = root.querySelector('.bot__chips'), form = root.querySelector('.bot__form'), input = root.querySelector('#bot-q'),
      closeB = root.querySelector('.bot__close'), started = false;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function link(href, text) { return '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(text) + '</a>'; }
  function say(htmlText, who) {
    var d = document.createElement('div'); d.className = 'bot__msg bot__msg--' + (who || 'bot');
    if (who === 'me') d.textContent = htmlText; else d.innerHTML = htmlText;
    log.appendChild(d); log.scrollTop = log.scrollHeight;
  }
  var R = {
    horario: function () { var e = estado(); return (e ? esc(e.text).replace(/\.$/, '') + '.\n' : '') + 'Horario: ' + esc(data.horario) + '.'; },
    ubicacion: function () { return 'Estamos en ' + esc(data.dir) + '.\n' + link(data.maps, 'Abrir en Google Maps'); },
    servicios: function () { return 'Ofrecemos: ' + esc(data.servicios) + '.'; },
    precios: function () { return esc(data.precios) + '\n' + link(data.wa, 'Pedir precios por WhatsApp'); },
    agendar: function () { return 'Con gusto. Toca aquí y se abre WhatsApp con tu mensaje listo:\n' + link(data.wa, data.accion + ' por WhatsApp') + '\nO llámanos al ' + link(data.telhref, data.tel) + '.'; },
    humano: function () { return 'Te paso con una persona del equipo: ' + link(data.wa, 'escribir por WhatsApp') + ' o llama al ' + link(data.telhref, data.tel) + '.'; }
  };
  var CHIPS = [['Horario', 'horario'], ['Ubicación', 'ubicacion'], ['Servicios', 'servicios'], ['Precios', 'precios'], [data.accion, 'agendar']];
  /* respuestas propias del negocio: data.extra = [[botón o null, patrón, respuesta, enlace?]] */
  (data.extra || []).forEach(function (x, k) {
    var id = 'x' + k;
    R[id] = function () { return esc(x[2]).replace(/\n/g, '\n') + (x[3] ? '\n' + link(x[3][0], x[3][1]) : ''); };
  });
  if (data.chips) CHIPS = data.chips.map(function (c) { return [c[0], c[1]]; });
  var KEYS = [
    ['horario', /(horario|hora|abren|abierto|cierran|cerrado|domingo|s[aá]bado|hoy|24)/],
    ['ubicacion', /(d[oó]nde|ubica|direcci|llegar|mapa|calle|colonia)/],
    ['precios', /(precio|cu[aá]nto|costo|cuesta|cobran|pago|tarjeta|cr[eé]dito|presupuesto)/],
    ['agendar', /(cita|agendar|reserv|apartar|visita|urgencia|whats|llamar|tel[eé]fono|contact)/],
    ['servicios', /(servicio|hacen|tienen|ofrecen|tratamiento|lentes|limpieza|vacuna|pesta|ceja|casa|modelo)/],
    ['humano', /(persona|humano|asesor|hablar)/]
  ];
  function answer(q) {
    var t = q.toLowerCase();
    var ex = data.extra || [];
    for (var j = 0; j < ex.length; j++) if (new RegExp(ex[j][1], 'i').test(t)) return R['x' + j]();
    for (var i = 0; i < KEYS.length; i++) if (KEYS[i][1].test(t)) return R[KEYS[i][0]]();
    if (/^(hola|buen[oa]s|hey|qu[eé] onda|saludos)\b/.test(t)) return '¡Hola! ' + esc(data.hola || '¿En qué te ayudo? Puedo decirte el horario, cómo llegar, los servicios o los precios.');
    if (/(gracias|thank)/.test(t)) return esc(data.gracias || '¡Con gusto! Aquí estoy si necesitas algo más.');
    return esc(data.nose || 'No tengo esa respuesta, pero el equipo sí.') + ' ' + R.humano();
  }
  function start() {
    if (started) return; started = true;
    say(data.saludo ? esc(data.saludo) : 'Hola, soy el asistente de ' + esc(data.nombre) + '. Te respondo al momento sobre horario, ubicación, servicios y precios. ¿Qué necesitas?');
    CHIPS.forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = c[0];
      b.addEventListener('click', function () { say(c[0], 'me'); say(R[c[1]]()); });
      chips.appendChild(b);
    });
  }
  function open(v) {
    panel.hidden = !v; btn.setAttribute('aria-expanded', String(v));
    if (v) { start(); setTimeout(function () { input.focus({ preventScroll: true }); }, 30); } else btn.focus();
  }
  var hero = document.querySelector('.hero');
  function shown() { var lim = hero ? hero.offsetHeight * 0.6 : 300; if (window.scrollY > lim || !panel.hidden) root.classList.add('is-shown'); else root.classList.remove('is-shown'); }
  window.addEventListener('scroll', shown, { passive: true }); shown();
  btn.addEventListener('click', function () { open(panel.hidden); });
  closeB.addEventListener('click', function () { open(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) open(false); });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var q = input.value.trim(); if (!q) return;
    say(q, 'me'); input.value = ''; setTimeout(function () { say(answer(q)); }, 250);
  });
})();
