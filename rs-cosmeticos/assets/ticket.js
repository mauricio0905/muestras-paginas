/* ticket.js: el pedido como imagen (PNG) con folio, hecho en el navegador con canvas. Se enciende con servicios.pedido.ticket.
   Celular que puede compartir archivos: abre el menú de compartir con la imagen y el texto. Los demás: WhatsApp con el texto y botón para descargar.
   El folio se hace aquí y no se registra en ningún lado: sirve para nombrar el pedido, no prueba que exista. Va antes de carrito.js, que le pide el folio para el mensaje. */
(function () {
  'use strict';
  var d = document, hoja = d.querySelector('[data-carrito][data-ticket]'), O; if (!hoja) return;
  try { O = JSON.parse(hoja.dataset.ticket); } catch (e) { return; }
  var $ = function (s) { return hoja.querySelector(s); }, CLAVE = 'pedido-' + hoja.dataset.carrito, LETRAS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   /* sin 0/O ni 1/I */
  var dos = function (n) { return (n < 10 ? '0' : '') + n; }, pesos = function (n) { return '$' + n.toLocaleString('en-US'); };
  var ultimo = null, borrador = '', firma = ''; try { ultimo = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { /* sin almacenamiento */ }
  if (!ultimo || typeof ultimo.folio !== 'string') ultimo = null;

  function nuevo() {
    var h = new Date(), a = crypto.getRandomValues(new Uint8Array(4)), s = '';
    for (var i = 0; i < 4; i++) s += LETRAS[a[i] & 31];
    return O.prefijo + '-' + dos(h.getFullYear() % 100) + dos(h.getMonth() + 1) + dos(h.getDate()) + '-' + s;
  }
  function folio(f) {   /* el mismo pedido conserva su folio; si cambia después de mandarlo, estrena otro */
    firma = f; var hoy = nuevo().slice(0, -5);
    if (ultimo && ultimo.firma === f && ultimo.folio.indexOf(hoy) === 0) return ultimo.folio;
    if (!borrador || borrador.indexOf(hoy) || (ultimo && borrador === ultimo.folio)) borrador = nuevo();
    return borrador;
  }

  /* ---------- dibujo: 1080 de ancho; el alto depende de los renglones ---------- */
  var W = 1080, CABEZA = 580, FILA = 190, PIE = 500, alto = function (n) { return CABEZA + FILA * n + PIE; };
  function carga(src) { return new Promise(function (si) { var i = new Image(); i.onload = function () { si(i); }; i.onerror = function () { si(null); }; i.src = src; }); }   /* una foto que falle no detiene el ticket */
  function logo(color) {
    var s = d.querySelector('.logo-propio svg'); if (!s) return Promise.resolve(null);
    s = s.cloneNode(true); var v = s.getAttribute('viewBox').split(/[\s,]+/); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', v[2]); s.setAttribute('height', v[3]); s.setAttribute('color', color); if (!s.getAttribute('fill')) s.setAttribute('fill', color);
    return carga('data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(s)));
  }
  function dibuja(p) {
    var css = getComputedStyle(d.documentElement), v = function (n) { return css.getPropertyValue('--' + n).trim(); }, T = v('titulos'), L = v('letra');
    var fuentes = d.fonts ? Promise.all(['400 40px ' + T, '500 30px ' + L, '800 36px ' + L].map(function (f) { return d.fonts.load(f).catch(function () {}); })) : null;
    return Promise.all([fuentes, logo(v('tinta')), Promise.all(p.items.map(function (x) { return carga(x.foto); }))]).then(function (r) {
      var c = d.createElement('canvas'), g = c.getContext('2d'), H = c.height = alto(p.items.length), im = r[1], y; c.width = W;
      var txt = function (t, x, y, f, color, lado) { g.font = f; g.fillStyle = color; g.textAlign = lado || 'left'; g.fillText(t, x, y); };
      var caja = function (x, y, w, h, q) { g.beginPath(); g.moveTo(x + q, y); g.arcTo(x + w, y, x + w, y + h, q); g.arcTo(x + w, y + h, x, y + h, q); g.arcTo(x, y + h, x, y, q); g.arcTo(x, y, x + w, y, q); g.closePath(); };
      var cabe = function (t, w) { if (g.measureText(t).width <= w) return t; while (t && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t.trim() + '…'; };
      var raya = function (y) { g.save(); g.strokeStyle = v('piedra'); g.lineWidth = 4; g.setLineDash([14, 12]); g.beginPath(); g.moveTo(60, y); g.lineTo(W - 60, y); g.stroke(); g.restore(); };
      g.textBaseline = 'alphabetic'; g.fillStyle = v('papel'); g.fillRect(0, 0, W, H);
      /* el letrero encendido, el canto de mármol y su tira de luces */
      var m = g.createLinearGradient(0, 0, 0, 320); m.addColorStop(0, '#ffe9d2'); m.addColorStop(1, v('pared') || v('sol')); g.fillStyle = m; g.fillRect(0, 0, W, 320);
      m = g.createRadialGradient(W / 2, 130, 20, W / 2, 130, 330); m.addColorStop(0, 'rgba(255,184,77,.75)'); m.addColorStop(1, 'rgba(255,184,77,0)'); g.fillStyle = m; g.fillRect(0, 0, W, 320);
      if (im) { var h = 170, w = h * im.width / im.height; g.drawImage(im, (W - w) / 2, 40, w, h); if ('letterSpacing' in g) g.letterSpacing = '12px'; txt(O.logo, W / 2 + 6, 280, '800 46px ' + L, v('marca'), 'center'); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
      else txt(p.negocio, W / 2, 190, '400 84px ' + T, v('marca'), 'center');
      g.fillStyle = '#fff'; g.fillRect(0, 320, W, 16); g.fillStyle = v('oro') || v('acento'); g.fillRect(0, 336, W, 6); g.fillStyle = v('sol'); g.fillRect(0, 342, W, 26); g.fillStyle = '#fff'; for (y = 18; y < W; y += 29) { g.beginPath(); g.arc(y, 355, 6, 0, 7); g.fill(); }
      txt('Folio de tu pedido', W / 2, 428, '700 32px ' + L, v('suave'), 'center'); txt(p.folio, W / 2, 502, '400 68px ' + T, v('marca'), 'center'); txt(p.fecha, W / 2, 550, '700 32px ' + L, v('tinta'), 'center'); raya(CABEZA - 6);
      p.items.forEach(function (x, i) {
        var y0 = CABEZA + FILA * i, f = r[2][i], lin = [''], tope = 540;
        g.save(); caja(60, y0 + 18, 154, 154, 22); g.fillStyle = v('piedra'); g.fill(); g.clip(); if (f && f.width) { var q = Math.min(f.width, f.height); g.drawImage(f, (f.width - q) / 2, (f.height - q) / 2, q, q, 60, y0 + 18, 154, 154); } g.restore();
        g.font = '800 34px ' + L; x.nombre.split(' ').forEach(function (z) { var k = lin.length - 1, s = (lin[k] + ' ' + z).trim(); if (g.measureText(s).width <= tope || !lin[k] || k) lin[k] = s; else lin.push(z); });   /* a lo más dos renglones */
        lin.forEach(function (s, k) { g.font = '800 34px ' + L; txt(cabe(s, tope), 240, y0 + 58 + 42 * k, g.font, v('tinta')); });
        g.font = '600 30px ' + L; txt(cabe('Cantidad: ' + x.n + (x.t ? '  ·  Tono: ' + x.t : ''), 540), 240, y0 + 62 + 42 * lin.length, g.font, v('suave'));
        txt(pesos(x.precio * x.n), W - 60, y0 + 58, '800 38px ' + L, v('tinta'), 'right'); if (x.n > 1) txt(pesos(x.precio) + ' c/u', W - 60, y0 + 100, '600 28px ' + L, v('suave'), 'right');
        raya(y0 + FILA - 6);
      });
      y = CABEZA + FILA * p.items.length;
      txt('Entrega', 60, y + 56, '600 32px ' + L, v('suave')); g.font = '800 32px ' + L; txt(cabe(p.entrega, 760), W - 60, y + 56, g.font, v('tinta'), 'right');
      txt('Total', 60, y + 160, '400 60px ' + T, v('tinta')); txt(pesos(p.total), W - 60, y + 160, '400 84px ' + T, v('marca'), 'right');
      if (p.aviso) { g.font = '800 34px ' + L; w = Math.min(W - 120, g.measureText(p.aviso).width + 72); caja((W - w) / 2, y + 206, w, 76, 38); g.fillStyle = v('sol'); g.fill(); txt(cabe(p.aviso, w - 40), W / 2, y + 256, '800 34px ' + L, v('tinta'), 'center'); }
      g.fillStyle = v('marca'); g.fillRect(0, y + 326, W, PIE - 326);
      txt(p.negocio, W / 2, y + 398, '400 46px ' + T, v('fondo'), 'center'); g.font = '700 32px ' + L; txt(cabe(O.pie, W - 100), W / 2, y + 450, g.font, v('fondo'), 'center');
      return new Promise(function (si, no) { c.toBlob(function (b) { if (b) si(new File([b], 'pedido-' + p.folio + '.png', { type: 'image/png' })); else no(new Error('sin imagen')); }, 'image/png'); });
    });
  }

  /* ---------- se prepara con el carrito abierto: al tocar Enviar ya está listo y el celular deja abrir el menú de compartir ---------- */
  var hecho = null, espera = 0;   /* hecho: { clave, p: pedido, f: promesa del archivo } */
  function prepara() {
    clearTimeout(espera); var p = window.Carrito && Carrito.pedido(); if (!p) return null;
    var h = new Date(), k = p.folio + firma + h.getHours() + dos(h.getMinutes()); if (hecho && hecho.clave === k) return hecho;
    p.fecha = dos(h.getDate()) + '/' + dos(h.getMonth() + 1) + '/' + h.getFullYear() + ', ' + h.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
    var yo = hecho = { clave: k, firma: firma, p: p, f: dibuja(p) }; yo.f.catch(function () { if (hecho === yo) hecho = null; }); return yo;
  }
  var enviar = $('[data-car-wa]'), panel = $('[data-tk]'), dice = $('[data-tk-dice]'), chat = $('[data-tk-chat]'), baja = $('[data-tk-baja]'), previo = $('[data-tk-ultimo]'), ocupado = false, visto = null;
  function comparte() {   /* en computadora el menú de compartir casi nunca trae WhatsApp: ahí se abre WhatsApp directo */
    try { return !!navigator.share && !!navigator.canShare && matchMedia('(pointer:coarse)').matches && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch (e) { return false; }
  }
  function muestra(t, conChat, texto) { dice.textContent = t; chat.hidden = !conChat; if (conChat) { chat.href = enviar.href; chat.lastChild.textContent = texto; } panel.hidden = false; }
  function guarda(x) {
    ultimo = { folio: x.p.folio, firma: x.firma, fecha: x.p.fecha, total: x.p.total, entrega: x.p.entrega, items: x.p.items.map(function (i) { return { id: i.id, t: i.t, n: i.n, precio: i.precio }; }) };
    try { localStorage.setItem(CLAVE, JSON.stringify(ultimo)); } catch (e) { /* navegación privada */ }
  }
  enviar.addEventListener('click', function (e) {
    if (ocupado) { e.preventDefault(); return; }
    var x = prepara(); if (!x) return; visto = x;
    if (!comparte()) { guarda(x); muestra('Tu pedido es el ' + x.p.folio + '. Si quieres, descarga el ticket y mándalo en el mismo chat.', false); return; }   /* el enlace abre WhatsApp como siempre */
    e.preventDefault(); ocupado = true; enviar.setAttribute('aria-busy', 'true'); var texto = decodeURIComponent(enviar.href.split('text=')[1]);
    x.f.then(function (f) { return navigator.share({ files: [f], text: texto }); }).then(function () {
      guarda(x); muestra('Compartiste el pedido ' + x.p.folio + '. ¿No encontraste nuestro chat? Ábrelo aquí con el texto listo.', true, 'Abrir el chat');
    }, function (e) {
      muestra(e && e.name === 'AbortError' ? 'No se mandó nada y tu carrito sigue igual. También puedes mandar solo el texto.' : 'No se pudo compartir la imagen. Manda el texto o descarga el ticket.', true, 'Mandar solo el texto');
    }).then(function () { ocupado = false; enviar.removeAttribute('aria-busy'); });
  });
  chat.addEventListener('click', function () { if (visto) guarda(visto); });
  baja.addEventListener('click', function () {
    if (!visto) return;
    visto.f.then(function (f) { var u = URL.createObjectURL(f), a = d.createElement('a'); a.href = u; a.download = f.name; d.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }, function () { dice.textContent = 'No se pudo hacer la imagen. Tu pedido va completo en el texto.'; });
  });
  function reciente() { previo.hidden = !ultimo; if (ultimo) previo.textContent = 'Tu último pedido: ' + ultimo.folio + (ultimo.fecha ? ' (' + ultimo.fecha + ')' : ''); }
  d.addEventListener('carrito:abre', function () { panel.hidden = true; reciente(); $('[data-tk-ayuda]').hidden = !comparte(); prepara(); });
  d.addEventListener('carrito:pinta', function () {
    if (visto && visto.firma !== firma) { panel.hidden = true; visto = null; }
    if (hoja.open) { clearTimeout(espera); espera = setTimeout(prepara, 300); }
  });
  window.Ticket = { folio: folio, nuevo: nuevo, alto: alto, ancho: W, archivo: function () { var x = prepara(); return x ? x.f : Promise.reject(new Error('carrito vacío')); } };
})();
