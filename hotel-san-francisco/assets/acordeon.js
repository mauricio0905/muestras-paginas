/* acordeon.js: los <details> abren y cierran con altura y fundido. Se puede interrumpir a la mitad sin brincos.
   Sin JavaScript o con movimiento reducido abren al instante, como siempre. */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
  document.querySelectorAll('.faq details,.es-mas').forEach(function (x) {
    var s = x.querySelector('summary'), c = s.nextElementSibling, an = null; if (!c) return;
    s.addEventListener('click', function (e) {
      e.preventDefault();
      var abre = !x.open || x.classList.contains('cierra'), de = x.offsetHeight, o = an ? +getComputedStyle(c).opacity : abre ? 0 : 1;
      if (an) an.forEach(function (a) { a.cancel(); });
      x.classList.toggle('cierra', !abre); x.open = true;
      var b = x.offsetHeight - x.clientHeight, a = abre ? x.offsetHeight : s.offsetHeight + b, t = abre ? 420 : 300, cu = 'cubic-bezier(.22,1,.36,1)';
      x.style.overflow = 'clip';
      an = [x.animate({ height: [de + 'px', a + 'px'] }, { duration: t, easing: cu }),
        c.animate({ opacity: [o, abre ? 1 : 0], transform: abre ? ['translateY(-10px)', 'none'] : ['none', 'translateY(-6px)'] }, { duration: abre ? 380 : 180, delay: abre ? 60 : 0, easing: abre ? cu : 'ease-out', fill: 'both' })];
      var mia = an;
      an[0].onfinish = function () { if (an !== mia) return; if (!abre) x.open = false; x.classList.remove('cierra'); x.style.overflow = ''; mia[1].cancel(); an = null; };
    });
  });
})();
