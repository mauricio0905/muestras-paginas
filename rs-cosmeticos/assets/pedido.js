/* pedido.js: arma el pedido de la carta y lo manda por WhatsApp. No guarda ni envía nada: el visitante decide si manda el mensaje. */
(function () {
  'use strict';
  var d = document, nota = d.querySelector('[data-pedido]'), D;
  try { D = JSON.parse(d.getElementById('datos').textContent); } catch (e) { return; }
  if (!nota) return;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var pesos = function (n) { return '$' + n.toLocaleString('en-US'); };
  var envio = +nota.dataset.envio, minimo = +nota.dataset.minimo, sel = new Map(), filas = {};
  var lista = $('.np-lista', nota), btn = $('[data-pedido-wa]', nota), m1 = $('.movil a'), orig = m1 && [m1.href, m1.lastChild.textContent];
  $$('[data-plato]').forEach(function (c) { filas[c.dataset.plato] = c; });

  function suma(id, k) {
    var c = filas[id]; if (!c) return;
    var n = Math.min(30, Math.max(0, (sel.get(id) || 0) + k)), era = sel.has(id);
    if (n) sel.set(id, n); else sel.delete(id);
    c.classList.toggle('con', n > 0);
    var q = $('.cant-n', c), me = $('.menos', c);
    if (!n && d.activeElement === me) $('.mas', c).focus();
    q.textContent = n; q.hidden = me.hidden = !n;
    pinta(era ? null : id);
  }
  function pinta(nuevo) {
    var sub = 0, texto = [];
    lista.textContent = '';
    sel.forEach(function (n, id) {
      var x = filas[id].dataset, t = n * +x.precio, li = d.createElement('li'), a = d.createElement('span'), b = d.createElement('b');
      sub += t; a.textContent = n + ' × ' + x.nombre; b.textContent = pesos(t); li.append(a, b);
      if (id === nuevo) li.className = 'nuevo';
      lista.append(li); texto.push('- ' + n + ' x ' + x.nombre + ' (' + pesos(t) + ')');
    });
    var casa = $('input[name=modo]:checked', nota).value === 'domicilio', total = sub + (casa && sub ? envio : 0), falta = casa && sub ? minimo - sub : 0;
    $('.np-vacio', nota).hidden = sub > 0;
    $('[data-envio-t]', nota).textContent = casa && sub ? 'Incluye ' + pesos(envio) + ' de envío' : '';
    $('[data-total]', nota).textContent = pesos(total);
    $('[data-falta]', nota).textContent = falta > 0 ? 'Te faltan ' + pesos(falta) + ' para el mínimo a domicilio, o pasa por él.' : '';
    if (falta > 0) { btn.removeAttribute('href'); btn.setAttribute('aria-disabled', 'true'); btn.setAttribute('role', 'link'); }
    else {
      btn.removeAttribute('aria-disabled'); btn.removeAttribute('role');
      btn.href = 'https://wa.me/' + D.wa + '?text=' + encodeURIComponent(sub ? nota.dataset.saludo + '\n' + texto.join('\n') + (casa ? '\nEnvío: ' + pesos(envio) : '') + '\nTotal: ' + pesos(total) + (nota.dataset.aviso ? ' ' + nota.dataset.aviso : '') + '\n' + (casa ? 'A domicilio. Mi dirección es: ' : 'Paso por él. Mi nombre es: ') : D.mensaje);
    }
    if (m1) {   /* en celular la nota queda al final de la carta: la barra fija enseña el total y lleva a ella */
      if (sub) { m1.href = '#pedido'; m1.removeAttribute('target'); m1.lastChild.textContent = 'Pedido ' + pesos(total); }
      else { m1.href = orig[0]; m1.target = '_blank'; m1.lastChild.textContent = orig[1]; }
    }
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest('.cant button'), a = e.target.closest('[data-agrega]');
    if (b) suma(b.parentElement.dataset.plato, b.classList.contains('mas') ? 1 : -1);
    if (a) {
      a.dataset.agrega.split(' ').forEach(function (id) { suma(id, 1); });
      var t = a.dataset.texto || (a.dataset.texto = a.textContent); a.textContent = 'Listo, está en tu pedido';
      clearTimeout(a._t); a._t = setTimeout(function () { a.textContent = t; }, 1800);
    }
  });
  $$('input[name=modo]', nota).forEach(function (r) { r.addEventListener('change', function () { pinta(); }); });
  $$('[data-agrega]').forEach(function (a) { a.hidden = false; });
})();
