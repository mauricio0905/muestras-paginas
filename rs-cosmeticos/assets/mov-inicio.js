/* mov-inicio.js: va en <head> sin defer. Enciende el movimiento solo si el visitante no pidió menos movimiento.
   Sin JavaScript nunca se agrega "mov", así que todo se ve. Si lujo.js no llega en 4 s, se apaga para no dejar nada oculto. */
(function () {
  var h = document.documentElement;
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  h.classList.add('mov');
  setTimeout(function () { if (!window.__lujo) h.classList.remove('mov'); }, 4000);
})();
