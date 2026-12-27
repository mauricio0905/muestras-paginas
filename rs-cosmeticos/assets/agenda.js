/* agenda.js: calendario de citas que arma un mensaje de WhatsApp. No guarda ni aparta nada.
   ================================ OJO ================================
   LA DISPONIBILIDAD ES SIMULADA. La función ocupada() inventa horas ocupadas (siempre las mismas para cada fecha) solo para
   enseñar cómo se vería. Para que sea real, reemplaza ocupada() por la respuesta de un servicio (base de datos o Google Calendar)
   que regrese las horas ya apartadas de cada día. Los días y las horas sí salen del horario del negocio. */
(function () {
  'use strict';
  var S = window.__sitio, d = document; if (!S) return;
  var MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var dos = function (n) { return ('0' + n).slice(-2); };

  function ocupada(fecha, hora) {   /* SIMULADA: ver el aviso de arriba */
    var h = 7, t = fecha + hora;
    for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973;
    return h % 10 < 3;
  }

  d.querySelectorAll('[data-agenda]').forEach(function (A) {
    var $ = function (s) { return A.querySelector(s); }, dur = +A.dataset.duracion, hoy = S.ahora().fecha, fin = S.masDias(hoy, +A.dataset.dias);
    var mes = hoy.slice(0, 7), dia = '', hora = '';
    var dias = $('[data-ag-dias]'), horas = $('[data-ag-horas]'), res = $('[data-ag-res]'), nom = $('input'), ant = $('[data-ag-ant]'), sig = $('[data-ag-sig]');
    A.parentElement.querySelector('[data-ag-sinjs]').hidden = true; A.hidden = false;

    function deDia(f) {   /* todas las horas de ese día dentro del horario, con libre u ocupada */
      var n = S.ahora(), o = [];
      S.tramos(f).forEach(function (t) { for (var m = S.min(t[0]); m + dur <= S.min(t[1]); m += dur) { var h = dos(Math.floor(m / 60)) + ':' + dos(m % 60); if (f !== n.fecha || m > n.min + 60) o.push([h, !ocupada(f, h)]); } });
      return o;
    }
    function largo(f) { return DIA[S.diaSem(f)] + ' ' + +f.slice(8) + ' de ' + MES[+f.slice(5, 7) - 1]; }
    function pintaMes(foco) {
      var a = +mes.slice(0, 4), m = +mes.slice(5), n = new Date(Date.UTC(a, m, 0)).getUTCDate(), hueco = (S.diaSem(mes + '-01') + 6) % 7;
      $('[data-ag-mes]').textContent = MES[m - 1] + ' ' + a; dias.textContent = '';
      ant.disabled = mes <= hoy.slice(0, 7); sig.disabled = mes >= fin.slice(0, 7);
      for (var i = 1; i <= n; i++) {
        var f = mes + '-' + dos(i), b = d.createElement('button'), libres = f < hoy || f > fin ? 0 : deDia(f).filter(function (x) { return x[1]; }).length;
        b.type = 'button'; b.textContent = i; b.dataset.f = f; b.disabled = !libres;
        if (i === 1) b.className = 'c' + (hueco + 1);
        if (f === hoy) b.classList.add('hoy');
        b.setAttribute('aria-label', largo(f) + (libres ? ', ' + libres + ' horas libres' : ', sin horas')); b.setAttribute('aria-pressed', String(f === dia));
        dias.append(b); if (f === foco) b.focus();
      }
    }
    function pintaHoras() {
      horas.textContent = '';
      var o = deDia(dia), t = d.createElement('p'); t.textContent = 'Horas libres del ' + largo(dia); horas.append(t);
      var g = d.createElement('div'); g.className = 'ag-rej'; horas.append(g);
      o.forEach(function (x) {
        var b = d.createElement('button'); b.type = 'button'; b.textContent = S.h12(x[0]); b.dataset.h = x[0]; b.disabled = !x[1];
        b.setAttribute('aria-pressed', String(x[0] === hora)); if (!x[1]) b.setAttribute('aria-label', S.h12(x[0]) + ', ocupada');
        g.append(b);
      });
    }
    function di(t, mal) { res.textContent = t; res.classList.toggle('mal', !!mal); }
    dias.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      dia = b.dataset.f; hora = ''; dias.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      pintaHoras(); di('');
    });
    horas.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      hora = b.dataset.h; horas.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      di(largo(dia).replace(/^./, function (c) { return c.toUpperCase(); }) + ', ' + S.h12(hora));
    });
    function mueve(k) { var a = +mes.slice(0, 4), m = +mes.slice(5) - 1 + k, x = new Date(Date.UTC(a, m, 1)); mes = x.toISOString().slice(0, 7); pintaMes(); }
    ant.addEventListener('click', function () { mueve(-1); }); sig.addEventListener('click', function () { mueve(1); });
    dias.addEventListener('keydown', function (e) {   /* flechas entre días disponibles */
      var k = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key]; if (!k || !e.target.dataset.f) return; e.preventDefault();
      var l = Array.prototype.slice.call(dias.children), i = l.indexOf(e.target) + k; while (l[i] && l[i].disabled) i += k > 0 ? 1 : -1; if (l[i]) l[i].focus();
    });
    $('[data-ag-enviar]').addEventListener('click', function () {
      var n = nom.value.normalize('NFC').replace(/[\u0000-\u001f\u007f<>{}\[\]\\`$]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!dia) { di('Elige primero el día.', 1); (dias.querySelector('button:enabled') || sig).focus(); return; }
      if (!hora) { di('Elige una hora.', 1); (horas.querySelector('button:enabled') || dias).focus(); return; }
      if (n.length < 2) { di('Escribe tu nombre para la cita.', 1); nom.focus(); return; }
      var u = 'https://wa.me/' + S.D.wa + '?text=' + encodeURIComponent('Hola, ' + S.D.nombre + '. Quiero agendar ' + A.dataset.que + '.\nDía: ' + largo(dia) + '\nHora: ' + S.h12(hora).replace(/\u00a0/g, ' ') + '\nNombre: ' + n + '\n¿Me confirman si está libre?');
      window.open(u, '_blank', 'noopener');
      di('Se abrió WhatsApp. Envía el mensaje y te confirmamos la hora. ');
      var a = d.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Abrir otra vez'; res.append(a);
    });
    /* si este mes ya casi no tiene días, abre en el siguiente */
    pintaMes(); if (!dias.querySelector('button:enabled') && !sig.disabled) mueve(1);
  });
})();
