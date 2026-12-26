/* joyas3d.js: anillo de la portada y visor de joyas en 3D. La escena (three.js) se baja solo cuando hace falta y nunca bloquea la página.
   Sin WebGL, con ahorro de datos o si algo falla, se quedan las imágenes y todo lo demás funciona igual. */
(function () {
  'use strict';
  var d = document, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, modulo = d.currentScript.src.replace(/joyas3d\.js/, 'joyas.min.js');
  function puede() {
    var c = navigator.connection; if (c && c.saveData) return false;
    try { var g = d.createElement('canvas').getContext('webgl2'); if (!g || !g.getExtension('EXT_color_buffer_float') && !g.getExtension('EXT_color_buffer_half_float')) return false; var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return true; } catch (e) { return false; }
  }
  var hay = puede(), prom = null;
  function escena() { return prom || (prom = import(modulo)); }
  function alVer(el, margen, f) { var io = new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) { io.disconnect(); f(); } }, { rootMargin: margen }); io.observe(el); }
  function trasCargar(f) { var g = function () { (window.requestIdleCallback || function (h) { setTimeout(h, 200); })(f, { timeout: 1500 }); }; d.readyState === 'complete' ? g() : addEventListener('load', g); }
  function respaldo(c) { c.classList.remove('viva'); c.classList.add('sin3d'); }
  function viva(c, f) { requestAnimationFrame(function () { requestAnimationFrame(function () { c.classList.add('viva'); if (f) f(); }); }); }

  /* ---------- portada: el anillo gira con el dedo y acompaña al scroll y al cursor ---------- */
  var pc = $('[data-joya=portada]');
  if (pc) {
    if (!hay || quieto) respaldo(pc);
    else trasCargar(function () { setTimeout(function () { alVer(pc, '0px', function () {
      escena().then(function (m) {
        var a = m.crear($('canvas', pc), { auto: .22, alPerder: function () { respaldo(pc); } }), px = 0, meta = 0, sigue = false;
        a.pon(pc.dataset.pieza, false); viva(pc);
        function paso() { var f = a.E.sobre + (meta - a.E.sobre) * .12; a.sobre(f); if (Math.abs(meta - f) > .002) requestAnimationFrame(paso); else sigue = false; }
        function mueve() { meta = px + scrollY / innerHeight * 1.5; if (!sigue && scrollY < innerHeight * 1.4) { sigue = true; requestAnimationFrame(paso); } }
        addEventListener('scroll', mueve, { passive: true });
        if (matchMedia('(hover: hover) and (pointer: fine)').matches) pc.closest('.portada').addEventListener('pointermove', function (e) { px = (e.clientX / innerWidth - .5) * .5; mueve(); });
      }).catch(function () { respaldo(pc); });
    }); }, 900); });
  }

  /* ---------- visor ---------- */
  var V = $('[data-visor]'); if (!V) return;
  var D = JSON.parse($('#datos-visor').textContent), caja = $('[data-joya=visor]', V), api = null, ajena = null, compra = $('[data-compra]', V);
  var radios = $$('.vj-lista input', V), metales = $$('.vj-metal input', V);
  function val(l) { var x = l.filter(function (r) { return r.checked; })[0]; return x ? x.value : null; }
  function texto(s, t) { $(s, V).textContent = t; }
  function detalles(l) { var u = $('[data-det]', V); u.textContent = ''; l.forEach(function (t) { var li = d.createElement('li'); li.textContent = t; u.append(li); }); }
  function metal(m) { metales.forEach(function (r) { r.checked = r.value === m; }); if (api) api.metal(m); caja.dataset.metal = m; }
  function pinta() {
    var id = val(radios), p = D.piezas[id]; ajena = null; compra.hidden = true; $('.vj-metal', V).hidden = !hay;
    texto('[data-eti]', D.etiqueta); texto('[data-nombre]', p.nombre); texto('[data-texto]', p.texto); detalles(p.detalles);
    $$('.joya-img', caja).forEach(function (i) { if (i.dataset.de) i.classList.toggle('fuera', i.dataset.de !== id); else i.remove(); });
    caja.dataset.pieza = id; if (api) api.pon(id);
  }
  radios.forEach(function (r) { r.addEventListener('change', function () { pinta(); var l = r.closest('li'), u = l.parentElement; if (u.scrollWidth > u.clientWidth + 4) u.scrollTo({ left: l.offsetLeft - (u.clientWidth - l.offsetWidth) / 2, behavior: quieto ? 'auto' : 'smooth' }); }); });
  metales.forEach(function (r) { r.addEventListener('change', function () { metal(r.value); }); });
  $('[data-acerca]', V).addEventListener('click', function () { api && api.acerca(api.E.zm * 1.3); });
  $('[data-aleja]', V).addEventListener('click', function () { api && api.acerca(api.E.zm / 1.3); });
  caja.addEventListener('keydown', function (e) {
    if (!api || e.target !== caja) return; var k = e.key;
    if (k === 'ArrowLeft') api.gira(-.4); else if (k === 'ArrowRight') api.gira(.4); else if (k === 'ArrowUp') api.inclina(.12); else if (k === 'ArrowDown') api.inclina(-.12);
    else if (k === '+' || k === '=') api.acerca(api.E.zm * 1.2); else if (k === '-') api.acerca(api.E.zm / 1.2); else return;
    e.preventDefault();
  });
  /* una pieza del catálogo (la manda joyero.js) */
  var pend = null;
  d.addEventListener('ver3d', function (e) {
    var p = ajena = e.detail; radios.forEach(function (r) { r.checked = false; });
    texto('[data-eti]', 'Del catálogo · clave ' + p.clave); texto('[data-nombre]', p.nombre); texto('[data-texto]', 'Es un dibujo 3D para darte una idea de la forma. La pieza real puede verse distinta: revisa la foto oficial.'); detalles([]);
    texto('[data-precio]', '$' + p.precio.toLocaleString('en-US')); compra.hidden = false; $('.vj-metal', V).hidden = true; caja.dataset.pieza = p.modelo; metal(p.metal);
    $$('.joya-img', caja).forEach(function (i) { if (i.dataset.de) i.classList.add('fuera'); else i.remove(); });
    if (p.img) { var im = p.img.cloneNode(); im.className = 'joya-img'; im.loading = 'eager'; caja.prepend(im); }
    if (api) api.pon(p.modelo); else pend = p;
    caja.scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' }); caja.focus({ preventScroll: true });
  });
  $('[data-visor-quiero]', V).addEventListener('click', function () { if (ajena) { d.dispatchEvent(new CustomEvent('quiero', { detail: ajena.id })); var b = this; b.textContent = 'Está en tu lista'; setTimeout(function () { b.textContent = 'Lo quiero'; }, 1800); } });
  caja.dataset.pieza = val(radios) || radios[0].value; caja.dataset.metal = val(metales) || 'amarillo';
  if (!hay) { respaldo(caja); $('.vj-metal', V).hidden = true; return; }
  trasCargar(function () { alVer(caja, '700px', function () {
    escena().then(function (m) {
      api = m.crear($('canvas', caja), { quieto: quieto, metal: caja.dataset.metal, alPerder: function () { api = null; respaldo(caja); $('.vj-ctrl', V).hidden = true; $('.vj-metal', V).hidden = true; }, alTocar: function () { caja.classList.add('tocada'); } });
      api.pon(pend ? pend.modelo : caja.dataset.pieza, false); viva(caja, function () { $('.vj-ctrl', V).hidden = false; });
    }).catch(function () { api = null; respaldo(caja); $('.vj-metal', V).hidden = true; });
  }); });
})();
