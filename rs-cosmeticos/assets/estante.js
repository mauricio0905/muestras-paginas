/* estante.js: filtro del catálogo cuando no hay carrito (con carrito se usa el buscador de la barra, buscar.js, que también pone la regla de búsqueda).
   Filtra en la página, sin enviar nada. Sin JavaScript el buscador no sale y se ve todo. */
(function () {
  'use strict';
  var d = document, caja = d.querySelector('[data-busca-caja]'); if (!caja) return;
  var q = caja.querySelector('input'), nada = d.querySelector('[data-nada]');
  var grupos = Array.prototype.map.call(d.querySelectorAll('[data-grupo]'), function (g) { return [g, Array.prototype.slice.call(g.querySelectorAll('[data-prod]'))]; });
  caja.hidden = false;
  function filtra() {
    var B = window.Buscar, p = B.palabras(q.value), total = 0;
    grupos.forEach(function (x) {
      var n = 0;
      x[1].forEach(function (li) { var va = B.cumple(B.plano(li.dataset.busca), p); li.hidden = !va; if (va) n++; });
      x[0].hidden = !n; total += n;
    });
    nada.textContent = !p.length ? '' : total ? total + (total === 1 ? ' producto' : ' productos') : 'No está en la página. Pregúntanos por WhatsApp: en la tienda hay más.';
  }
  q.addEventListener('input', filtra);
  q.addEventListener('keydown', function (e) { if (e.key === 'Escape' && q.value) { q.value = ''; filtra(); } if (e.key === 'Enter') q.blur(); });
  /* al tocar una categoría se limpia la búsqueda, para que el enlace siempre llegue */
  d.querySelectorAll('.es-herr .carta-ir a').forEach(function (a) { a.addEventListener('click', function () { if (q.value) { q.value = ''; filtra(); } }); });
})();
