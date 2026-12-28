/* sitio.js: horario en vivo, presupuesto, comparador, formulario, mapa, cookies y chatbot. No manda ni guarda datos. */
(function () {
  'use strict';
  var D; try { D = JSON.parse(document.getElementById('datos').textContent); } catch (e) { return; }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var pesos = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  var wa = function (t) { if (D.tel) return t && t.charAt(0) === '#' ? t : D.tel; return 'https://wa.me/' + D.wa + '?text=' + encodeURIComponent(t); };

  /* ---------- horario (hora de México, sin importar dónde esté el visitante) ---------- */
  var DIAS = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
  var NOM = ['el domingo', 'el lunes', 'el martes', 'el miércoles', 'el jueves', 'el viernes', 'el sábado'];
  function min(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
  function h12(t) { var p = t.split(':'), h = +p[0]; return (h % 12 || 12) + ':' + p[1] + (h % 24 < 12 ? '\u00a0a.\u00a0m.' : '\u00a0p.\u00a0m.'); }
  function ahora() {
    var p = {};
    new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: D.zona })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { fecha: p.year + '-' + p.month + '-' + p.day, min: +p.hour * 60 + +p.minute };
  }
  function masDias(f, k) { var d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); }
  function diaSem(f) { return new Date(f + 'T12:00:00Z').getUTCDay(); }
  function tramos(f) { return D.cerrado[f.slice(5)] ? [] : D.horario[DIAS[diaSem(f)]]; }
  function estado(H) {   /* H: horario de otra sucursal; sin él, el del negocio */
    var tramos = function (f) { return D.cerrado[f.slice(5)] ? [] : (H || D.horario)[DIAS[diaSem(f)]]; };
    var n = ahora(), hoy = tramos(n.fecha), fiesta = D.cerrado[n.fecha.slice(5)];
    if (hoy.length === 1 && hoy[0][0] === '00:00' && hoy[0][1] === '24:00') return { abierto: true, texto: 'Abierto las 24 horas' };
    for (var i = 0; i < hoy.length; i++) if (n.min >= min(hoy[i][0]) && n.min < min(hoy[i][1])) return { abierto: true, texto: 'Abierto ahora, hasta las ' + h12(hoy[i][1]) };
    for (var k = 0; k < 15; k++) {
      var f = masDias(n.fecha, k), t = tramos(f);
      for (var j = 0; j < t.length; j++) {
        if (k === 0 && min(t[j][0]) <= n.min) continue;
        return { abierto: false, texto: (fiesta ? 'Cerrado hoy por ' + fiesta : 'Cerrado ahora') + ', abre ' + (k === 0 ? 'hoy' : k === 1 ? 'mañana' : NOM[diaSem(f)]) + ' a las ' + h12(t[j][0]) };
      }
    }
    return null;
  }
  function pintaEstado() {
    var e = estado(); if (!e) return;
    $$('[data-estado]').forEach(function (x) { x.textContent = e.texto; x.classList.toggle('cerrado', !e.abierto); });
    $$('[data-estado-suc]').forEach(function (x) { var s = estado(JSON.parse(x.dataset.estadoSuc)); if (s) { x.textContent = s.texto; x.classList.toggle('cerrado', !s.abierto); } });
    var h = DIAS[diaSem(ahora().fecha)], orden = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];
    $$('[data-dias]').forEach(function (x) {
      var p = x.getAttribute('data-dias').split('-'), a = orden.indexOf(p[0]), b = orden.indexOf(p[1] || p[0]), q = orden.indexOf(h);
      x.classList.toggle('hoy', q >= a && q <= b);
    });
  }
  pintaEstado(); setInterval(pintaEstado, 60000);
  window.__sitio = { D: D, ahora: ahora, tramos: tramos, h12: h12, min: min, masDias: masDias, diaSem: diaSem, pesos: pesos };   /* lo usan mesas.js y menu3d.js */

  /* ---------- barra y menú ---------- */
  var barra = $('.barra'), menu = $('.menu'), mb = $('.menu-btn');
  function baja() { barra.classList.toggle('baja', window.scrollY > 8); }
  window.addEventListener('scroll', baja, { passive: true }); baja();
  function abreMenu(v) { menu.classList.toggle('abierto', v); mb.setAttribute('aria-expanded', String(v)); }
  mb.addEventListener('click', function () { abreMenu(!menu.classList.contains('abierto')); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) abreMenu(false); });

  /* ---------- presupuesto ---------- */
  var hoja = $('[data-hoja]');
  if (hoja) (function () {
    var lista = $('.hoja-lista', hoja), base = +hoja.dataset.valoracion, sel = [];
    var bv = $('b', lista);
    function pinta(nuevo) {
      $$('.extra', lista).forEach(function (x) { x.remove(); });
      var t = 0;
      sel.forEach(function (s) {
        t += s.precio;
        var li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b');
        li.className = 'extra' + (s.id === nuevo ? ' nuevo' : ''); a.textContent = s.nombre; b.textContent = pesos(s.precio); li.append(a, b); lista.append(li);
      });
      var hay = sel.length > 0, meses = +hoja.dataset.meses, msi = $('[data-msi]', hoja);
      $('.hoja-vacia', hoja).hidden = hay;
      bv.classList.toggle('tachado', hay);
      $('[data-etiqueta]', hoja).textContent = hay ? 'Total desde' : 'Primera cita';
      $('[data-total]', hoja).textContent = pesos(hay ? t : base);
      pintaBarra(hay ? t : 0);
      msi.hidden = !(meses && t >= +hoja.dataset.minimo);
      msi.textContent = 'o ' + meses + ' pagos de ' + pesos(t / meses) + ' sin intereses';
      $('[data-hoja-boton]', hoja).textContent = hay ? 'Enviar lista por WhatsApp' : 'Agendar valoración';
      $('[data-hoja-wa]', hoja).href = wa(hay ? 'Hola, ' + D.nombre + '. Me interesa:\n' + sel.map(function (s) { return '- ' + s.nombre + ' (desde ' + pesos(s.precio) + ')'; }).join('\n') + '\nTotal de referencia: ' + pesos(t) + '. ¿Qué día puedo ir a valoración?' : D.mensaje);
    }
    /* en celular la hoja queda abajo de la lista: la barra fija muestra el total y lleva a ella */
    var m1 = $('.movil a'), orig = m1 && { href: m1.href, html: m1.cloneNode(true) };
    function pintaBarra(t) {
      if (!m1) return;
      if (!t) { m1.href = orig.href; m1.target = '_blank'; m1.lastChild.textContent = orig.html.lastChild.textContent; return; }
      m1.href = '#hoja-h'; m1.removeAttribute('target'); m1.lastChild.textContent = 'Total ' + pesos(t);
    }
    $$('.sumar').forEach(function (b) {
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') !== 'true', d = b.dataset;
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', (on ? 'Quitar ' + d.nombre + ' del' : 'Agregar ' + d.nombre + ' al') + ' presupuesto');
        if (on) sel.push({ id: d.id, nombre: d.nombre, precio: +d.precio }); else sel = sel.filter(function (s) { return s.id !== d.id; });
        pinta(on ? d.id : null);
      });
    });
  })();

  /* ---------- antes y después ---------- */
  $$('[data-compara]').forEach(function (c) {
    var r = $('input', c); r.addEventListener('input', function () { c.style.setProperty('--x', r.value + '%'); });
  });
  $$('[role=tablist]').forEach(function (l) {
    var t = $$('[role=tab]', l);
    function ir(i, foco) { t.forEach(function (b, k) { var on = k === i; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; document.getElementById(b.getAttribute('aria-controls')).hidden = !on; }); if (foco) t[i].focus(); }
    t.forEach(function (b, i) {
      b.addEventListener('click', function () { ir(i); });
      b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' || (e.key === 'ArrowDown' && l.hasAttribute('data-inicia')) ? 1 : e.key === 'ArrowLeft' || (e.key === 'ArrowUp' && l.hasAttribute('data-inicia')) ? -1 : 0; if (d) { e.preventDefault(); ir((i + d + t.length) % t.length, true); } });
    });
    if (l.hasAttribute('data-inicia')) { l.hidden = false; ir(0); }   /* sin JavaScript se ven todos los paneles */
  });

  /* ---------- formulario de cita ---------- */
  var f = $('#form-cita');
  if (f) (function () {
    var C = f.elements, hoy = ahora().fecha, F = f.dataset, paso = +F.intervalo || 30, margen = +(F.margen || 30);
    C.fecha.min = hoy; C.fecha.max = masDias(hoy, 120);
    var limpio = function (s, m) { return s.normalize('NFC').replace(/[\u0000-\u001f\u007f<>{}\[\]\\`$]/g, '').replace(/\s+/g, ' ').trim().slice(0, m); };
    var tel = function (v) { var d = v.replace(/\D/g, ''); return d.length === 12 && d.slice(0, 2) === '52' ? d.slice(2) : d.length === 13 && d.slice(0, 3) === '521' ? d.slice(3) : d; };
    function horas(fe) {
      var n = ahora(), out = [];
      tramos(fe).forEach(function (t) { for (var m = min(t[0]); m <= min(t[1]) - margen; m += paso) if (fe !== n.fecha || m > n.min + 30) out.push(('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2)); });
      return out;
    }
    function fechaMal(v) {
      if (!/^\d{4}-\d\d-\d\d$/.test(v)) return 'Elige el día de tu cita.';
      if (v < ahora().fecha) return 'Ese día ya pasó. Elige uno de hoy en adelante.';
      if (v > C.fecha.max) return 'Elige un día dentro de los próximos cuatro meses.';
      if (D.cerrado[v.slice(5)]) return 'Ese día cerramos por ' + D.cerrado[v.slice(5)] + '.';
      if (!tramos(v).length) return 'No abrimos ' + NOM[diaSem(v)].replace('el ', 'los ').replace(/(domingo|sábado)$/, '$1s') + '. Elige otro día.';
      if (!horas(v).length) return 'Hoy ya no quedan horarios. Elige otro día.';
      return '';
    }
    var reglas = {
      nombre: function (v) { return limpio(v, 60).length < 3 ? 'Escribe tu nombre.' : ''; },
      tel: function (v) { return /^\d{10}$/.test(tel(v)) ? '' : 'Escribe los 10 dígitos de tu teléfono.'; },
      servicio: function (v) { return v ? '' : (F.motivoError || 'Elige el motivo de tu cita.'); },
      fecha: fechaMal,
      hora: function (v) { return v ? '' : 'Elige una hora.'; }
    };
    if (C.extra) reglas.extra = function (v) { return v ? '' : F.extraError; };
    function revisa(k) { var m = reglas[k](C[k].value); $('#e-' + k).textContent = m; C[k].setAttribute('aria-invalid', m ? 'true' : 'false'); return !m; }
    C.fecha.addEventListener('change', function () {
      var ok = revisa('fecha'); C.hora.textContent = '';
      var o = new Option(ok ? 'Elige una hora' : 'Elige primero el día', ''); C.hora.add(o);
      if (ok) horas(C.fecha.value).forEach(function (h) { C.hora.add(new Option(h12(h), h)); });
    });
    Object.keys(reglas).forEach(function (k) { C[k].addEventListener('input', function () { if (C[k].getAttribute('aria-invalid') === 'true') revisa(k); }); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (C.web.value) return;                       /* honeypot: solo lo llenan los bots */
      var mal = Object.keys(reglas).filter(function (k) { return !revisa(k); });
      if (mal.length) { C[mal[0]].focus(); return; }
      var p = C.fecha.value.split('-');
      var u = wa('Hola, ' + D.nombre + '. ' + (F.asunto || 'Quiero agendar una cita.') + '\nNombre: ' + limpio(C.nombre.value, 60) + '\nTeléfono: ' + tel(C.tel.value) + (C.extra ? '\n' + F.extra + ': ' + limpio(C.extra.value, 60) : '') + '\n' + (F.motivo || 'Motivo') + ': ' + limpio(C.servicio.value, 60) + '\nDía: ' + p[2] + '/' + p[1] + '/' + p[0] + '\nHora: ' + h12(C.hora.value));
      window.open(u, '_blank', 'noopener');
      var l = $('[data-listo]'); l.textContent = 'Se abrió WhatsApp con tu mensaje. Envíalo para ' + (F.confirma || 'pedir tu cita') + '. ';
      var a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Abrir WhatsApp otra vez'; l.append(a);
    });
  })();

  /* ---------- cookies y mapa ---------- */
  function ponMapa() {
    $$('[data-mapa]').forEach(function (m) {
      if ($('iframe', m)) return;
      var i = document.createElement('iframe'); i.src = m.dataset.mapa; i.title = 'Mapa interactivo de Google'; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer-when-downgrade';
      m.append(i); var p = $('.mapa-pie', m); if (p) p.hidden = true;
    });
  }
  function quitaMapa() {   /* retiró el permiso: el mapa de Google se va y regresa el dibujado */
    $$('[data-mapa] iframe').forEach(function (i) { var p = $('.mapa-pie', i.parentElement); i.remove(); if (p) p.hidden = false; });
  }
  var CC = window.CookieConsent, discreto = D.cookies === 'discreto';   /* discreto: sin ventana al entrar; lo opcional solo carga si lo piden y se cambia desde el pie */
  function ponAnalitica() {
    if (!D.analitica || $('#ga')) return;
    var s = document.createElement('script'); s.id = 'ga'; s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(D.analitica); document.head.append(s);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); }; window.gtag('js', new Date()); window.gtag('config', D.analitica);
  }
  if (CC) {
    var cat = { necessary: { enabled: true, readOnly: true }, mapa: {} };
    var sec = [{ title: 'Necesarias', description: discreto ? 'Solo cc_cookie, que recuerda lo que eliges aquí. Tu carrito no usa cookies: se queda en este aparato.' : 'Recuerdan tu decisión sobre las cookies. Siempre están activas.', linkedCategory: 'necessary' },
               { title: 'Mapa de Google', description: 'Muestra el mapa interactivo. Google puede poner sus propias cookies.', linkedCategory: 'mapa' }];
    if (D.analitica) { cat.analitica = { autoClear: { cookies: [{ name: /^_ga/ }] } }; sec.push({ title: 'Estadísticas', description: 'Nos dicen cuántas personas visitan la página. No te identifican.', linkedCategory: 'analitica' }); }
    var aplica = function () { if (CC.acceptedCategory('mapa')) ponMapa(); else quitaMapa(); if (CC.acceptedCategory('analitica')) ponAnalitica(); };
    CC.run({
      autoShow: !discreto, hideFromBots: !discreto,
      guiOptions: { consentModal: { layout: 'box inline', position: 'bottom left', equalWeightButtons: true }, preferencesModal: { layout: 'box', equalWeightButtons: true } },
      categories: cat, onConsent: aplica, onChange: aplica,
      language: { default: 'es', translations: { es: {
        consentModal: { title: 'Cookies', description: 'Usamos una cookie necesaria. El mapa de Google' + (D.analitica ? ' y las estadísticas ponen otras, y solo se cargan' : ' pone otras y solo se carga') + ' si aceptas.', acceptAllBtn: 'Aceptar', acceptNecessaryBtn: 'Rechazar', showPreferencesBtn: 'Configurar', footer: '<a href="privacidad.html#cookies">Aviso de privacidad y cookies</a>' },
        preferencesModal: { title: 'Preferencias de cookies', acceptAllBtn: 'Aceptar todas', acceptNecessaryBtn: 'Rechazar las opcionales', savePreferencesBtn: 'Guardar', closeIconLabel: 'Cerrar', sections: sec }
      } } }
    });
  }
  $$('[data-abrir-mapa]').forEach(function (b) { b.addEventListener('click', function () { if (CC) CC.acceptCategory(CC.getUserPreferences().acceptedCategories.concat('mapa')); ponMapa(); }); });

  /* ---------- chatbot por reglas ---------- */
  var root = $('[data-bot]'); if (!root || !D.bot) return;
  var B = D.bot, abrir = $('.bot-abrir', root), panel = $('.bot-panel', root), log = $('.bot-log', root), chips = $('.bot-chips', root), form = $('.bot-form', root), q = $('#bot-q'), listo = false;
  function di(t, yo, enlace) {
    var m = document.createElement('div'); m.className = 'msj' + (yo ? ' yo' : ''); m.textContent = t;
    if (enlace) { var a = document.createElement('a'); a.href = enlace[0]; if (/^http/.test(enlace[0])) { a.target = '_blank'; a.rel = 'noopener'; } else if (enlace[0].charAt(0) === '#') a.addEventListener('click', function () { ver(false); }); a.textContent = enlace[1]; m.append('\n', a); }
    log.append(m); log.scrollTop = log.scrollHeight;
  }
  var R = {
    horario: function () { var e = estado(); return [(e ? e.texto + '\n' : '') + D.horarioTexto.join('\n')]; },
    ubicacion: function () { return ['Estamos en ' + D.direccion, [D.maps, 'Abrir en Google Maps']]; },
    precios: function () { return [(D.prefijo ? 'Precios ' + D.prefijo + ':\n' : 'Precios:\n') + D.servicios.map(function (s) { return s[0] + ': ' + (s[1] ? pesos(s[1]) : 'en consulta'); }).join('\n'), [wa(D.mensaje), D.accion]]; },
    agendar: function () { return ['Toca aquí y se abre WhatsApp con tu mensaje listo. También puedes llenar el formulario de esta página.', [wa(D.mensaje), D.accion + ' por WhatsApp']]; },
    humano: function () { return [B.nose, [wa('Hola, ' + D.nombre + '. Tengo una pregunta: '), B.humano || 'Escribir a recepción']]; }
  };
  (B.respuestas || []).forEach(function (r) { R[r.id] = function () { return [r.texto, r.enlace ? [wa(r.enlace[0]), r.enlace[1]] : null]; }; });
  var GEN = [['horario', /horario|a qu[eé] hora|abren|abiert|cierran|cerrad|domingo|s[aá]bado|festivo|\bhoy\b/], ['ubicacion', /d[oó]nde|ubica|direcci|llegar|mapa|colonia|qu[eé] calle/], ['agendar', /cita|agend|reserv|apartar|whats/], ['precios', /precio|cu[aá]nto|costo|cuesta|cobran|tratamiento|servicio/], ['humano', /persona|humano|recepci|hablar con/]];
  function contesta(t) {
    t = t.toLowerCase(); var r = B.respuestas || [];
    for (var i = 0; i < r.length; i++) if (new RegExp(r[i].patron, 'i').test(t)) return R[r[i].id]();
    for (var j = 0; j < GEN.length; j++) if (GEN[j][1].test(t)) return R[GEN[j][0]]();
    if (/^(hola|buen[oa]s|hey|saludos)/.test(t)) return [B.saludo];
    if (/gracias/.test(t)) return [B.gracias];
    return R.humano();
  }
  function empieza() {
    if (listo) return; listo = true; di(B.saludo);
    B.chips.forEach(function (c) { var b = document.createElement('button'); b.type = 'button'; b.textContent = c[0]; b.addEventListener('click', function () { var r = R[c[1]](); di(c[0], true); di(r[0], false, r[1]); }); chips.append(b); });
  }
  function ver(v) { panel.hidden = !v; abrir.setAttribute('aria-expanded', String(v)); if (v) { empieza(); if (window.matchMedia('(hover:hover)').matches) q.focus({ preventScroll: true }); else $('.bot-cerrar', root).focus({ preventScroll: true }); } else abrir.focus({ preventScroll: true }); }
  abrir.addEventListener('click', function () { ver(panel.hidden); });
  $('.bot-cerrar', root).addEventListener('click', function () { ver(false); });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (!panel.hidden) ver(false); if (menu.classList.contains('abierto')) { abreMenu(false); mb.focus(); } });
  form.addEventListener('submit', function (e) { e.preventDefault(); var t = q.value.trim(); if (!t) return; q.value = ''; di(t, true); var r = contesta(t); di(r[0], false, r[1]); });
})();
