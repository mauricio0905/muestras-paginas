/* tienda.js: cambia el tono de cada producto y el probador sobre piel. El pedido lo suma pedido.js. */
(function () {
  'use strict';
  var d = document, $$ = function (s, r) { return Array.prototype.slice.call(r.querySelectorAll(s)); };
  function marca(grupo, b) { $$('button', grupo).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }
  $$('[data-prod]', d).forEach(function (p) {
    var g = p.querySelector('.td-tonos'), foto = p.querySelector('.td-foto'), c = $$('.cant', p); if (!g) return;
    $$('button', g).forEach(function (b, i) {
      b.addEventListener('click', function () {
        marca(g, b);
        $$('.tono', foto).forEach(function (e) { e.setAttribute('fill', b.dataset.color); });
        $$('.tono-l', foto).forEach(function (e) { e.setAttribute('stroke', b.dataset.color); });
        p.querySelector('.td-tono b').textContent = b.dataset.tono;
        c.forEach(function (x, j) { x.hidden = j !== i; });
        foto.classList.remove('pinta'); void foto.offsetWidth; foto.classList.add('pinta');
      });
    });
  });
  $$('.s-probador', d).forEach(function (s) {
    var rect = s.querySelector('.pb-fondo rect'), mas = s.querySelector('[data-pb-agrega]'), lista = s.querySelector('.pb-piel ul');
    $$('[data-piel]', s).forEach(function (b) { b.addEventListener('click', function () { marca(b.parentElement, b); rect.setAttribute('fill', b.dataset.piel); }); });
    $$('[data-prueba-tono]', s).forEach(function (b) {
      b.addEventListener('click', function () { marca(lista, b); s.querySelector('[data-pb-nombre]').textContent = b.dataset.nombre; mas.dataset.agrega = b.dataset.pruebaTono; });
    });
  });
})();
