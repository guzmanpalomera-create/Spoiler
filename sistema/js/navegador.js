/* ============================================================
   SPOILER POLÍTICO — Navegador del archivo
   Acompaña a cinematica.js. Se encarga de la NAVEGACIÓN:
   qué estación está activa, el índice, el teclado y el folio.

   Contrato con el HTML:
     .sp-nav-raiz                  el contenedor que scrollea
     .sp-estacion[data-folio][data-rotulo]
     .sp-indice                    se construye solo desde las estaciones
     .sp-mando__folio              recibe el folio de la estación activa
     [data-sp-ir="<id de estación>"]  salta a esa estación

   Sin JS: las estaciones siguen siendo secciones que se leen
   una tras otra. Se pierde el índice, no el contenido.
   ============================================================ */
(function () {
  'use strict';

  var yaInicio = false;
  document.addEventListener('DOMContentLoaded', iniciar);
  if (document.readyState !== 'loading') iniciar();

  function iniciar() {
    if (yaInicio) return;
    yaInicio = true;

    var raiz = document.querySelector('.sp-nav-raiz');
    var estaciones = [].slice.call(document.querySelectorAll('.sp-estacion'));
    if (!raiz || !estaciones.length) return;

    var indice = document.querySelector('.sp-indice');
    var folioSalida = document.querySelector('.sp-mando__folio');
    var barra = document.querySelector('.sp-mando__barra > i');
    var activa = 0;

    construirIndice();
    observarEstaciones();
    montarTeclado();
    montarSaltos();
    montarProgreso();

    /* --- El mapa lateral se arma desde el propio documento --- */
    function construirIndice() {
      if (!indice) return;
      var frag = document.createDocumentFragment();
      estaciones.forEach(function (est, i) {
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        var texto = document.createElement('span');
        texto.textContent = est.getAttribute('data-rotulo') || est.getAttribute('data-folio') || ('Estación ' + (i + 1));
        b.appendChild(texto);
        b.addEventListener('click', function () { irA(i); });
        b.setAttribute('aria-label', 'Ir a ' + texto.textContent);
        li.appendChild(b);
        frag.appendChild(li);
      });
      indice.appendChild(frag);
    }

    /* --- Qué estación manda ahora --- */
    function observarEstaciones() {
      if (!('IntersectionObserver' in window)) { marcar(0); return; }
      var obs = new IntersectionObserver(function (entradas) {
        var mejor = null;
        entradas.forEach(function (e) {
          if (!e.isIntersecting) return;
          if (!mejor || e.intersectionRatio > mejor.intersectionRatio) mejor = e;
        });
        if (mejor) marcar(estaciones.indexOf(mejor.target));
      }, { root: raiz === document.documentElement ? null : raiz, threshold: [0.35, 0.6, 0.9] });
      estaciones.forEach(function (e) { obs.observe(e); });
    }

    function marcar(i) {
      if (i < 0 || i === activa) return;
      activa = i;
      var est = estaciones[i];
      if (folioSalida) folioSalida.textContent = est.getAttribute('data-folio') || '';
      if (indice) {
        var items = indice.children;
        for (var k = 0; k < items.length; k++) {
          items[k].setAttribute('aria-current', k === i ? 'true' : 'false');
        }
      }
      // Deja el folio disponible para enlaces profundos sin ensuciar el historial.
      if (est.id && history.replaceState) {
        try { history.replaceState(null, '', '#' + est.id); } catch (e) {}
      }
    }

    function irA(i) {
      i = Math.max(0, Math.min(estaciones.length - 1, i));
      estaciones[i].scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start'
      });
      marcar(i);
    }

    /* --- Teclado: un archivo se recorre con las manos en el teclado --- */
    function montarTeclado() {
      document.addEventListener('keydown', function (e) {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        var t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;

        switch (e.key) {
          case 'ArrowDown': case 'PageDown': case 'j':
            e.preventDefault(); irA(activa + 1); break;
          case 'ArrowUp': case 'PageUp': case 'k':
            e.preventDefault(); irA(activa - 1); break;
          case 'Home':
            e.preventDefault(); irA(0); break;
          case 'End':
            e.preventDefault(); irA(estaciones.length - 1); break;
        }
      });
    }

    /* --- Saltos entre expedientes: así se navegan los vínculos --- */
    function montarSaltos() {
      document.addEventListener('click', function (e) {
        var disparo = e.target.closest ? e.target.closest('[data-sp-ir]') : null;
        if (!disparo) return;
        var destino = document.getElementById(disparo.getAttribute('data-sp-ir'));
        if (!destino) return;
        e.preventDefault();
        irA(estaciones.indexOf(destino));
      });
    }

    function montarProgreso() {
      if (!barra) return;
      var pendiente = false;
      var fuente = raiz === document.documentElement ? window : raiz;
      function pintar() {
        pendiente = false;
        var alto = raiz.scrollHeight - raiz.clientHeight;
        var y = raiz === document.documentElement ? window.scrollY : raiz.scrollTop;
        var p = alto > 0 ? Math.min(1, Math.max(0, y / alto)) : 0;
        barra.style.width = (p * 100).toFixed(2) + '%';
      }
      function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } }
      fuente.addEventListener('scroll', pedir, { passive: true });
      window.addEventListener('resize', pedir, { passive: true });
      pintar();
    }

    // Enlace profundo de entrada: #SP-2026-014 abre esa estación.
    if (location.hash) {
      var destino = document.getElementById(location.hash.slice(1));
      if (destino) irA(estaciones.indexOf(destino));
    }
  }
})();
