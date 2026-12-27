/* lujo.js: motor de movimiento de lujo (diseno.movimiento = "lujo").
   Solo mueve transform, opacity y clip-path. Con movimiento reducido o sin JavaScript la página queda completa y quieta.
   Piezas: revelados al hacer scroll, títulos por palabra, parallax, halo del cursor, cinta, galería con arrastre,
   contadores, línea de progreso de un recorrido y barra de progreso de la página. */
(function () {
  'use strict';
  window.__lujo = true;
  var d = document, html = d.documentElement, mov = html.classList.contains('mov');
  var fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var raf = window.requestAnimationFrame.bind(window);

  /* ---------- títulos: cada palabra sube desde su máscara ---------- */
  function partir(el) {
    var i = 0;
    (function rec(nodo) {
      Array.prototype.slice.call(nodo.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.append(p); return; }
            var m = d.createElement('span'), x = d.createElement('span');
            m.className = 'pal'; x.className = 'pal-i'; x.textContent = p;
            x.style.transitionDelay = Math.round(Math.pow(i++, 0.8) * 60) + 'ms';   /* pasos que se acortan: ola, no fila */
            m.append(x); frag.append(m);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) rec(n);
      });
    })(el);
  }

  /* ---------- revelados (una sola vez) ---------- */
  if (mov) {
    $$('[data-rv=titulo]').forEach(partir);
    $$('[data-rv=lista]').forEach(function (l) {
      Array.prototype.slice.call(l.children).forEach(function (c, i) { c.style.transitionDelay = Math.round(Math.pow(Math.min(i, 7), 0.75) * 85) + 'ms'; });
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target; t.classList.add('vis'); io.unobserve(t);
        if (t.dataset.rv === 'titulo') setTimeout(function () { t.classList.add('hecho'); }, 1700);   /* ya subió: quita la máscara para no recortar rasgos */
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    var todos = $$('[data-rv]');
    todos.forEach(function (el) { if (el.getBoundingClientRect().bottom < 0) el.classList.add('vis', 'ya'); });   /* ya pasados al recargar: sin animación */
    /* lo que ya se ve al abrir espera a que termine la portada (≈0.6 s) para no competir con ella */
    setTimeout(function () { todos.forEach(function (el) { if (!el.classList.contains('vis')) io.observe(el); }); }, 550);
  }

  /* ---------- scroll: parallax, línea de recorrido y progreso (un solo rAF) ---------- */
  var par = mov && fino && innerWidth > 900 ? $$('[data-par]') : [];
  var lineas = mov ? $$('[data-linea]') : [];
  var prog = mov ? $$('[data-progreso]') : [];
  var enVista = new Set();
  if (par.length) {
    html.classList.add('par-on');
    var iop = new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? enVista.add(e.target) : enVista.delete(e.target); }); }, { rootMargin: '15% 0px' });
    par.forEach(function (el) { iop.observe(el); });
  }
  var pend = false;
  function pinta() {
    pend = false;
    var h = innerHeight;
    enVista.forEach(function (el) {
      var r = el.getBoundingClientRect(), k = +el.dataset.par || 0.1, c = (r.top + r.height / 2 - h / 2) / h;
      var im = el.querySelector('img'); if (im) im.style.translate = '0 ' + (-c * k * r.height).toFixed(1) + 'px';
    });
    lineas.forEach(function (el) {
      var r = el.parentElement.getBoundingClientRect(), p = Math.min(1, Math.max(0, (h * 0.55 - r.top) / r.height));
      el.style.transform = 'scaleY(' + p.toFixed(4) + ')';
    });
    if (prog.length) {
      var t = Math.max(1, d.documentElement.scrollHeight - h), p2 = Math.min(1, scrollY / t);
      prog.forEach(function (el) { el.style.transform = el.dataset.progreso === 'x' ? 'scaleX(' + p2.toFixed(4) + ')' : 'translateY(' + (-p2 * (+el.dataset.recorrido || 600)).toFixed(1) + 'px)'; });
    }
  }
  if (par.length || lineas.length || prog.length) {
    addEventListener('scroll', function () { if (!pend) { pend = true; raf(pinta); } }, { passive: true });
    addEventListener('resize', function () { if (!pend) { pend = true; raf(pinta); } });
    pinta();
  }

  /* ---------- tiempos que se encienden al pasar por el centro ---------- */
  var luces = $$('[data-luz]');
  if (luces.length) {
    var iol = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('luz'); }); }, { rootMargin: '-40% 0px -50% 0px' });
    luces.forEach(function (el) { iol.observe(el); });
  }

  /* ---------- halo del cursor (solo escritorio) ---------- */
  if (mov && fino && d.body.classList.contains('con-halo')) {
    var halo = d.createElement('div'); halo.className = 'halo'; halo.setAttribute('aria-hidden', 'true'); d.body.append(halo);
    var hx = innerWidth / 2, hy = innerHeight / 2, tx = hx, ty = hy, vivo = false;
    function sigue() {
      hx += (tx - hx) * 0.14; hy += (ty - hy) * 0.14;
      halo.style.transform = 'translate3d(' + hx.toFixed(1) + 'px,' + hy.toFixed(1) + 'px,0)';
      if (Math.abs(tx - hx) + Math.abs(ty - hy) > 0.5) raf(sigue); else vivo = false;
    }
    addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY; halo.classList.add('on');
      if (!vivo) { vivo = true; raf(sigue); }
    }, { passive: true });
    d.addEventListener('pointerleave', function () { halo.classList.remove('on'); });
  }

  /* ---------- cinta: se detiene cuando no se ve ---------- */
  $$('.cinta').forEach(function (c) {
    new IntersectionObserver(function (es) { c.classList.toggle('quieta', !es[0].isIntersecting); }).observe(c);
  });

  /* ---------- adornos vivos: se pausan cuando no se ven ---------- */
  $$('[data-vivo]').forEach(function (c) {
    new IntersectionObserver(function (es) { c.classList.toggle('quieta', !es[0].isIntersecting); }).observe(c);
  });

  /* ---------- galería: desliza con el dedo (nativo), arrastra con el mouse y botones ---------- */
  $$('[data-gal]').forEach(function (g) {
    var pista = g.querySelector('.gal-pista'), ant = g.querySelector('[data-ant]'), sig = g.querySelector('[data-sig]'), barra = g.querySelector('.gal-barra i');
    $$('img', pista).forEach(function (i) { i.draggable = false; });
    var suave = mov ? 'smooth' : 'auto';
    function paso() { var a = pista.children[0], b = pista.children[1]; return a && b ? b.getBoundingClientRect().left - a.getBoundingClientRect().left : pista.clientWidth * 0.8; }
    function pintaG() {
      var max = pista.scrollWidth - pista.clientWidth, p = max > 0 ? pista.scrollLeft / max : 1;
      if (barra) barra.style.transform = 'scaleX(' + (0.12 + 0.88 * p).toFixed(4) + ')';
      ant.disabled = pista.scrollLeft < 4; sig.disabled = pista.scrollLeft > max - 4;
    }
    ant.addEventListener('click', function () { pista.scrollBy({ left: -paso(), behavior: suave }); });
    sig.addEventListener('click', function () { pista.scrollBy({ left: paso(), behavior: suave }); });
    var pg = false; pista.addEventListener('scroll', function () { if (!pg) { pg = true; raf(function () { pg = false; pintaG(); }); } }, { passive: true });
    addEventListener('resize', pintaG); pintaG();
    /* mouse: sigue el puntero 1:1 y al soltar conserva la velocidad (inercia que se frena sola) */
    var x0 = 0, s0 = 0, arr = false, movio = false, vel = 0, ux = 0, ut = 0, inercia = 0;
    pista.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      cancelAnimationFrame(inercia); arr = true; movio = false; x0 = ux = e.clientX; ut = e.timeStamp; s0 = pista.scrollLeft; vel = 0;
    });
    pista.addEventListener('pointermove', function (e) {
      if (!arr) return;
      var dx = e.clientX - x0;
      if (!movio && Math.abs(dx) > 5) { movio = true; pista.classList.add('arrastrando'); pista.setPointerCapture(e.pointerId); }
      if (!movio) return;
      pista.scrollLeft = s0 - dx;
      var dt = e.timeStamp - ut; if (dt > 0) vel = 0.8 * ((e.clientX - ux) / dt) + 0.2 * vel;
      ux = e.clientX; ut = e.timeStamp;
    });
    function suelta() {
      if (!arr) return; arr = false;
      if (!movio) return;
      var v = vel * 16;
      function frena() {
        v *= 0.92; pista.scrollLeft -= v;
        if (mov && Math.abs(v) > 0.6) inercia = raf(frena); else pista.classList.remove('arrastrando');   /* al quitar la clase vuelve el imán */
      }
      frena();
    }
    pista.addEventListener('pointerup', suelta); pista.addEventListener('pointercancel', suelta);
    pista.addEventListener('click', function (e) { if (movio) { e.preventDefault(); e.stopPropagation(); movio = false; } }, true);
  });

  /* ---------- contadores: cuentan una vez al aparecer; el número final ya está en el HTML ---------- */
  if (mov) {
    var fmt = new Intl.NumberFormat('es-MX');
    var ioc = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; ioc.unobserve(e.target);
        var el = e.target, n = +el.dataset.cuenta, t0 = 0, dur = 1500;
        function cuenta(t) {
          if (!t0) t0 = t;
          var k = Math.min(1, (t - t0) / dur), v = 1 - Math.pow(1 - k, 4);
          el.textContent = fmt.format(Math.round(n * v));
          if (k < 1) raf(cuenta);
        }
        raf(cuenta);
      });
    }, { rootMargin: '0px 0px -15% 0px' });
    $$('[data-cuenta]').forEach(function (el) {
      if (el.getBoundingClientRect().top < innerHeight) return;   /* ya visible: se queda con su número */
      el.style.minWidth = el.getBoundingClientRect().width + 'px';   /* sin brincos de ancho mientras cuenta */
      el.textContent = '0'; ioc.observe(el);
    });
  }
})();
