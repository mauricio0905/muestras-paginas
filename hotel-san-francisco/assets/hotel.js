/* hotel.js: lámparas de la portada y reservación (entrada, salida, personas, cuarto). Arma el mensaje; no guarda ni manda nada solo. */
(function () {
  'use strict';
  var S = window.__sitio, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  if (!S) return;

  /* ---------- lámparas: los apagadores de la foto funcionan ---------- */
  var al = $('[data-alcoba]');
  if (al) $$('[data-luz]').forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      al.classList.add('tocada'); b.setAttribute('aria-pressed', String(on)); al.classList.toggle('sin-' + b.dataset.luz, !on);
    });
  });

  /* ---------- reservación ---------- */
  var f = $('#form-reserva'); if (!f) return;
  var C = f.elements, F = f.dataset, bar = $('[data-barra]'), B = bar && bar.elements, MAX = 365;
  var limpio = function (s) { return s.normalize('NFC').replace(/[\u0000-\u001f\u007f<>{}\[\]\\`$]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60); };
  var hoy = function () { return S.ahora().fecha; }, es = function (v) { return /^\d{4}-\d\d-\d\d$/.test(v); };
  var largo = function (v) { return new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(v + 'T12:00:00Z')).replace(',', ''); };
  var noches = function () { return es(C.entrada.value) && es(C.salida.value) ? Math.round((Date.parse(C.salida.value) - Date.parse(C.entrada.value)) / 864e5) : 0; };
  var pl = function (n, s) { return n + ' ' + s + (n === 1 ? '' : 's'); };
  var reglas = {
    entrada: function (v) { return !es(v) ? 'Elige el día que llegas.' : v < hoy() ? 'Ese día ya pasó.' : v > S.masDias(hoy(), MAX) ? 'Elige una fecha dentro del próximo año.' : ''; },
    salida: function (v) { return !es(v) ? 'Elige el día que te vas.' : es(C.entrada.value) && v <= C.entrada.value ? 'La salida va después de la entrada.' : noches() > 60 ? 'Para más de 60 noches, llámanos.' : ''; },
    nombre: function (v) { return limpio(v).length < 3 ? 'Escribe tu nombre.' : ''; }
  };
  function revisa(k) { var m = reglas[k](C[k].value); $('#re-' + k).textContent = m; C[k].setAttribute('aria-invalid', String(!!m)); return !m; }
  function mensaje() {
    var e = C.entrada.value, s = C.salida.value, n = noches();
    return [F.asunto, 'Entrada: ' + (es(e) ? largo(e) : 'por elegir'), 'Salida: ' + (es(s) ? largo(s) + (n > 0 ? ' (' + pl(n, 'noche') + ')' : '') : 'por elegir'),
      'Personas: ' + C.personas.value, 'Habitación: ' + (C.cuarto.value || 'la que me recomienden'), 'Nombre: ' + (limpio(C.nombre.value) || 'por escribir'), F.cierre].join('\n');
  }
  var pre = $('[data-previa]'), no = $('[data-noches]'), vacio = no.textContent;
  function pinta() { var n = noches(); pre.textContent = mensaje(); no.textContent = n > 0 ? pl(n, 'noche') + '. Llegas ' + F.entra + ' y sales ' + F.sale + '.' : vacio; }
  function limites(X) {   /* la salida siempre va después de la entrada, en la barra y en el formulario */
    X.entrada.min = hoy(); X.entrada.max = S.masDias(hoy(), MAX);
    var e = X.entrada.value; X.salida.min = S.masDias(es(e) && e >= hoy() ? e : hoy(), 1);
    if (es(e) && e >= hoy() && (!X.salida.value || X.salida.value <= e)) X.salida.value = S.masDias(e, 1);
  }
  limites(C); pinta();
  C.entrada.addEventListener('change', function () { limites(C); if (C.salida.getAttribute('aria-invalid') === 'true') revisa('salida'); pinta(); });
  f.addEventListener('input', function (e) { var k = e.target.name; if (reglas[k] && e.target.getAttribute('aria-invalid') === 'true') revisa(k); pinta(); });
  function baja() { $('#reserva').scrollIntoView(); }
  if (bar) {
    limites(B); B.entrada.addEventListener('change', function () { limites(B); });
    bar.addEventListener('submit', function (e) {
      e.preventDefault();
      ['entrada', 'salida', 'personas'].forEach(function (k) { if (B[k].value) C[k].value = B[k].value; });
      limites(C); pinta(); baja(); (es(C.entrada.value) ? C.nombre : C.entrada).focus({ preventScroll: true });
    });
  }
  $$('[data-cuarto]').forEach(function (a) { a.addEventListener('click', function () { C.cuarto.value = a.dataset.cuarto; pinta(); }); });
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (C.web.value) return;
    var mal = Object.keys(reglas).filter(function (k) { return !revisa(k); });
    if (mal.length) { C[mal[0]].focus(); return; }
    var u = 'https://wa.me/' + S.D.wa + '?text=' + encodeURIComponent(mensaje()), w = window.open(u, '_blank'); if (w) w.opener = null;
    var l = $('[data-listo]', f), a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'ábrelo aquí';
    l.textContent = 'Listo. Envía el mensaje en WhatsApp para pedir tu habitación. Si no se abrió, '; l.append(a, '.');
  });
})();
