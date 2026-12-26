/* menu3d.js: portada y menú con pizzas en 3D. La escena (three.js) se baja solo cuando hace falta y nunca bloquea la página.
   Sin WebGL, con ahorro de datos o si algo falla, se quedan las imágenes: el menú, los precios y la lista funcionan igual. */
(function () {
  'use strict';
  var d = document, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, S = window.__sitio || {};
  var src = d.currentScript.src, modulo = src.replace(/menu3d\.js/, 'escena.min.js');
  var pesos = S.pesos || function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  function puede() {
    var c = navigator.connection; if (c && c.saveData) return false;
    try { var g = d.createElement('canvas').getContext('webgl2'); if (!g) return false; var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return true; } catch (e) { return false; }
  }
  var hay = puede(), prom = null;
  function escena() { return prom || (prom = import(modulo)); }
  function alVer(el, margen, f) { var io = new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) { io.disconnect(); f(); } }, { rootMargin: margen }); io.observe(el); }
  function trasCargar(f) { var g = function () { (window.requestIdleCallback || function (h) { setTimeout(h, 200); })(f, { timeout: 1500 }); }; d.readyState === 'complete' ? g() : addEventListener('load', g); }
  function respaldo(caja) { caja.classList.remove('viva'); caja.classList.add('sin3d'); }

  /* ---------- portada: al bajar, la rebanada se levanta y el queso se estira ---------- */
  var pc = $('[data-escena=portada]');
  if (pc) {
    if (!hay || quieto) respaldo(pc);
    else trasCargar(function () {
      setTimeout(function () { alVer(pc, '0px', function () {
        escena().then(function (m) {
          var P = m.POSES.portada, a = m.crear($('canvas', pc), Object.assign({}, P, { alPerder: function () { respaldo(pc); } })), px = 0, base = P.giro;
          a.pon(JSON.parse(pc.dataset.pizza), null, false);
          requestAnimationFrame(function () { requestAnimationFrame(function () { pc.classList.add('viva'); }); });
          function mueve() { var k = Math.min(1, Math.max(0, scrollY / (innerHeight * .75))); a.jala(P.jala + (1 - P.jala) * k); if (!tocada) { a.E.giro += (base + px + k * .35 - a.E.giro) * .16; a.camara(); if (Math.abs(base + px + k * .35 - a.E.giro) > .002 && !pide) { pide = true; requestAnimationFrame(function () { pide = false; mueve(); }); } } }
          var pide = false, tocada = false; $('canvas', pc).addEventListener('pointerdown', function () { tocada = true; });
          addEventListener('scroll', function () { if (scrollY < innerHeight * 1.3) mueve(); }, { passive: true });
          if (matchMedia('(hover: hover) and (pointer: fine)').matches) pc.closest('.portada').addEventListener('pointermove', function (e) { px = (e.clientX / innerWidth - .5) * -.22; mueve(); });
          mueve();
        }).catch(function () { respaldo(pc); });
      }); }, 900);
    });
  }

  /* ---------- menú ---------- */
  var M = $('[data-menu3d]'); if (!M) return;
  var D = JSON.parse($('#datos-menu3d').textContent), caja = $('[data-escena=menu]', M), api = null, jalado = false;
  var radios = $$('.m3-lista input', M), tams = $$('.m3-tams input', M), mitad = $('[data-mitad]', M), bj = $('[data-jala]', M), lista = [];
  var elegido = function (l) { return (l.filter(function (x) { return x.checked; })[0] || l[0]).value; };
  function estado() { var a = elegido(radios), t = elegido(tams), b = mitad.value; if (b === a) b = ''; var p = D.pizzas[a].precios[t]; if (b) p = Math.max(p, D.pizzas[b].precios[t]); return { a: a, b: b, t: t, precio: p }; }
  function texto(sel, t) { $(sel, M).textContent = t; }
  function pinta(cambio) {
    var e = estado(), A = D.pizzas[e.a], B = e.b && D.pizzas[e.b];
    texto('[data-nombre]', B ? A.nombre + ' y ' + B.nombre : A.nombre);
    texto('[data-texto]', B ? 'La mitad de cada una, en la misma masa. Se cobra al precio de la mayor.' : A.texto);
    var eti = $('[data-eti]', M); eti.textContent = B ? 'Mitad y mitad' : A.etiqueta; eti.hidden = !eti.textContent;
    var ul = $('[data-ing]', M); ul.textContent = ''; A.ingredientes.concat(B ? B.ingredientes.filter(function (x) { return A.ingredientes.indexOf(x) < 0; }) : []).forEach(function (x) { var li = d.createElement('li'); li.textContent = x; ul.append(li); });
    texto('[data-precio]', pesos(e.precio));
    $$('option', mitad).forEach(function (o) { o.disabled = o.value === e.a; }); if (mitad.value === e.a) mitad.value = '';
    $$('.escena-img', caja).forEach(function (i) { i.classList.toggle('fuera', i.dataset.de !== e.a); });
    caja.dataset.tam = e.t; caja.dataset.pizza = e.a + (e.b ? '+' + e.b : '');
    if (api) { if (cambio) { jala(false); api.pon(A.modelo, B ? B.modelo : null); } api.tamano(D.tamanos[e.t].escala); }
  }
  function jala(v) { jalado = v; bj.setAttribute('aria-pressed', String(v)); bj.textContent = v ? 'Soltar la rebanada' : 'Estirar el queso'; if (api) api.jala(v ? 1 : 0); }
  radios.forEach(function (r) { r.addEventListener('change', function () { pinta(true); var l = r.closest('li'), u = l.parentElement; if (u.scrollWidth > u.clientWidth + 4) u.scrollTo({ left: l.offsetLeft - (u.clientWidth - l.offsetWidth) / 2, behavior: quieto ? 'auto' : 'smooth' }); }); });
  mitad.addEventListener('change', function () { pinta(true); });
  tams.forEach(function (r) { r.addEventListener('change', function () { pinta(false); }); });
  bj.addEventListener('click', function () { jala(!jalado); });
  $('[data-acerca]', M).addEventListener('click', function () { api && api.acerca(api.E.zm * 1.25); });
  $('[data-aleja]', M).addEventListener('click', function () { api && api.acerca(api.E.zm / 1.25); });
  caja.addEventListener('keydown', function (e) {
    if (!api || e.target !== caja) return; var k = e.key;
    if (k === 'ArrowLeft') api.gira(-.35); else if (k === 'ArrowRight') api.gira(.35); else if (k === 'ArrowUp') api.inclina(.12); else if (k === 'ArrowDown') api.inclina(-.12);
    else if (k === '+' || k === '=') api.acerca(api.E.zm * 1.2); else if (k === '-') api.acerca(api.E.zm / 1.2); else return;
    e.preventDefault();
  });

  /* ---------- lista para la llamada ---------- */
  var L = $('[data-lista-pedido]'), reng = $('[data-renglones]', L), sumar = $('[data-suma]', M), cop = $('[data-copia-pedido]', L); sumar.hidden = false;
  function pintaLista() {
    reng.textContent = ''; var t = 0; L.hidden = !lista.length;
    lista.forEach(function (x, i) {
      t += x.precio * x.n; var li = d.createElement('li'), s = d.createElement('span'), b = d.createElement('b'), q = d.createElement('button');
      s.textContent = x.n + ' ' + x.nombre; b.textContent = pesos(x.precio * x.n); q.type = 'button'; q.textContent = 'Quitar'; q.setAttribute('aria-label', 'Quitar una ' + x.nombre);
      q.addEventListener('click', function () { if (--x.n < 1) lista.splice(i, 1); pintaLista(); }); li.append(s, b, q); reng.append(li);
    });
    $('[data-total]', L).textContent = pesos(t);
  }
  sumar.addEventListener('click', function () {
    var e = estado(), nom = (e.b ? 'mitad ' + D.pizzas[e.a].nombre + ', mitad ' + D.pizzas[e.b].nombre : D.pizzas[e.a].nombre) + ', ' + D.tamanos[e.t].nombre.toLowerCase();
    var ya = lista.filter(function (x) { return x.nombre === nom; })[0]; ya ? ya.n++ : lista.push({ nombre: nom, precio: e.precio, n: 1 }); pintaLista();
    sumar.textContent = 'Agregada'; clearTimeout(sumar._t); sumar._t = setTimeout(function () { sumar.textContent = 'Agregar otra'; }, 1200);
  });
  cop.addEventListener('click', function () { var t = lista.map(function (x) { return x.n + ' ' + x.nombre + ': ' + pesos(x.precio * x.n); }).join('\n') + '\nTotal: ' + $('[data-total]', L).textContent; window.__copia(t, function (ok) { cop.textContent = ok ? 'Lista copiada' : 'No se pudo copiar'; setTimeout(function () { cop.textContent = 'Copiar la lista'; }, 1800); }); });
  window.__copia = window.__copia || function (t, f) {
    function viejo() { var a = d.createElement('textarea'); a.value = t; a.className = 'oculto'; d.body.append(a); a.select(); var ok = false; try { ok = d.execCommand('copy'); } catch (e) {} a.remove(); f(ok); }
    navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).then(function () { f(true); }, viejo) : viejo();
  };
  pinta(false);

  if (!hay) { respaldo(caja); return; }
  trasCargar(function () { alVer(caja, '700px', function () {
    escena().then(function (m) {
      api = m.crear($('canvas', caja), Object.assign({}, m.POSES.menu, { quieto: quieto, alPerder: function () { api = null; respaldo(caja); $('.m3-ctrl', M).hidden = true; }, alTocar: function () { caja.classList.add('tocada'); } }));
      var e = estado(); api.tamano(D.tamanos[e.t].escala); api.E.esc = api.E.escM; api.pon(D.pizzas[e.a].modelo, e.b ? D.pizzas[e.b].modelo : null, false);
      requestAnimationFrame(function () { requestAnimationFrame(function () { caja.classList.add('viva'); $('.m3-ctrl', M).hidden = false; }); });
    }).catch(function () { api = null; respaldo(caja); });
  }); });
})();
