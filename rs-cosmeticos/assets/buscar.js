/* buscar.js: buscador de productos de la barra superior. Sale en todas las páginas (tienda, detalle, tratamiento, privacidad).
   Los datos vienen en <script data-buscar-datos>; nada se envía. La regla de búsqueda (window.Buscar) también la usa estante.js.
   Abrirlo agrega un paso al historial: el botón Atrás del celular lo cierra, y desde un producto regresa a los resultados. */
(function () {
  'use strict';
  var d = document, raiz = new URL('../', d.currentScript.src).href;

  /* ---------- la regla: sin acentos ni mayúsculas, plurales y sin palabras de relleno ---------- */
  var RELLENO = /^(a|de|del|el|la|las|los|y|o|para|por|con|un|una|en|que|mi|quiero|busco|tienen|hay)$/;
  function plano(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function palabras(q) { var p = plano(q).split(' ').filter(Boolean), u = p.filter(function (w) { return !RELLENO.test(w); }); return u.length ? u : p; }
  function tiene(t, w) { return (' ' + t).indexOf(' ' + w) > -1 || (w.length > 3 && t.indexOf(w) > -1); }   /* corta: solo al inicio de palabra ("ojo" no es "rojo") */
  function cumple(t, p) { return p.every(function (w) { return tiene(t, w) || (w.length > 3 && tiene(t, w.replace(/e?s$/, ''))); }); }
  function errores(a, b) {   /* cuántas letras cambian de una palabra a otra */
    var f = [], i, j, x, y; for (j = 0; j <= b.length; j++) f[j] = j;
    for (i = 1; i <= a.length; i++) { x = f[0]; f[0] = i; for (j = 1; j <= b.length; j++) { y = f[j]; f[j] = Math.min(f[j] + 1, f[j - 1] + 1, x + (a[i - 1] === b[j - 1] ? 0 : 1)); x = y; } }
    return f[b.length];
  }
  function casi(t, p) {   /* "protetor", "medicuve": una letra mal; dos si la palabra es larga */
    return p.every(function (w) { return cumple(t, [w]) || (w.length > 3 && t.split(' ').some(function (x) { return [-1, 0, 1].some(function (k) { var y = x.slice(0, w.length + k); return y.length > 3 && errores(w, y) <= (w.length > 7 ? 2 : 1); }); })); });
  }
  window.Buscar = { plano: plano, palabras: palabras, cumple: cumple };

  var hoja = d.querySelector('[data-buscador]'), D, L; if (!hoja || !hoja.showModal) return;
  try { D = JSON.parse(d.getElementById('datos').textContent); L = JSON.parse(d.querySelector('[data-buscar-datos]').textContent); } catch (e) { return; }
  var $ = function (s) { return hoja.querySelector(s); }, abren = Array.prototype.slice.call(d.querySelectorAll('[data-abre-buscador]'));
  var q = $('input'), borra = $('[data-bq-borra]'), cuenta = $('[data-bq-n]'), lista = $('[data-bq-lista]'), inicio = $('[data-bq-inicio]'), sin = $('[data-bq-sin]'), cuerpo = $('.bq-cuerpo');
  var tienda = !!d.querySelector('[data-ficha]'), F = {}, boton = abren[0], yendo = false;
  var paso = function () { return history.state || {}; };
  var el = function (t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

  /* ---------- renglones: se arman una vez y se reacomodan, así las fotos no parpadean al escribir ---------- */
  L.forEach(function (p) {
    p.t = plano(p.b); p.nm = plano(p.n + ' ' + p.m); p.k = plano(p.k);
    var li = el('li'), a = el('a', 'bq-r'), im = el('img'), t = el('span', 'bq-t'), pr = el('span', 'bq-p', '$' + p.p.toLocaleString('en-US'));
    a.href = (tienda ? '' : raiz + 'index.html') + '#producto/' + p.id; if (tienda) a.dataset.fichaIr = p.id;   /* en la tienda lo abre ficha.js */
    im.loading = 'lazy'; im.decoding = 'async'; im.alt = ''; im.width = im.height = 76; if (p.o) im.style.objectPosition = p.o; im.src = raiz + p.f;
    if (hoja.dataset.nota) pr.append(el('small', '', hoja.dataset.nota));
    t.append(el('span', 'bq-m', p.m), el('b', '', p.n), pr); a.append(im, t); li.append(a); F[p.id] = li;
  });
  function existencias() {
    if (!window.Existencias) return;
    window.Existencias.consulta(Object.keys(F)).then(function (h) {
      L.forEach(function (p) {
        var no = !!h[p.id] && h[p.id].piezas <= 0, a = F[p.id].firstChild, x = a.querySelector('.bq-no');
        a.classList.toggle('sin', no); if (no && !x) a.querySelector('.bq-t').append(el('span', 'bq-no', 'Agotado')); else if (!no && x) x.remove();
      });
    }).catch(function () { /* sin respuesta no se marca nada: el detalle vuelve a revisar */ });
  }

  /* ---------- buscar ---------- */
  function pon(donde, l) { donde.replaceChildren.apply(donde, l.map(function (p) { return F[p.id]; })); }
  function busca() {
    var v = q.value.trim(), p = palabras(v), r = [], cerca = false; borra.hidden = !q.value; inicio.hidden = p.length > 0;
    if (p.length) {
      r = L.filter(function (x) { return cumple(x.t, p); }); if (!r.length) { r = L.filter(function (x) { return casi(x.t, p); }); cerca = r.length > 0; }
      var peso = function (x) { return cumple(x.nm, p) ? 0 : cumple(x.k, p) ? 1 : 2; };   /* nombre o marca, luego categoría, al final los que solo lo mencionan */
      r = r.map(function (x, i) { return [peso(x), i, x]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
    }
    pon(lista, r); if (!p.length) pon($('[data-bq-ideas]'), hoja.dataset.populares.split(' ').map(function (id) { return L.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean));
    sin.hidden = !p.length || r.length > 0;
    cuenta.textContent = !p.length ? '' : !r.length ? 'No encontramos «' + v + '». Pregúntanos por WhatsApp.' : (cerca ? 'No encontramos «' + v + '». Quizá buscas ' + (r.length === 1 ? 'este producto:' : 'uno de estos ' + r.length + ':') : r.length + (r.length === 1 ? ' producto encontrado' : ' productos encontrados'));
    sin.href = 'https://wa.me/' + D.wa + '?text=' + encodeURIComponent('Hola, ' + D.nombre + '. ¿Tienen ' + v + '?');
  }
  q.addEventListener('input', function () { busca(); cuerpo.scrollTop = 0; });
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); q.blur(); } });   /* guarda el teclado */
  cuerpo.addEventListener('touchmove', function () { if (d.activeElement === q) q.blur(); }, { passive: true });   /* al recorrer resultados el teclado no estorba */
  borra.addEventListener('click', function () { q.value = ''; busca(); q.focus(); });

  /* ---------- abrir y cerrar ---------- */
  function muestra(v, y) {
    if (hoja.open) return; q.value = v || ''; busca(); hoja.showModal(); d.documentElement.classList.add('con-busca'); cuerpo.scrollTop = y || 0; existencias();
    if (v) cuenta.focus({ preventScroll: true }); else q.focus();   /* al regresar a los resultados no se abre el teclado encima */
  }
  function oculta() { if (hoja.open) hoja.close(); boton.focus({ preventScroll: true }); }
  function cierra() { if (!paso().busca) oculta(); else if (!yendo) { yendo = true; history.back(); } }   /* un doble toque no se sale de la página */
  function recuerda() { history.replaceState(Object.assign({}, paso(), { q: q.value, y: cuerpo.scrollTop }), ''); }
  addEventListener('popstate', function () { yendo = false; if (paso().busca) muestra(paso().q, paso().y); else if (hoja.open) oculta(); });
  addEventListener('pageshow', function () { yendo = false; });
  abren.forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      var m = d.querySelector('.menu-btn[aria-expanded=true]'); if (m) m.click();
      if (hoja.open) return; boton = b; history.pushState(Object.assign({}, paso(), { busca: 1, q: '', y: 0 }), ''); muestra();
    });
  });
  hoja.addEventListener('cancel', function (e) { e.preventDefault(); cierra(); });
  hoja.addEventListener('close', function () { d.documentElement.classList.remove('con-busca'); if (paso().busca) cierra(); });   /* por si el navegador lo cierra sin avisar */
  hoja.addEventListener('click', function (e) {
    if (e.target === hoja || e.target.closest('[data-bq-cierra]')) return cierra();
    var c = e.target.closest('[data-bq-cat]'), a = e.target.closest('.bq-r');
    if (c) { q.value = c.textContent; busca(); cuerpo.scrollTop = 0; cuenta.focus({ preventScroll: true }); }
    if (a && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) { recuerda(); if (tienda) hoja.close(); }   /* el toque sigue hacia ficha.js, que abre el producto */
  });
  if (paso().busca) muestra(paso().q, paso().y);   /* al recargar, o al volver desde un producto que se abrió en otra página */
})();
