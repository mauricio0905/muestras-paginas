/* carrito.js: carrito con cantidad y tono, "guardar para después" y existencias que se vuelven a consultar.
   Se guarda en localStorage (solo en este aparato) y sigue ahí al volver. Nada se envía hasta que la persona manda el WhatsApp.
   Las piezas las da window.Existencias (base/existencias.js). Lo agotado se queda marcado y no cuenta en el total. */
(function () {
  'use strict';
  var d = document, hoja = d.querySelector('[data-carrito]'), D; if (!hoja || !hoja.showModal) return;
  /* el panel vive directo en <body>: si quedara dentro de una sección que se oculta (p. ej. con la ficha abierta) se abriría invisible y bloquearía toda la página */
  if (hoja.parentElement !== d.body) d.body.appendChild(hoja);
  try { D = JSON.parse(d.getElementById('datos').textContent); } catch (e) { return; }
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var pesos = function (n) { return '$' + n.toLocaleString('en-US'); }, CLAVE = 'carrito-' + hoja.dataset.carrito, EX = window.Existencias, envio = +hoja.dataset.envio;
  var Pd = null, P = {}, C = [], G = [], hay = {}, reloj = 0, TOPE = 20;   /* C: carrito; G: guardados. Cada uno es { id, t: tono, n } */
  $$('[data-plato]').forEach(function (q) {
    var li = q.closest('[data-prod]'), s = $('[data-tono]', li);
    P[q.dataset.plato] = { id: q.dataset.plato, nombre: q.dataset.nombre, precio: +q.dataset.precio, q: q, li: li, sel: s, tonos: s ? $$('option', s).map(function (o) { return o.value; }) : [], foto: $('.es-foto img', li).getAttribute('src') };
  });

  /* ---------- guardar y leer ---------- */
  function limpia(l) {
    var ya = {};
    return (Array.isArray(l) ? l : []).filter(function (x) {
      var p = x && P[x.id]; if (!p) return false;   /* producto que ya no está en la página */
      x.t = p.tonos.length ? (p.tonos.indexOf(x.t) > -1 ? x.t : p.tonos[0]) : ''; x.n = Math.min(TOPE, Math.max(1, x.n | 0));
      var k = x.id + '|' + x.t; if (ya[k]) return false; return ya[k] = true;
    });
  }
  function lee() { try { var j = JSON.parse(localStorage.getItem(CLAVE)) || {}; C = limpia(j.c); G = limpia(j.g); } catch (e) { C = []; G = []; } }
  function guarda() { try { localStorage.setItem(CLAVE, JSON.stringify({ c: C, g: G })); } catch (e) { /* navegación privada: funciona igual, solo no se guarda */ } }

  var busca = function (l, id, t) { return l.filter(function (x) { return x.id === id && x.t === t; })[0]; };
  var tonoDe = function (id) { return P[id].sel ? P[id].sel.value : ''; };
  function otros(x) { return C.reduce(function (s, y) { return s + (y !== x && y.id === x.id ? y.n : 0); }, 0); }   /* mismas piezas repartidas en varios tonos */
  function estado(id) { var h = hay[id]; return !h ? 'duda' : h.piezas <= 0 ? 'no' : h.piezas <= EX.pocas ? 'pocas' : 'si'; }
  function tope(x) { return hay[x.id] ? Math.min(TOPE, Math.max(0, hay[x.id].piezas - otros(x))) : TOPE; }

  function cambia(id, t, k) {
    var x = busca(C, id, t);
    if (!x) { if (k < 0) return; x = { id: id, t: t, n: 0 }; C.push(x); }
    var max = tope(x), n = Math.min(x.n + k, k > 0 ? Math.max(max, x.n) : TOPE);
    if (k > 0 && n === x.n) di('Solo hay ' + hay[id].piezas + (hay[id].piezas === 1 ? ' pieza de ' : ' piezas de ') + P[id].nombre + '.');
    x.n = n; if (x.n < 1) C.splice(C.indexOf(x), 1);
    if (k > 0 && n) late();
    todo();
  }
  function mueve(de, a, id, t) {
    var x = busca(de, id, t); if (!x) return; de.splice(de.indexOf(x), 1);
    var y = busca(a, id, t); if (y) y.n = Math.min(TOPE, y.n + x.n); else a.push(x);
    todo();
  }
  function todo() { guarda(); pinta(); }

  /* ---------- pintar ---------- */
  var aviso = $('[data-car-aviso]', hoja), voz = $('[data-car-voz]'), tAviso = 0;
  function di(t) { if (!hoja.open) { voz.textContent = t; return; } aviso.textContent = t; clearTimeout(tAviso); tAviso = setTimeout(function () { aviso.textContent = ''; }, 9000); }
  function late() { $$('.carro-n').forEach(function (n) { n.classList.remove('late'); void n.offsetWidth; n.classList.add('late'); }); }
  function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function boton(c, x, nombre, clave, f) { var b = el('button', c, x); b.type = 'button'; if (nombre) b.setAttribute('aria-label', nombre); b.dataset.k = clave; b.addEventListener('click', f); return b; }
  function pideAviso(p) { return 'https://wa.me/' + D.wa + '?text=' + encodeURIComponent('Hola, ' + D.nombre + '. ¿Me avisan cuando llegue ' + p.nombre + '?'); }
  function insignia(id) {
    var e = estado(id), h = hay[id], s = el('p', 'car-hay ' + e, e === 'no' ? 'Agotado' + (h.llega ? ', llega ' + h.llega : '') : e === 'pocas' ? 'Pocas piezas: ' + (h.piezas === 1 ? 'queda 1' : 'quedan ' + h.piezas) : e === 'si' ? 'Disponible' : 'Existencia por confirmar');
    return s;
  }
  function renglon(x, enCarro) {
    var p = P[x.id], e = estado(x.id), k = x.id + '|' + x.t + (enCarro ? '|c' : '|g'), nom = p.nombre + (x.t ? ', tono ' + x.t : ''), li = el('li', 'car-x' + (e === 'no' ? ' sin' : ''));
    var im = el('img'); im.src = p.foto; im.alt = ''; im.width = im.height = 72; im.loading = 'lazy';
    var c = el('div', 'car-c'), cab = el('div', 'car-cab'); cab.append(el('b', '', p.nombre), el('span', 'car-p', e === 'no' && enCarro ? 'No cuenta' : pesos(p.precio * (enCarro ? x.n : 1)))); c.append(cab);
    if (p.tonos.length) {
      var lb = el('label', 'tono'), s = el('select'); lb.append(el('span', '', 'Tono'), s); s.dataset.k = k + '|t';
      p.tonos.forEach(function (t) { var o = el('option', '', t); o.value = t; o.selected = t === x.t; s.append(o); });
      s.addEventListener('change', function () { var l = enCarro ? C : G, y = busca(l, x.id, s.value); if (y) { y.n = Math.min(TOPE, y.n + x.n); l.splice(l.indexOf(x), 1); } else x.t = s.value; todo(); });
      c.append(lb);
    }
    c.append(insignia(x.id));
    var a = el('div', 'car-a');
    if (enCarro && e !== 'no') {
      var q = el('div', 'cant con'), mas = boton('mas', '+', 'Agregar uno de ' + nom, k + '|+', function () { cambia(x.id, x.t, 1); });
      if (x.n >= tope(x)) mas.setAttribute('aria-disabled', 'true');
      q.append(boton('menos', '−', 'Quitar uno de ' + nom, k + '|-', function () { cambia(x.id, x.t, -1); }), el('span', 'cant-n', x.n), mas); a.append(q);
    }
    if (e === 'no') a.append(el('span', 'es-agotado', 'Agotado'));
    if (enCarro) a.append(boton('car-l', 'Guardar para después', 'Guardar para después: ' + nom, k + '|g', function () { mueve(C, G, x.id, x.t); }));
    else if (e !== 'no') a.append(boton('car-l fuerte', 'Mover al carrito', 'Mover al carrito: ' + nom, k + '|m', function () { mueve(G, C, x.id, x.t); ajusta(); todo(); late(); }));
    a.append(boton('car-l', 'Quitar', 'Quitar ' + nom, k + '|x', function () { var l = enCarro ? C : G; l.splice(l.indexOf(x), 1); todo(); }));
    c.append(a); li.append(im, c); return li;
  }
  function pinta() {
    var foco = hoja.contains(d.activeElement) && d.activeElement.dataset.k, l1 = $('[data-car-lista]', hoja), l2 = $('[data-car-guardados]', hoja);
    l1.replaceChildren.apply(l1, C.map(function (x) { return renglon(x, true); }));
    l2.replaceChildren.apply(l2, G.map(function (x) { return renglon(x, false); }));
    $('[data-car-vacio]', hoja).hidden = C.length > 0; $('[data-car-g]', hoja).hidden = !G.length; $('[data-car-gn]', hoja).textContent = G.length; $('.car-modo', hoja).hidden = !C.length;
    if (foco) ($$('[data-k]', hoja).filter(function (b) { return b.dataset.k === foco; })[0] || $('[data-car-cierra]', hoja)).focus();

    var sirve = C.filter(function (x) { return estado(x.id) !== 'no'; }), piezas = sirve.reduce(function (s, x) { return s + x.n; }, 0), sub = sirve.reduce(function (s, x) { return s + x.n * P[x.id].precio; }, 0);
    var casa = $('input[name=modo]:checked', hoja).value === 'domicilio', total = sub + (casa && sub ? envio : 0), b = $('[data-car-wa]', hoja);
    $('[data-car-total]', hoja).textContent = pesos(total); $('[data-car-envio]', hoja).textContent = casa && sub ? 'Incluye ' + pesos(envio) + ' de envío' : '';
    /* con ticket.js cada pedido lleva folio; "Pd" es lo que se dibuja en la imagen */
    var folio = sub && window.Ticket ? Ticket.folio(sirve.map(function (x) { return x.id + '|' + x.t + '|' + x.n; }).join() + (casa ? '|casa' : '')) : '', marcado = $('input[name=modo]:checked', hoja);
    Pd = folio ? { folio: folio, negocio: D.nombre, total: total, entrega: marcado.nextElementSibling.textContent, aviso: (hoja.dataset.aviso || '').replace(/^\((.*)\)$/, '$1').replace(/^./, function (l) { return l.toUpperCase(); }), items: sirve.map(function (x) { var p = P[x.id]; return { id: x.id, t: x.t, n: x.n, nombre: p.nombre, precio: p.precio, foto: p.foto }; }) } : null;
    if (!sub) { b.removeAttribute('href'); b.setAttribute('aria-disabled', 'true'); b.setAttribute('role', 'link'); }
    else {
      b.removeAttribute('aria-disabled'); b.removeAttribute('role');
      b.href = 'https://wa.me/' + D.wa + '?text=' + encodeURIComponent(hoja.dataset.saludo + '\n' + (folio ? 'Folio: ' + folio + '\n' : '') + sirve.map(function (x) { return '- ' + x.n + ' x ' + P[x.id].nombre + (x.t ? ', tono ' + x.t : '') + ' (' + pesos(x.n * P[x.id].precio) + ')'; }).join('\n') + (casa ? '\nEnvío: ' + pesos(envio) : '') + '\nTotal: ' + pesos(total) + (hoja.dataset.aviso ? ' ' + hoja.dataset.aviso : '') + '\n' + (casa ? 'Es con envío. Mi dirección es: ' : 'Paso por él. Mi nombre es: '));
    }
    $$('.carro-n').forEach(function (n) { n.textContent = piezas; n.hidden = !piezas; });
    $$('[data-abre-carrito]').forEach(function (x) { x.setAttribute('aria-label', 'Abrir carrito, ' + piezas + (piezas === 1 ? ' producto' : ' productos')); });
    var m = $('[data-movil-carrito]'); if (m) m.lastChild.textContent = sub ? pesos(sub) : 'Carrito';

    Object.keys(P).forEach(function (id) {   /* tarjetas del catálogo */
      var p = P[id], t = tonoDe(id), x = busca(C, id, t), n = x ? x.n : 0, e = estado(id), me = $('.menos', p.q), cu = $('.cant-n', p.q), av = $('[data-avisa]', p.li), g = $('[data-guarda]', p.li), h = $('[data-hay]', p.li), g1 = !!busca(G, id, t);
      if (!n && d.activeElement === me) $('.mas', p.q).focus();
      p.q.classList.toggle('con', n > 0); cu.textContent = n; cu.hidden = me.hidden = !n; p.q.hidden = e === 'no'; av.hidden = e !== 'no';
      p.li.classList.toggle('sin', e === 'no'); h.textContent = e === 'no' ? 'Agotado por ahora' : e === 'pocas' ? 'Pocas piezas' : ''; h.className = 'es-hay ' + e;
      g.hidden = false; g.setAttribute('aria-pressed', g1);
    });
    var mn = $('.mov-n'); if (mn) { mn.textContent = G.length; mn.hidden = !G.length; }
    d.dispatchEvent(new Event('carrito:pinta'));
  }

  /* lo que usa el detalle de producto (ficha.js) */
  window.Carrito = {
    pedido: function () { return Pd; }, negocio: D.nombre, tono: tonoDe, estado: estado, revisa: revisa,
    cuantos: function (id) { var x = busca(C, id, tonoDe(id)); return x ? x.n : 0; }, guardado: function (id) { return !!busca(G, id, tonoDe(id)); },
    dice: function (id) { return insignia(id).textContent; }, pideAviso: function (id) { return pideAviso(P[id]); }, wa: function (t) { return 'https://wa.me/' + D.wa + '?text=' + encodeURIComponent(t); }
  };

  /* ---------- existencias ---------- */
  function ajusta() {   /* si quedan menos piezas de las que pidió, baja la cantidad y lo dice */
    var dichos = [];
    C.forEach(function (x) { var m = tope(x); if (estado(x.id) !== 'no' && x.n > m && m > 0) { x.n = m; dichos.push('De ' + P[x.id].nombre + ' solo queda' + (m === 1 ? ' 1' : 'n ' + m) + '. Ajustamos tu carrito.'); } });
    if (dichos.length) { guarda(); di(dichos.join(' ')); }
  }
  var pide = 0;
  function revisa() {
    if (!EX) return; var mio = ++pide, luz = $('[data-car-luz]', hoja);
    EX.consulta(Object.keys(P)).then(function (h) {
      if (mio !== pide) return; var antes = hay; hay = h;
      var seFue = C.filter(function (x) { return antes[x.id] && antes[x.id].piezas > 0 && estado(x.id) === 'no'; }), volvio = C.filter(function (x) { return antes[x.id] && antes[x.id].piezas <= 0 && estado(x.id) !== 'no'; });
      ajusta(); pinta();
      if (seFue.length) di('Se agotó ' + seFue.map(function (x) { return P[x.id].nombre; }).join(' y ') + '. Ya no cuenta en tu total.');
      else if (volvio.length) di('Ya hay otra vez ' + volvio.map(function (x) { return P[x.id].nombre; }).join(' y ') + '.');
      luz.textContent = 'Existencias revisadas a las ' + new Date().toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
    }).catch(function () { if (mio === pide) luz.textContent = 'No pudimos revisar existencias. Te las confirmamos por WhatsApp.'; });
  }
  function ritmo() { clearInterval(reloj); reloj = 0; if (hoja.open && !d.hidden && EX) { revisa(); reloj = setInterval(revisa, EX.cada); } }

  /* ---------- abrir, cerrar y tocar ---------- */
  /* carrito vacío con una ficha abierta: ofrece agregar ese producto ahí mismo */
  function ofreceFicha() {
    var b = $('[data-car-agrega]', hoja); if (!b) return;
    var mas = d.documentElement.classList.contains('con-ficha') && d.querySelector('[data-ficha] [data-fi-cant] .mas'), nom = d.querySelector('[data-fi-nombre]');
    b.hidden = !(C.length === 0 && mas && !mas.closest('[hidden]'));
    if (!b.hidden) b.textContent = 'Agregar ' + (nom ? nom.textContent.trim() : 'este producto');
  }
  function abre(e) { if (e) e.preventDefault(); if (hoja.open) return; hoja.classList.remove('sale'); ofreceFicha(); hoja.showModal(); d.documentElement.classList.add('con-carrito'); d.dispatchEvent(new Event('carrito:abre')); ritmo(); }
  function cierra() {
    if (!hoja.open || hoja.classList.contains('sale')) return; hoja.classList.add('sale');
    var fin = function () { if (hoja.classList.contains('sale')) { hoja.classList.remove('sale'); hoja.close(); } };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) fin(); else setTimeout(fin, 230);
  }
  hoja.addEventListener('cancel', function (e) { e.preventDefault(); cierra(); });
  hoja.addEventListener('close', function () { hoja.classList.remove('sale'); d.documentElement.classList.remove('con-carrito'); ritmo(); });
  hoja.addEventListener('click', function (e) { if (e.target === hoja) cierra(); });   /* tocar fuera */
  var agr = $('[data-car-agrega]', hoja); if (agr) agr.addEventListener('click', function () { var m = d.querySelector('[data-ficha] [data-fi-cant] .mas'); if (m) m.click(); agr.hidden = true; });
  $('[data-car-cierra]', hoja).addEventListener('click', cierra); $('[data-car-sigue]', hoja).addEventListener('click', cierra);
  $$('input[name=modo]', hoja).forEach(function (r) { r.addEventListener('change', pinta); });
  d.addEventListener('click', function (e) {
    if (e.target.closest('[data-abre-carrito],[data-movil-carrito]')) return abre(e);
    if (e.target.closest('[data-abre-guardados]')) {   /* abre el panel ya en lo guardado */
      abre(e); var s = $('[data-car-g]', hoja), cu = $('.car-cuerpo', hoja);
      if (G.length) cu.scrollTop += s.getBoundingClientRect().top - cu.getBoundingClientRect().top; else di('Aún no guardas nada. Toca el marcador de un producto y lo encuentras aquí.');
      return;
    }
    var b = e.target.closest('[data-prod] .cant button,[data-ficha] .cant button'), g = e.target.closest('[data-guarda]');
    if (b) { var id = b.parentElement.dataset.plato; cambia(id, tonoDe(id), b.classList.contains('mas') ? 1 : -1); }
    if (g) { var i = g.dataset.guarda, t = tonoDe(i), x = busca(G, i, t); if (x) G.splice(G.indexOf(x), 1); else { G.push({ id: i, t: t, n: 1 }); late(); } di(x ? 'Quitado de guardados' : 'Guardado para después'); todo(); }
  });
  d.addEventListener('change', function (e) { if (e.target.matches('[data-prod] [data-tono]')) pinta(); });
  d.addEventListener('visibilitychange', ritmo);
  addEventListener('storage', function (e) { if (e.key === CLAVE) { lee(); pinta(); } });   /* otra pestaña */
  $$('[data-abre-carrito]').forEach(function (b) { b.hidden = false; });
  lee(); pinta(); revisa();
})();
