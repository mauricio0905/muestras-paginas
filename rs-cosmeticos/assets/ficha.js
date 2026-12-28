/* ficha.js: detalle de producto a pantalla completa, con dirección propia (#producto/<id>).
   Vive dentro de la misma página: al abrir se esconde la tienda y al volver (botón Atrás del celular) regresa al mismo lugar.
   Los datos salen de <script data-fichas>; cantidad, tono, guardado y existencias los lleva carrito.js (window.Carrito). */
(function () {
  'use strict';
  var d = document, html = d.documentElement, S = d.querySelector('[data-ficha]'), C = window.Carrito, L; if (!S || !C) return;
  try { L = JSON.parse(d.querySelector('[data-fichas]').textContent); } catch (e) { return; }
  var $ = function (s, r) { return (r || S).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || S).querySelectorAll(s)); };
  var el = function (t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var pesos = function (n) { return '$' + n.toLocaleString('en-US'); }, quieto = matchMedia('(prefers-reduced-motion: reduce)');
  var F = {}, actual = null, titulo = d.title; L.forEach(function (p) { F[p.id] = p; });
  var tarjeta = function (id) { return d.querySelector('.es-prod [data-plato="' + id + '"]').closest('.es-prod'); };

  /* ---------- dónde iba cada pantalla: una clave por paso del historial ---------- */
  var Y = {}, clave = (history.state || {}).fk; try { Y = JSON.parse(sessionStorage.getItem('ficha-y')) || {}; } catch (e) { /* sin almacenamiento */ }
  function apunta() { if (clave) { Y[clave] = Math.round(scrollY); try { sessionStorage.setItem('ficha-y', JSON.stringify(Y)); } catch (e) { /* igual funciona */ } } }
  var nueva = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  function va(id) {
    if (!clave) { clave = nueva(); history.replaceState(Object.assign({}, history.state, { fk: clave }), ''); }
    apunta(); history.scrollRestoration = 'manual';
    clave = nueva(); history.pushState({ fk: clave, de: 1 }, '', '#producto/' + id); muestra(id, 0);
  }
  var pedida = function () { var m = /^#producto\/([\w-]+)$/.exec(location.hash); return m && F[m[1]] ? m[1] : null; };
  addEventListener('popstate', function () {
    apunta(); clave = (history.state || {}).fk; var id = pedida();
    if (id) { if (id !== actual) muestra(id, Y[clave] || 0); } else if (actual) cierra(clave && Y[clave] != null ? Y[clave] : null);
  });
  addEventListener('pagehide', apunta);

  function cierra(y) {
    var id = actual; actual = null; S.hidden = true; html.classList.remove('con-ficha'); d.title = titulo;
    var a = location.hash.length > 1 && d.getElementById(location.hash.slice(1));
    if (y != null) scrollTo({ top: y, behavior: 'instant' }); else if (a) a.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: 0, behavior: 'instant' });
    if (y != null) { var v = $('.es-ver', tarjeta(id)); if (v) v.focus({ preventScroll: true }); }
    history.scrollRestoration = 'auto'; dispatchEvent(new Event('resize'));   /* la barra de avance se vuelve a medir */
  }

  /* ---------- pintar ---------- */
  function foto(f, ancho, clase) {
    var i = el('img', clase); i.width = f.w; i.height = f.h; i.alt = f.a; i.decoding = 'async'; i.sizes = ancho; i.srcset = f.ss; i.src = f.s; if (f.f) i.style.objectPosition = f.f; return i;
  }
  function contador(p) {   /* las mismas clases que la tarjeta: carrito.js atiende los toques */
    var q = el('div', 'cant'), a = el('button', 'menos', '−'), n = el('span', 'cant-n', '0'), b = el('button', 'mas'); q.dataset.plato = p.id;
    a.type = b.type = 'button'; a.setAttribute('aria-label', 'Quitar ' + p.largo); b.setAttribute('aria-label', 'Agregar ' + p.largo); a.hidden = n.hidden = true;
    b.append(tarjeta(p.id).querySelector('.mas svg').cloneNode(true)); q.append(a, n, b); return q;
  }
  function parecidos(p) {   /* su categoría primero; luego la misma marca y después lo demás. Lo agotado, al final de cada parte */
    var peso = function (x) { return (x.g === p.g ? 0 : x.marca === p.marca ? 2 : 4) + (C.estado(x.id) === 'no' ? 1 : 0); };
    return L.filter(function (x) { return x !== p; }).map(function (x, i) { return [peso(x), i, x]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).slice(0, 10).map(function (x) { return x[2]; });
  }
  var pista = $('[data-fi-pista]'), cuenta = $('[data-fi-n]'), ant = $('[data-fi-ant]'), sig = $('[data-fi-sig]'), n = 1, cual = 0;
  function numero() {
    cual = Math.max(0, Math.min(n - 1, Math.round(pista.scrollLeft / (pista.clientWidth || 1))));
    cuenta.textContent = (cual + 1) + ' / ' + n; ant.disabled = !cual; sig.disabled = cual === n - 1;
  }
  function pasa(i) { pista.scrollTo({ left: i * pista.clientWidth, behavior: quieto.matches ? 'instant' : 'smooth' }); }
  pista.addEventListener('scroll', numero, { passive: true }); addEventListener('resize', function () { if (actual) numero(); });
  ant.addEventListener('click', function () { pasa(cual - 1); }); sig.addEventListener('click', function () { pasa(cual + 1); });
  pista.addEventListener('keydown', function (e) { var k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); pasa(cual + k); } });

  function muestra(id, y) {
    var p = F[id], li = tarjeta(id), chica = $('.es-foto img', li); actual = id; n = p.fotos.length;
    pista.replaceChildren.apply(pista, p.fotos.map(function (f, i) {
      var x = el('li'), im = foto(f, '(max-width: 900px) 100vw, 560px'); if (i) im.loading = 'lazy'; else { im.fetchPriority = 'high'; if (chica.currentSrc) x.style.backgroundImage = 'url("' + chica.currentSrc + '")'; }
      x.append(im); return x;
    }));
    $('[data-fi-eti]').textContent = p.eti || ''; $('[data-fi-marca]').textContent = p.marca; $('[data-fi-nombre]').textContent = p.nombre; $('[data-fi-det]').textContent = p.det; $('[data-fi-precio]').textContent = pesos(p.precio);
    var g = $('[data-guarda]'); g.dataset.guarda = id; g.setAttribute('aria-label', 'Guardar para después: ' + p.largo);
    var m = $('[data-fi-mas]'); m.replaceChildren.apply(m, p.mas.map(function (t) { return el('li', '', t); })); m.parentElement.hidden = !p.mas.length;
    $('[data-fi-pregunta]').href = C.wa('Hola, ' + C.negocio + '. Quiero preguntar por ' + p.largo + '.');

    var t = $('[data-fi-tonos]'), sel = $('[data-tono]', li), rej = $('[data-fi-rejilla]'); t.hidden = !p.tonos.length;
    rej.replaceChildren.apply(rej, p.tonos.map(function (x) {
      var b = el('button', x.foto ? '' : 'solo'); b.type = 'button'; b.dataset.t = x.n; if (x.foto) { b.append(foto(Object.assign({}, x.foto, { a: '' }), '72px')); b.setAttribute('aria-label', 'Tono ' + x.n); } else b.textContent = x.n;
      b.addEventListener('click', function () { sel.value = x.n; sel.dispatchEvent(new Event('change', { bubbles: true })); }); return b;
    }));
    $('[data-fi-cant]').replaceChildren(contador(p)); $('[data-fi-cant] .mas').append(el('span', 'mas-t', 'Agregar al carrito'));

    var r = $('[data-fi-similares]'); r.replaceChildren.apply(r, parecidos(p).map(function (x) {
      var c = el('li', 'fi-s'), a = el('a'); a.href = '#producto/' + x.id; a.dataset.fichaIr = x.id;
      var caja = el('div', 'fi-sf'), im = foto(x.fotos[0], '(max-width: 700px) 46vw, 260px'); im.alt = ''; im.loading = 'lazy'; caja.append(im);
      a.append(caja, el('span', 'es-marca', x.marca), el('b', '', x.nombre)); var pr = el('p', 'precio', pesos(x.precio)); if (S.dataset.nota) pr.append(el('small', 'es-ej', S.dataset.nota));
      c.append(a, pr, el('p', 'es-hay'), contador(x)); return c;
    }));
    html.classList.add('con-ficha', 'sin-entrada'); S.hidden = false; d.title = p.nombre + ' | ' + C.negocio; pista.scrollLeft = 0; numero(); pinta(); C.revisa();
    scrollTo({ top: y, behavior: 'instant' }); dispatchEvent(new Event('resize')); $('[data-fi-nombre]').focus({ preventScroll: true });
    if (!quieto.matches && S.animate) [['.fi-gal', 0], ['.fi-t', 70], ['.fi-sim', 120]].forEach(function (x) { $(x[0]).animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: x[1], easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); });
  }
  function pinta() {   /* cada vez que cambia el carrito, lo guardado, el tono o las existencias */
    if (!actual) return; var t = C.tono(actual), e = C.estado(actual);
    $$('.cant').forEach(function (q) {
      var id = q.dataset.plato, k = C.cuantos(id), a = $('.menos', q), c = $('.cant-n', q); if (!k && d.activeElement === a) $('.mas', q).focus({ preventScroll: true });
      q.classList.toggle('con', k > 0); c.textContent = k; c.hidden = a.hidden = !k; q.hidden = C.estado(id) === 'no'; var s = q.closest('.fi-s');
      if (s) { s.classList.toggle('sin', q.hidden); $('.es-hay', s).textContent = q.hidden ? 'Agotado por ahora' : C.estado(id) === 'pocas' ? 'Pocas piezas' : ''; }
    });
    $('[data-guarda]').setAttribute('aria-pressed', C.guardado(actual)); $('[data-fi-tono]').textContent = t;
    $$('[data-fi-rejilla] button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.t === t)); });
    var x = $('[data-fi-hay]'); x.className = 'car-hay ' + e; x.textContent = C.dice(actual);
    var v = $('[data-fi-avisa]'); v.hidden = e !== 'no'; v.href = C.pideAviso(actual); $('.fi-gal').classList.toggle('sin', e === 'no');
  }
  d.addEventListener('carrito:pinta', pinta);

  /* ---------- abrir y volver ---------- */
  d.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (actual && e.target.closest('.saltar')) { e.preventDefault(); $('[data-fi-nombre]').focus(); return; }
    var a = e.target.closest('[data-ficha-ir]'), c = !a && !e.target.closest('button,a,select,label') && e.target.closest('.es-prod .es-foto,.es-prod h4');
    if (a) { e.preventDefault(); va(a.dataset.fichaIr); } else if (c) va($('[data-plato]', c.closest('.es-prod')).dataset.plato);
  });
  $('[data-fi-volver]').addEventListener('click', function (e) {
    if ((history.state || {}).de) { e.preventDefault(); history.back(); }   /* si llegó directo con el enlace, #servicios lo lleva a la tienda */
  });
  html.classList.add('fichas'); $$('.es-ver', d).forEach(function (a) { a.hidden = false; });
  if (pedida()) { if (!clave) { clave = nueva(); history.replaceState({ fk: clave }, ''); } history.scrollRestoration = 'manual'; muestra(pedida(), Y[clave] || 0); }
})();
