/* cita.js: el formulario de cita arma el mensaje y abre WhatsApp. No guarda ni envía datos a ningún servidor.
   Seguridad: validación en el navegador, campo trampa (honeypot) contra bots, limpieza del texto y encodeURIComponent. */
(function () {
  var f = document.getElementById('form-cita'); if (!f) return;
  var TEL = '522211209558';
  var limpio = function (s, max) { return s.normalize('NFC').replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f<>{}\[\]\\`$]/g, '').replace(/\s+/g, ' ').trim().slice(0, max); };
  var reglas = {
    nombre: function (v) { return limpio(v, 60).length >= 3; },
    tel: function (v) { return v.replace(/\D/g, '').length >= 10 && v.replace(/\D/g, '').length <= 12; },
    servicio: function (v) { return v !== ''; },
    dia: function (v) { return limpio(v, 40).length >= 3; },
    hora: function (v) { return /\d/.test(v) && limpio(v, 20).length >= 1; }
  };
  var ids = { nombre: 'e-nombre', tel: 'e-tel', servicio: 'e-serv', dia: 'e-dia', hora: 'e-hora' };
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (f.web.value) return;                       // campo trampa lleno: es un bot
    var primero = null;
    Object.keys(reglas).forEach(function (k) {
      var ok = reglas[k](f[k].value), err = document.getElementById(ids[k]);
      err.hidden = ok; f[k].setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !primero) primero = f[k];
    });
    if (primero) { primero.focus(); return; }
    var texto = 'Hola, quiero agendar una consulta con la Dra. Lorena Barrón.\n' +
      '• Nombre: ' + limpio(f.nombre.value, 60) + '\n' +
      '• Teléfono: ' + f.tel.value.replace(/\D/g, '').slice(-10) + '\n' +
      '• Servicio: ' + limpio(f.servicio.value, 40) + '\n' +
      '• Día y hora que prefiero: ' + limpio(f.dia.value, 40) + ', ' + limpio(f.hora.value, 20);
    window.open('https://wa.me/' + TEL + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
  }, true);
})();

/* el panel del asistente se mueve al final de la página: dentro de la sección quedaba debajo de las secciones siguientes */
(function () {
  var panel = document.getElementById('bot-panel');
  if (panel) document.body.appendChild(panel);
})();
