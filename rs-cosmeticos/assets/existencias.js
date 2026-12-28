/* existencias.js: ADAPTADOR de existencias. Es el único archivo que sabe de dónde salen las piezas.

   HOY ES SIMULADO: lee assets/existencias.json (sale de negocios/<slug>.existencias.json) y aplica sus "cambios"
   contando los segundos desde que se abre el carrito, para enseñar cómo se vería un producto que se agota en vivo.

   FASE 2 (base de datos en la nube): cambia solo el cuerpo de consulta() por la llamada real, por ejemplo
       return fetch('https://api.tu-dominio.mx/existencias?ids=' + ids.join(',')).then(function (r) { return r.json(); });
   y agrega ese dominio a connect-src en la CSP (motor.py, csp()). Debe regresar { "<id>": { piezas: 4, llega: "" } }.
   "llega" es opcional ("viernes 15 de enero"). Lo que no venga en la respuesta se toma como "por confirmar".
   La llave de la base de datos NUNCA va aquí: este archivo lo puede leer cualquiera. El servidor revisa otra vez al confirmar. */
(function () {
  'use strict';
  var inicio = 0, archivo = new URL('existencias.json', document.currentScript.src).href;   /* sirve también desde /tratamiento/ */
  document.addEventListener('carrito:abre', function () { inicio = inicio || performance.now(); });
  window.Existencias = {
    cada: 15000,   /* cada cuánto se vuelve a consultar con el carrito abierto, en milisegundos */
    pocas: 3,      /* de aquí para abajo dice "Pocas piezas" */
    consulta: function (ids) {
      return fetch(archivo, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (J) {
        var seg = inicio ? (performance.now() - inicio) / 1000 : -1, hay = {};
        (J.cambios || []).forEach(function (c) { if (seg >= c.a_los) J.piezas[c.id] = c.piezas; });
        ids.forEach(function (id) { if (id in J.piezas) hay[id] = { piezas: J.piezas[id], llega: (J.llega || {})[id] || '' }; });
        return hay;
      });
    }
  };
})();
