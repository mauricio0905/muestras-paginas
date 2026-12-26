/* joyero.js: filtros del catálogo, lista de «Lo quiero» hacia WhatsApp y guía de tallas. No guarda ni envía nada: el visitante decide si manda el mensaje.
   Sin JavaScript cada «Lo quiero» abre WhatsApp con esa pieza y la tabla de tallas se ve completa. */
(function () {
  'use strict';
  var d = document, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var D; try { D = JSON.parse($('#datos').textContent); } catch (e) { return; }
  var pesos = function (n) { return '$' + n.toLocaleString('en-US'); }, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var J = $('[data-joyero]');
  if (J) (function () {
    var grid = $('.jy-grid', J), P = $$('.jy-p', J), L = $('[data-lista]', J), reng = $('[data-renglones]', L), btn = $('[data-lista-wa]', L), sel = new Map(), por = {};
    var barra = $('[data-a-lista]'), chips = $$('[data-cat]', $('[data-filtros]', J)), orden = $('#jy-orden'), aviso = $('[data-aviso]', J);
    P.forEach(function (p, i) { p._i = i; por[p.dataset.id] = p; });
    $('[data-filtros]', J).hidden = false;
    var limpio = function (s) { return s.normalize('NFC').replace(/[\u0000-\u001f\u007f<>{}\[\]\\`$]/g, '').replace(/\s+/g, ' ').trim(); };

    function filtra() {
      var c = chips.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0].dataset.cat, o = +orden.value, n = 0;
      P.slice().sort(function (a, b) { return o ? o * (a.dataset.precio - b.dataset.precio) || a._i - b._i : a._i - b._i; }).forEach(function (p) { grid.append(p); });
      P.forEach(function (p) { p.hidden = !!c && p.dataset.cat !== c; if (!p.hidden) n++; });
      if (!quieto && grid.animate) grid.animate([{ opacity: .2, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.23,1,.32,1)' });
      aviso.textContent = n + ' piezas';
    }
    chips.forEach(function (b) { b.addEventListener('click', function () { chips.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); filtra(); }); });
    orden.addEventListener('change', filtra);

    function marca(p) {
      var on = sel.has(p.dataset.id), b = $('[data-quiero]', p); p.classList.toggle('en-lista', on);
      b.textContent = on ? 'En tu lista' : 'Lo quiero'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', (on ? 'Quitar de tu lista: ' : 'Lo quiero: ') + p.dataset.nombre);
    }
    function pon(id, n) { n > 0 ? sel.set(id, Math.min(20, n)) : sel.delete(id); marca(por[id]); pinta(id); }
    function boton(t, eti, f) { var b = d.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', eti); b.addEventListener('click', f); return b; }
    function pinta(nuevo) {
      var t = 0, k = 0, msg = []; reng.textContent = '';
      sel.forEach(function (n, id) {
        var x = por[id].dataset, ta = $('[data-talla]', por[id]), li = d.createElement('li'), s = d.createElement('span'), m = d.createElement('small'), b = d.createElement('b'), c = d.createElement('div'), q = d.createElement('i');
        var talla = ta ? (ta.value ? 'talla ' + ta.value : 'talla por confirmar') : '';
        t += n * x.precio; k += n; s.textContent = x.nombre; m.textContent = 'Clave ' + x.clave + (talla ? ', ' + talla : ''); s.append(m); b.textContent = pesos(n * x.precio); q.textContent = n;
        c.append(boton('−', 'Quitar una: ' + x.nombre, function () { pon(id, n - 1); if (!sel.has(id)) (reng.querySelector('button') || btn).focus(); }), q, boton('+', 'Agregar otra: ' + x.nombre, function () { pon(id, n + 1); }));
        if (id === nuevo) li.className = 'nuevo'; li.append(s, b, c); reng.append(li);
        msg.push('- ' + n + ' x ' + x.nombre + ' (clave ' + x.clave + (talla ? ', ' + talla : '') + '): ' + pesos(n * x.precio));
      });
      $('.jy-vacia', L).hidden = k > 0; $('[data-datos]', L).hidden = !k; $('[data-cuantas]', L).textContent = k ? k + (k === 1 ? ' pieza' : ' piezas') : ''; $('[data-total]', L).textContent = pesos(t);
      $('[data-boton]', btn).textContent = k ? 'Enviar mi lista' : 'Preguntar por WhatsApp';
      var nom = limpio($('#jy-nombre').value), zo = limpio($('#jy-zona').value);
      btn.href = 'https://wa.me/' + D.wa + '?text=' + encodeURIComponent(k ? 'Hola, ' + D.nombre + '. ' + L.dataset.saludo + '\n' + msg.join('\n') + '\nTotal de referencia: ' + pesos(t) + (nom ? '\nMi nombre: ' + nom : '') + (zo ? '\nEntrega en: ' + zo : '') + '\n' + L.dataset.cierre : D.mensaje);
      if (barra) { barra.lastChild.textContent = k ? 'Lista (' + k + ')' : 'Mi lista'; barra.classList.toggle('con', k > 0); }
    }
    P.forEach(function (p) {
      var b = $('[data-quiero]', p), v = $('[data-ver3d]', p), ta = $('[data-talla]', p); b.setAttribute('role', 'button'); marca(p);
      b.addEventListener('click', function (e) { e.preventDefault(); pon(p.dataset.id, sel.has(p.dataset.id) ? 0 : 1); });
      b.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); b.click(); } });
      if (ta) ta.addEventListener('change', function () { if (sel.has(p.dataset.id)) pinta(); });
      if ($('[data-visor]')) { v.hidden = false; v.addEventListener('click', function () { var x = p.dataset; d.dispatchEvent(new CustomEvent('ver3d', { detail: { id: x.id, modelo: x.modelo, metal: x.metal, nombre: x.nombre, clave: x.clave, precio: +x.precio, img: $('img', p) } })); }); }
    });
    d.addEventListener('quiero', function (e) { if (!sel.has(e.detail)) pon(e.detail, 1); });
    ['#jy-nombre', '#jy-zona'].forEach(function (s) { $(s).addEventListener('input', function () { pinta(); }); });
    pinta();
  })();

  /* ---------- tallas: el largo del hilo da la talla ---------- */
  var T = $('[data-tallas]');
  if (T) (function () {
    var r = $('input', T), n = $('output', T), es = $('[data-talla-es]', T), filas = $$('[data-t]'), dedo = $('.ta-dedo', T), aro = $('.ta-aro', T); T.hidden = false;
    function mide() {
      var v = +r.value, m = filas.reduce(function (a, b) { return Math.abs(b.dataset.c - v) < Math.abs(a.dataset.c - v) ? b : a; });
      n.textContent = v; es.textContent = m.dataset.t; r.setAttribute('aria-valuetext', v + ' milímetros, talla ' + m.dataset.t);
      filas.forEach(function (f) { f.classList.toggle('es', f === m); }); var k = v / 57 * 38; dedo.setAttribute('r', k.toFixed(1)); aro.setAttribute('r', (k + 4).toFixed(1));
    }
    r.addEventListener('input', mide); mide();
  })();
})();
