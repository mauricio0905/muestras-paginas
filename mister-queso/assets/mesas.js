/* mesas.js: plano para apartar mesa. En la muestra la ocupación es simulada y nada sale del teléfono del visitante:
   al apartar se arma un resumen con folio y la persona llama para confirmar. */
(function () {
  'use strict';
  var d = document, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var M = $('[data-mesas]'), S = window.__sitio; if (!M || !S) return;
  var C = JSON.parse($('#datos-mesas').textContent), f = $('#form-mesas'), boleto = $('[data-boleto]', M), mesas = $$('[data-mesa]', M);
  var DN = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], DC = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
  var E = { fecha: '', hora: '', per: 2, mesa: null }, ultima = null;
  f.hidden = false; M.classList.add('lista');

  /* =====================================================================================================
     PARA CONECTAR RESERVACIONES DE VERDAD (cuando el cliente contrate):
     1. Google Sheets (gratis): crea una hoja, Extensiones > Apps Script, pega esto y publícalo como "Aplicación web" para cualquiera:
          function doPost(e){ var r=JSON.parse(e.postData.contents), h=SpreadsheetApp.getActive().getSheets()[0], l=LockService.getScriptLock(); l.waitLock(9000);
            var ya=h.getDataRange().getValues().some(function(x){return x[1]==r.fecha&&x[2]==r.hora&&x[4]==r.mesa});
            if(!ya) h.appendRow([r.folio,"'"+r.fecha,"'"+r.hora,r.personas,r.mesa,r.nombre,"'"+r.telefono,new Date()]); l.releaseLock();
            return ContentService.createTextOutput(JSON.stringify({ok:!ya})).setMimeType(ContentService.MimeType.JSON); }
          function doGet(e){ var o=SpreadsheetApp.getActive().getSheets()[0].getDataRange().getValues().filter(function(x){return x[1]==e.parameter.fecha}).map(function(x){return {hora:x[2],mesa:x[4]}});
            return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
     2. Pon la URL en el JSON del negocio: "mesas": {"endpoint": "https://script.google.com/macros/s/.../exec"}. El motor abre la CSP a ese dominio;
        Apps Script redirige a https://script.googleusercontent.com, así que agrégalo también en csp() de motor.py.
     3. ocupada(): en vez de la simulación, consulta doGet?fecha=... al cambiar el día y guarda las mesas tomadas.
     4. Revisa el aviso de privacidad: con esto los datos SÍ se guardan. Sirve igual con Formspree, Supabase o un servidor propio.
     ===================================================================================================== */
  function enviar(r) {
    if (!C.endpoint) return Promise.resolve({ ok: true, muestra: true });
    return fetch(C.endpoint, { method: 'POST', body: JSON.stringify(r) }).then(function (x) { return x.json(); });
  }
  /* ocupación simulada: siempre la misma para la misma fecha, hora y mesa; más llena viernes a domingo por la noche */
  function ocupada(id, fecha, hora) {
    var h = +hora.slice(0, 2), s = fecha + '|' + Math.floor(h / 2) + '|' + id, n = 2166136261; for (var i = 0; i < s.length; i++) { n ^= s.charCodeAt(i); n = Math.imul(n, 16777619); } n ^= n >>> 13; n = Math.imul(n, 1540483477); n ^= n >>> 15;
    var w = S.diaSem(fecha), llena = (w === 5 || w === 6 || w === 0) && h >= 18 ? 52 : h >= 18 ? 36 : 22; return (n >>> 0) % 100 < llena;
  }

  function horas(fe) { var n = S.ahora(), o = []; S.tramos(fe).forEach(function (t) { for (var m = S.min(t[0]); m <= S.min(t[1]) - C.margen; m += C.intervalo) if (fe !== n.fecha || m > n.min + 30) o.push(('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2)); }); return o; }
  var corta = function (h) { return S.h12(h); };
  var larga = function (fe) { var p = fe.split('-'); return DN[S.diaSem(fe)] + ' ' + +p[2] + ' de ' + MES[+p[1] - 1]; };

  /* ---------- días: los próximos 8 ---------- */
  var ul = $('[data-dias-lista]', f), hoy = S.ahora().fecha;
  for (var i = 0; i < 8; i++) (function (k) {
    var fe = S.masDias(hoy, k), hay = horas(fe).length > 0, li = d.createElement('li'), r = d.createElement('input'), l = d.createElement('label'), a = d.createElement('small'), b = d.createElement('b');
    r.type = 'radio'; r.name = 'dia'; r.id = 'ms-d' + k; r.value = fe; r.disabled = !hay; r.autocomplete = 'off'; l.htmlFor = r.id; l.title = larga(fe) + (hay ? '' : ', cerrado');
    a.textContent = k === 0 ? 'hoy' : DC[S.diaSem(fe)]; b.textContent = +fe.slice(8); l.append(a, b); li.append(r, l); ul.append(li);
    r.setAttribute('aria-label', larga(fe)); r.addEventListener('change', function () { ponDia(fe); });
    if (hay && !E.fecha) { E.fecha = fe; r.checked = true; }
  })(i);
  function ponDia(fe) {
    E.fecha = fe; var sel = f.elements.hora, antes = sel.value, o = horas(fe); sel.textContent = '';
    o.forEach(function (h) { sel.add(new Option(corta(h), h)); });
    sel.value = o.indexOf(antes) >= 0 ? antes : o.indexOf('19:00') >= 0 ? '19:00' : o[0]; E.hora = sel.value; pinta();
  }
  f.elements.hora.addEventListener('change', function () { E.hora = this.value; pinta(); });
  function per(k) { E.per = Math.min(C.max, Math.max(1, E.per + k)); $('[data-per]', f).textContent = E.per; $('[data-menos]', f).disabled = E.per <= 1; $('[data-mas]', f).disabled = E.per >= C.max; pinta(); }
  $('[data-menos]', f).addEventListener('click', function () { per(-1); }); $('[data-mas]', f).addEventListener('click', function () { per(1); });

  /* ---------- estado de cada mesa ---------- */
  function pinta() {
    if (!E.hora) return; var libres = 0;
    mesas.forEach(function (b) {
      var id = +b.dataset.mesa, a = +b.dataset.asientos, est = ocupada(id, E.fecha, E.hora) ? 'ocupada' : E.per > a || E.per < +b.dataset.min ? 'nocabe' : 'libre';
      if (E.mesa === id && est !== 'libre') E.mesa = null; if (est === 'libre') libres++;
      var tuya = E.mesa === id; b.dataset.lugar = tuya ? 'tuya' : est; b.setAttribute('aria-disabled', String(est !== 'libre')); b.setAttribute('aria-pressed', String(tuya));
      var t = est === 'ocupada' ? 'ocupada a esa hora' : est === 'nocabe' ? (E.per > a ? 'no alcanza para ' + E.per : 'se guarda para grupos') : tuya ? 'elegida' : 'libre';
      b.setAttribute('aria-label', 'Mesa ' + id + ', ' + b.dataset.zona + ', ' + a + ' lugares, ' + t); $('[data-e]', b).textContent = est === 'ocupada' ? 'Ocupada' : '';
      $$('.silla', b).forEach(function (s, i) { s.classList.toggle('con', tuya && i < E.per); });
    });
    var av = $('[data-aviso]', f), g = E.per === 1 ? '1 persona' : E.per + ' personas';
    av.textContent = libres ? (libres === 1 ? 'Queda 1 mesa' : 'Hay ' + libres + ' mesas') + ' para ' + g + ' a las ' + corta(E.hora) + ' Toca una en el plano.' : 'A esa hora no queda mesa para ' + g + '. Prueba otra hora o llámanos y vemos cómo acomodarlos.';
    if (E.per === C.max) av.textContent += ' ¿Son más de ' + C.max + '? Llámanos y juntamos mesas.';
    $('[data-aparta]', f).textContent = E.mesa ? 'Apartar la mesa ' + E.mesa : 'Elige una mesa';
  }
  mesas.forEach(function (b) { b.addEventListener('click', function () {
    if (!boleto.hidden) return;
    if (b.getAttribute('aria-disabled') === 'true') { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); $('[data-aviso]', f).textContent = b.getAttribute('aria-label') + '.'; return; }
    var id = +b.dataset.mesa; E.mesa = E.mesa === id ? null : id; $('#ms-e-mesa').textContent = ''; pinta();
  }); });

  /* ---------- apartar ---------- */
  var limpio = function (s, m) { return s.normalize('NFC').replace(/[\u0000-\u001f\u007f<>{}\[\]\\`$]/g, '').replace(/\s+/g, ' ').trim().slice(0, m); };
  var tel = function (v) { var x = v.replace(/\D/g, ''); return x.length === 12 && x.slice(0, 2) === '52' ? x.slice(2) : x; };
  function folio() { var A = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', v = new Uint32Array(4), s = ''; crypto.getRandomValues(v); v.forEach(function (x) { s += A[x % A.length]; }); return C.prefijo + '-' + E.fecha.slice(5).replace('-', '') + '-' + s; }
  function error(id, t, campo) { $(id).textContent = t; if (campo) campo.setAttribute('aria-invalid', t ? 'true' : 'false'); return !t; }
  function revisa() {
    var N = f.elements.nombre, T = f.elements.tel, a = error('#ms-e-nombre', limpio(N.value, 60).length < 3 ? 'Escribe tu nombre.' : '', N), b = error('#ms-e-tel', /^\d{10}$/.test(tel(T.value)) ? '' : 'Escribe los 10 dígitos de tu teléfono.', T), c = error('#ms-e-mesa', E.mesa ? '' : 'Toca una mesa libre en el plano.');
    if (!a) N.focus(); else if (!b) T.focus(); return a && b && c;
  }
  ['nombre', 'tel'].forEach(function (k) { f.elements[k].addEventListener('input', function () { if (this.getAttribute('aria-invalid') === 'true') { this.setAttribute('aria-invalid', 'false'); $('#ms-e-' + k).textContent = ''; } }); });
  f.addEventListener('submit', function (e) {
    e.preventDefault(); if (f.elements.web.value) return; if (!revisa()) return;
    var b = $('[data-mesa="' + E.mesa + '"]', M), r = { folio: folio(), fecha: E.fecha, hora: E.hora, personas: E.per, mesa: E.mesa, zona: b.dataset.zona, nombre: limpio(f.elements.nombre.value, 60), telefono: tel(f.elements.tel.value), sucursal: C.sucursal };
    var bt = $('[data-aparta]', f); bt.disabled = true;
    enviar(r).then(function (x) { bt.disabled = false; if (!x.ok) { E.mesa = null; pinta(); error('#ms-e-mesa', 'Esa mesa se acaba de ocupar. Elige otra.'); return; } muestra(r); }).catch(function () { bt.disabled = false; error('#ms-e-mesa', 'No se pudo apartar. Llámanos al ' + C.telefono + '.'); });
  });
  function renglones(r) { return [['Sucursal', r.sucursal], ['Día', larga(r.fecha)], ['Hora', S.h12(r.hora)], ['Personas', String(r.personas)], ['Mesa', r.mesa + ', ' + r.zona.toLowerCase()], ['A nombre de', r.nombre], ['Teléfono', r.telefono]]; }
  function comoTexto(r) { return S.D.nombre + '\nReservación ' + r.folio + '\n' + renglones(r).map(function (x) { return x[0] + ': ' + x[1]; }).join('\n') + '\nPara confirmar: ' + C.telefono; }
  function muestra(r) {
    ultima = r; $('[data-folio]', boleto).textContent = r.folio; var dl = $('[data-resumen]', boleto); dl.textContent = '';
    renglones(r).forEach(function (x) { var v = d.createElement('div'), a = d.createElement('dt'), b = d.createElement('dd'); a.textContent = x[0]; b.textContent = x[1]; v.append(a, b); dl.append(v); });
    f.hidden = true; boleto.hidden = false; M.classList.add('apartada'); $('[data-hecho]', boleto).textContent = ''; boleto.focus({ preventScroll: true });
    var t = boleto.getBoundingClientRect(); if (t.top < 90 || t.top > innerHeight * .5) scrollTo({ top: scrollY + t.top - 110, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  $('[data-cambia]', boleto).addEventListener('click', function () { boleto.hidden = true; f.hidden = false; M.classList.remove('apartada'); pinta(); $('[data-aparta]', f).focus({ preventScroll: true }); });
  window.__copia = window.__copia || function (t, g) { navigator.clipboard ? navigator.clipboard.writeText(t).then(function () { g(true); }, function () { g(false); }) : g(false); };
  $('[data-copia]', boleto).addEventListener('click', function () { window.__copia(comoTexto(ultima), function (ok) { $('[data-hecho]', boleto).textContent = ok ? 'Resumen copiado.' : 'No se pudo copiar. Toma una captura de pantalla.'; }); });

  /* boleto como imagen PNG, dibujado en el momento con los colores de la página */
  $('[data-guarda]', boleto).addEventListener('click', function () {
    var c = d.createElement('canvas'), x = c.getContext('2d'), v = getComputedStyle(d.documentElement), k = function (n) { return v.getPropertyValue('--' + n).trim(); }, r = ultima, L = renglones(r); c.width = 1080; c.height = 1350;
    x.fillStyle = k('marca'); x.fillRect(0, 0, 1080, 1350); x.fillStyle = k('fondo'); x.fillRect(0, 0, 1080, 250);
    [[60, 130, 90], [240, 90, 60], [390, 160, 130], [620, 110, 40], [800, 140, 110], [990, 90, 70]].forEach(function (g) { x.beginPath(); x.roundRect(g[0], 200, g[1], 50 + g[2], [0, 0, g[1] / 2, g[1] / 2]); x.fill(); });
    x.fillStyle = k('marca'); x.font = '76px ' + k('titulos'); x.fillText(S.D.nombre, 70, 130); x.font = '600 34px ' + k('letra'); x.fillText('Reservación por confirmar', 70, 186);
    x.fillStyle = k('fondo'); x.font = '84px ' + k('titulos'); x.fillText(r.folio, 70, 510);
    L.forEach(function (q, i) { var y = 610 + i * 82; x.fillStyle = k('fondo'); x.globalAlpha = .75; x.font = '500 32px ' + k('letra'); x.fillText(q[0], 70, y); x.globalAlpha = 1; x.fillStyle = '#fff'; x.font = '700 38px ' + k('letra'); x.fillText(q[1], 340, y, 670); });
    x.fillStyle = k('fondo'); x.font = '700 40px ' + k('letra'); x.fillText('Llama al ' + C.telefono + ' para confirmarla', 70, 1270, 940);
    c.toBlob(function (b) { var a = d.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'reservacion-' + r.folio + '.png'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); $('[data-hecho]', boleto).textContent = 'Imagen guardada.'; }, 'image/png');
  });
  per(0); ponDia(E.fecha);
})();
