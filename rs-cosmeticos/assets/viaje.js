/* viaje.js: se cae del mapa hasta la puerta, se abre y se recorre la tienda. Corre solo al llegar a la sección (≈15 s) y se puede pausar o repetir.
   Mapa: lienzo 2D con cámara propia (calles reales de OpenStreetMap, edificios ilustrativos). Tienda: planos con transform 3D y fotos de sus repisas.
   No usa WebGL ni librerías: funciona igual en celulares sencillos. Si el aparato va lento, baja la resolución solo.
   Con "menos movimiento" no arranca solo: enseña un cuadro y un botón para verlo. Sin JavaScript quedan las fotos y los textos. */
(function () {
  'use strict';
  var d = document, sec = d.querySelector('[data-viaje]');
  if (!sec || !('IntersectionObserver' in window)) return;   /* a propósito no depende de html.mov: con internet lento esa clase se apaga y se perdía el viaje */
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s) { return sec.querySelector(s); }, D = JSON.parse($('[data-vj-datos]').textContent);
  var esc = $('[data-vj-escena]'), lz = $('[data-vj-lienzo]'), c = lz.getContext('2d'); if (!c) return;
  var foto = $('[data-vj-foto]'), f1 = $('.vj-f1'), f2 = $('.vj-f2'), pu = $('[data-vj-puerta]'), h1 = $('.vj-h1'), h2 = $('.vj-h2'), cu = $('[data-vj-cuarto]'), mu = $('[data-vj-mundo]'), bt = $('[data-vj-boton]'), muros = [].slice.call(sec.querySelectorAll('.vc-mundo>*')), caps = [].slice.call(sec.querySelectorAll('[data-vj-c]'));
  sec.classList.add('vj-on'); lz.hidden = cu.hidden = bt.hidden = false;
  var css = getComputedStyle(d.documentElement), col = function (n) { return css.getPropertyValue(n).trim(); };
  var C = { fondo: col('--fondo'), piedra: col('--piedra'), marca: col('--marca'), tinta: col('--tinta'), papel: col('--papel') };
  var PAL = [['#fffafb', '#f3dbe3', '#e6c4d0'], ['#ffeef3', '#f2c9d6', '#e3b1c2'], ['#fff3e4', '#f4d8bd', '#e6c3a2'], ['#ffe3ec', '#f0b9cb', '#dfa1b7'], ['#fffdfb', '#efe3df', '#dfcfca']];
  var ORO = '#d9a441', ORO2 = '#a87722', logo = D.logo ? new Path2D(D.logo) : null;
  var W = 0, H = 0, vx = D.v[0], vy = D.v[1], tx = -vy, ty = vx, S = D.fachada;   /* v: hacia dentro del local; t: a lo largo de la fachada */
  var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; }, tramo = function (p, a, b) { return clamp((p - a) / (b - a)); };
  var suave = function (t) { return t * t * (3 - 2 * t); }, sale = function (t) { return 1 - Math.pow(1 - t, 3); };

  /* ---------- cámara ---------- */
  var P, f, r, u, F, cyy;
  function camara(e) {
    var dist = 430 * Math.pow(7.4 / 430, e), giro = (1 - suave(tramo(e, 0, .66))) * -2.3, inc = 1.0 - .93 * suave(tramo(e, .34, .93));
    var z = 1.55 + (1 - e) * 2, hx = vx * Math.cos(giro) - vy * Math.sin(giro), hy = vx * Math.sin(giro) + vy * Math.cos(giro), k = Math.cos(inc), s = Math.sin(inc);
    f = [hx * k, hy * k, -s]; r = [-hy, hx, 0]; u = [hx * s, hy * s, k];
    P = [S[0] - f[0] * dist, S[1] - f[1] * dist, z - f[2] * dist];
    F = W > H ? H * .98 : H * .74; cyy = H * (.5 + .04 * (1 - e));
  }
  function vista(x, y, z) { x -= P[0]; y -= P[1]; z -= P[2]; return [x * r[0] + y * r[1], x * u[0] + y * u[1] + z * u[2], x * f[0] + y * f[1] + z * f[2]]; }
  var CERCA = .4;
  function pinta2(q) { return [W / 2 + q[0] * F / q[2], cyy - q[1] * F / q[2]]; }
  function poli(pts) {   /* recorta contra el plano cercano y proyecta */
    var v = [], o = [], i, n = pts.length;
    for (i = 0; i < n; i++) v.push(vista(pts[i][0], pts[i][1], pts[i][2] || 0));
    for (i = 0; i < n; i++) {
      var a = v[i], b = v[(i + 1) % n], da = a[2] - CERCA, db = b[2] - CERCA;
      if (da >= 0) o.push(pinta2(a));
      if (da >= 0 !== db >= 0) { var t = da / (da - db); o.push(pinta2([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, CERCA + 1e-4])); }
    }
    return o.length > 2 ? o : null;
  }
  function traza(q, orden) {
    if (!q) return; var i;
    if (orden) { var s = 0; for (i = 0; i < q.length; i++) { var a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; } if (s < 0) q.reverse(); }
    c.moveTo(q[0][0], q[0][1]); for (i = 1; i < q.length; i++) c.lineTo(q[i][0], q[i][1]); c.closePath();
  }
  function llena(pts, color) { var q = poli(pts); if (!q) return; c.fillStyle = color; c.beginPath(); traza(q); c.fill(); }

  /* ---------- suelo ---------- */
  function fuera(a, b) {   /* tramo completo fuera de la pantalla o detrás de la cámara */
    var p = vista(a[0], a[1], 0), q = vista(b[0], b[1], 0), m = W / 2 / F * 1.15;
    return p[2] < -9 && q[2] < -9 || p[0] > p[2] * m + 9 && q[0] > q[2] * m + 9 || -p[0] > p[2] * m + 9 && -q[0] > q[2] * m + 9;
  }
  function calles(lista, ancho, color) {
    c.fillStyle = color; c.beginPath();
    lista.forEach(function (l) {
      for (var i = 0; i < l.length; i++) {
        var a = l[i], b = l[i + 1];
        if (b && fuera(a, b)) continue;
        if (b) { var L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * ancho, ny = (b[0] - a[0]) / L * ancho; traza(poli([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]), 1); }
        var cz = vista(a[0], a[1], 0)[2]; if (cz < CERCA || ancho * F / cz < 6) continue;   /* de lejos la unión no se nota */
        var q = []; for (var k = 0; k < 8; k++) q.push([a[0] + ancho * Math.cos(k * .7854), a[1] + ancho * Math.sin(k * .7854)]); traza(poli(q), 1);
      }
    });
    c.fill();
  }
  function rotulo(t, x, y, ang, alfa) {   /* texto acostado sobre la calle: transformación afín en su punto */
    var o = vista(x, y, 0); if (o[2] < 30 || alfa <= 0) return;
    var ux = Math.cos(ang), uy = Math.sin(ang), a = pinta2(o), b = pinta2(vista(x + ux, y + uy, 0)), e = pinta2(vista(x - uy, y + ux, 0));
    if (b[0] < a[0]) { b = [2 * a[0] - b[0], 2 * a[1] - b[1]]; e = [2 * a[0] - e[0], 2 * a[1] - e[1]]; }
    c.save(); c.transform(b[0] - a[0], b[1] - a[1], e[0] - a[0], e[1] - a[1], a[0], a[1]); c.scale(.1, .1); c.globalAlpha = alfa;
    c.font = '700 62px ' + col('--letra'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = C.tinta; c.fillText(t, 0, 0); c.restore();
  }

  /* ---------- edificios ---------- */
  function caja(x, y, a, b, h, tonos) {   /* a: medio ancho sobre t; b: medio fondo sobre v */
    var e = [[-a, -b], [a, -b], [a, b], [-a, b]].map(function (q) { return [x + tx * q[0] + vx * q[1], y + ty * q[0] + vy * q[1]]; });
    if (h * F / Math.max(1, vista(x, y, 0)[2]) > 1.5) for (var i = 0; i < 4; i++) {   /* de muy lejos solo se ve el techo */
      var p = e[i], q = e[(i + 1) % 4], nx = q[1] - p[1], ny = -(q[0] - p[0]);
      if (nx * (P[0] - p[0]) + ny * (P[1] - p[1]) >= 0) continue;
      llena([[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], h], [p[0], p[1], h]], tonos[i % 2 ? 2 : 1]);
    }
    if (P[2] > h) llena(e.map(function (q) { return [q[0], q[1], h]; }), tonos[0]);
  }
  var ED = D.edificios.concat([[S[0] + vx * 5, S[1] + vy * 5, 6, 5, 4.2, -1]]);
  function fach(a, z) { return [S[0] + tx * a - vx * .03, S[1] + ty * a - vy * .03, z]; }
  function rect(a, b, z1, z2, color) { llena([fach(a, z1), fach(b, z1), fach(b, z2), fach(a, z2)], color); }
  function local() {
    caja(S[0] + vx * 5, S[1] + vy * 5, 6, 5, 4.2, ['#ffd3e2', '#ffffff', '#f0e4e8']);
    if (vx * (P[0] - S[0]) + vy * (P[1] - S[1]) > 0) return;
    rect(-6, 6, 3.7, 4.2, C.marca);
    llena([fach(-2.6, 0), fach(2.6, 0), [S[0] + tx * 2.6 - vx * 1, S[1] + ty * 2.6 - vy * 1, 0], [S[0] - tx * 2.6 - vx * 1, S[1] - ty * 2.6 - vy * 1, 0]], '#d8cdd0');
    rect(-1.95, 1.95, .15, 3.05, ORO); rect(-1.82, -.06, .28, 2.92, '#f8c9d6'); rect(.06, 1.82, .28, 2.92, '#4a3b4c'); rect(-1.62, -.26, .5, 1.5, '#f29db8');
    if (logo) { var o = vista.apply(0, fach(.94, 2.2)); if (o[2] > 1) { var a = pinta2(o), k = F / o[2] * 1.3 / 900; if (k * 900 > 6) { c.save(); c.translate(a[0] - 450 * k, a[1] - 306 * k); c.scale(k, k); c.fillStyle = '#fff'; c.fill(logo); c.restore(); } } }
  }
  function pin(alfa) {   /* el globo con el logo marca la esquina desde el aire */
    if (alfa <= 0) return; var o = vista(S[0] + vx * 4, S[1] + vy * 4, 4.2); if (o[2] < 1) return;
    var a = pinta2(o), R = Math.min(W, H) * .078, y = a[1] - R * 2.1, k = R * 1.42 / 900;
    c.save(); c.globalAlpha = alfa; c.fillStyle = C.marca; c.beginPath(); c.arc(a[0], y, R, .24 * Math.PI, .76 * Math.PI, true); c.lineTo(a[0], a[1]); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(a[0], y, R * .84, 0, 7); c.fill();
    if (logo) { c.translate(a[0] - 450 * k, y - 306 * k); c.scale(k, k); c.fillStyle = C.tinta; c.fill(logo); } c.restore();
  }

  function dibuja(e) {
    camara(e);
    var hz = cyy - Math.tan(Math.asin(-f[2])) * F;   /* línea del horizonte */
    var g = c.createLinearGradient(0, Math.min(0, hz - H), 0, Math.max(1, hz)); g.addColorStop(0, '#ffd9e6'); g.addColorStop(1, '#fff1e2');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (hz < H) { c.fillStyle = '#f9d5e0'; c.fillRect(0, Math.max(0, hz), W, H); }
    c.fillStyle = '#cfe3c4'; c.beginPath(); D.parques.forEach(function (p) { traza(poli(p), 1); }); c.fill();
    var k = tramo(e, .6, .85), piso = 'rgb(' + Math.round(255 - 22 * k) + ',' + Math.round(255 - 38 * k) + ',' + Math.round(255 - 32 * k) + ')';   /* de cerca la calle toma color */
    calles(D.calles, 3.6, piso); calles(D.avenidas, 5.2, piso);
    D.rotulos.forEach(function (q) { rotulo(q[0], q[1], q[2], q[3], 1 - tramo(e, .45, .6)); });
    ED.map(function (b) { var v = vista(b[0], b[1], 0); return [v[2], b, Math.abs(v[0]) > Math.max(0, v[2]) * W / 2 / F + 14]; }).filter(function (x) { return x[0] > -8 && (!x[2] || x[1][5] < 0); }).sort(function (a, b) { return b[0] - a[0]; })
      .forEach(function (x) {   /* la ciudad se levanta en ola desde la tienda mientras se cae */
        var b = x[1]; if (b[5] < 0) return local(); if (lento && x[0] > 300) return;
        caja(b[0], b[1], b[2], b[3], b[4] * (.04 + .96 * sale(tramo(e * 2.1 - Math.hypot(b[0] - S[0], b[1] - S[1]) / 420, 0, .5))), PAL[b[5]]);
      });
    pin(1 - tramo(e, .55, .72));
  }

  /* ---------- las capas según el avance (0 a 1) y el recorrido (q, 0 a 1) ---------- */
  var V = .54, lento = false;   /* V: dónde termina la caída */
  function pon(el, o, t) { el.style.opacity = o.toFixed(3); el.style.visibility = o > .003 ? 'visible' : 'hidden'; if (t) el.style.transform = t; }
  /* cámara dentro de la tienda: [q, avance por el pasillo, giro en grados, paso a los lados]; las medidas son partes del alto de la escena */
  var RUTA = [[0, -.45, 0, 0], [.2, .05, 0, 0], [.4, .45, -40, .1], [.63, .85, 40, -.1], [.82, 1.02, 0, 0], [1, 1.14, 0, 0]];
  function camino(q) {
    var i = 1; while (i < RUTA.length - 1 && q > RUTA[i][0]) i++;
    var a = RUTA[i - 1], b = RUTA[i], z = RUTA[Math.max(0, i - 2)], w = RUTA[Math.min(RUTA.length - 1, i + 1)], h = b[0] - a[0], t = clamp((q - a[0]) / h), t2 = t * t, t3 = t2 * t;
    return [1, 2, 3].map(function (k) {   /* curva de Hermite: pasa por cada punto sin frenar */
      var ma = i > 1 ? (b[k] - z[k]) / (b[0] - z[0]) * h : 0, mb = i < RUTA.length - 1 ? (w[k] - a[k]) / (w[0] - a[0]) * h : 0;
      return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * mb;
    });
  }
  function capas(p, q) {
    var t0 = performance.now(); if (p < .62) dibuja(suave(tramo(p, .02, V)) * .55 + tramo(p, .02, V) * .45);
    esc.dataset.ms = (performance.now() - t0).toFixed(1);
    lz.style.visibility = p < .78 ? 'visible' : 'hidden';
    var a = sale(tramo(p, .49, .58)), z = suave(tramo(p, .6, .8)), ab = suave(tramo(p, .79, .97));
    pon(foto, p < .775 ? a : 0, 'translate(-50%,0) scale(' + ((.42 + .58 * a) * (1 + .75 * z)).toFixed(4) + ')');
    f1.style.transform = 'scale(' + (1 + .1 * z).toFixed(4) + ')';
    f2.style.transform = 'translateX(' + (9 * z + 2.5 * (1 - a)).toFixed(2) + '%) scale(' + (1 + .2 * z).toFixed(4) + ')';
    /* la tienda se prepara repisa por repisa detrás de la foto, casi transparente, para que no se trabe al abrir la puerta */
    pon(cu, p < .6 ? 0 : p < .77 ? .004 : 1);
    muros.forEach(function (m, i) { var v = p >= .6 + i * .016 ? 'visible' : 'hidden'; if (m.style.visibility !== v) m.style.visibility = v; });
    if (p >= .6) { var m = camino(q), F3 = H * .9; mu.style.transform = 'translateZ(' + F3.toFixed(1) + 'px) rotateY(' + m[1].toFixed(2) + 'deg) translate3d(' + (-m[2] * H).toFixed(1) + 'px,' + (.02 * H * Math.sin(q * 26) * (1 - q) * .35).toFixed(1) + 'px,' + (m[0] * H).toFixed(1) + 'px)'; }
    pon(pu, tramo(p, .7, .765) * (1 - tramo(p, .95, .99)), 'scale(' + (1 + .06 * suave(tramo(p, .7, .8)) + .14 * ab).toFixed(4) + ')');   /* el cristal tapa el cambio de la foto por la tienda */
    h1.style.transform = 'translateX(' + (-101 * ab).toFixed(2) + '%)'; h2.style.transform = 'translateX(' + (101 * ab).toFixed(2) + '%)';
    var k = p < .24 ? 0 : p < .5 ? 1 : p < .77 ? 2 : p < .9 ? -1 : q < .8 ? 3 : 4;
    caps.forEach(function (x, i) { x.classList.toggle('on', i === k); });
    esc.dataset.avance = p.toFixed(3); esc.dataset.recorre = q.toFixed(3); esc.dataset.parada = k;
  }

  /* ---------- reloj: avanza solo mientras se ve. Si un cuadro tarda, no salta: solo dura un poco más ---------- */
  var AFUERA = 8.2, ENTRA = 6.9, TOTAL = 16.5, t = 0, antes = 0, corre = false, visto = false, pausa = quieto, id = 0, malos = 0;
  function pinta() { capas(clamp(t / AFUERA), clamp((t - ENTRA) / (TOTAL - ENTRA))); }
  function letra() { var x = t >= TOTAL ? 'Repetir recorrido' : pausa ? (t > 0 && !quieto ? 'Seguir' : 'Ver el recorrido') : 'Pausar'; if (bt.textContent !== x) bt.textContent = x; bt.classList.toggle('llama', x !== 'Pausar'); }
  function paso(ya) {
    if (!corre) return;
    var dt = Math.min(50, ya - antes); antes = ya; t = Math.min(TOTAL, t + dt / 1000); pinta();
    malos = +esc.dataset.ms > 11 ? malos + 1 : Math.max(0, malos - 1); if (malos > 6 && !lento) { lento = true; talla(1); }
    if (t >= TOTAL) { corre = false; letra(); return; }
    id = requestAnimationFrame(paso);
  }
  function anda() { var v = visto && !pausa && !d.hidden && t < TOTAL; if (v && !corre) { corre = true; antes = performance.now(); id = requestAnimationFrame(paso); } else if (!v && corre) { corre = false; cancelAnimationFrame(id); } letra(); }
  bt.addEventListener('click', function () { if (t >= TOTAL) { t = 0; pausa = false; } else pausa = !pausa; quieto = false; anda(); });
  function talla(otra) {
    var n = lento ? 1 : Math.min(window.devicePixelRatio || 1, 1.5), w = esc.clientWidth, h = esc.clientHeight;
    if (!w || w === W && h === H && otra !== 1) return;
    W = w; H = h; esc.style.setProperty('--h', H + 'px'); lz.width = Math.round(W * n); lz.height = Math.round(H * n); c.setTransform(n, 0, 0, n, 0, 0); pinta();
  }
  /* las fotos se piden antes de llegar, para que con internet lento ya estén */
  var io = new IntersectionObserver(function (es) { if (!es.some(function (e) { return e.isIntersecting; })) return; io.disconnect(); [].forEach.call(sec.querySelectorAll('img'), function (i) { i.loading = 'eager'; if (i.decode) i.decode().catch(function () {}); }); }, { rootMargin: '150% 0px' }); io.observe(esc);
  new IntersectionObserver(function (es) { visto = es[es.length - 1].intersectionRatio >= .45; anda(); }, { threshold: [0, .45, .6] }).observe(esc);
  d.addEventListener('visibilitychange', anda);
  if (window.ResizeObserver) new ResizeObserver(talla).observe(esc); else addEventListener('resize', talla);
  if (d.fonts) d.fonts.ready.then(function () { if (!corre) pinta(); });
  if (quieto) t = AFUERA * .4;   /* un cuadro del barrio en 3D, sin moverse */
  talla(); letra();
})();
