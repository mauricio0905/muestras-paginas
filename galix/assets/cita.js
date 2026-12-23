/* cita.js: el formulario arma el mensaje y abre WhatsApp. No guarda ni envía datos a ningún servidor.
   Seguridad: validación en el navegador, campo trampa (honeypot) contra bots, limpieza del texto y encodeURIComponent.
   El formulario lleva data-tel (número con 52) y data-intro (primera línea del mensaje); cada campo, data-etiqueta. */
(function () {
  var f = document.getElementById('form-cita'); if (!f) return;
  var TEL = f.getAttribute('data-tel'), INTRO = f.getAttribute('data-intro') || 'Hola, quiero información.';
  var limpio = function (s, max) {
    return String(s).normalize('NFC').replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f<>{}\[\]\\`$]/g, '')
      .replace(/\s+/g, ' ').trim().slice(0, max);
  };
  var campos = Array.prototype.slice.call(f.querySelectorAll('[data-etiqueta]'));
  function valido(el) {
    var v = el.value || '';
    if (!el.required && !v.trim()) return true;
    if (el.type === 'tel') { var d = v.replace(/\D/g, ''); return d.length >= 10 && d.length <= 12; }
    if (el.tagName === 'SELECT') return v !== '';
    return limpio(v, 80).length >= (el.getAttribute('data-min') ? +el.getAttribute('data-min') : 2);
  }
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (f.querySelector('.hp input') && f.querySelector('.hp input').value) return;   // campo trampa lleno: es un bot
    var primero = null;
    campos.forEach(function (el) {
      var ok = valido(el), err = document.getElementById(el.getAttribute('aria-describedby'));
      if (err) err.hidden = ok;
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !primero) primero = el;
    });
    if (primero) { primero.focus(); return; }
    var lineas = [INTRO];
    campos.forEach(function (el) {
      var v = el.type === 'tel' ? el.value.replace(/\D/g, '').slice(-10) : limpio(el.value, 120);
      if (v) lineas.push('• ' + el.getAttribute('data-etiqueta') + ': ' + v);
    });
    window.open('https://wa.me/' + TEL + '?text=' + encodeURIComponent(lineas.join('\n')), '_blank', 'noopener');
  }, true);
})();

/* el panel del asistente va al final de la página: dentro de una sección quedaría debajo de las secciones siguientes */
(function () {
  var panel = document.getElementById('bot-panel');
  if (panel) document.body.appendChild(panel);
})();
