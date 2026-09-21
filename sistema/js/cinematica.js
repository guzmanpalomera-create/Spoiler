/* ============================================================
   SPOILER POLÍTICO — Motor cinemático
   Sin dependencias. ~5 KB. Corre en cualquier página que
   cargue tokens.css + escenas.css + cinematica.css.

   Contrato con el HTML:
     [data-sp-titulo]            parte el texto en palabras enmascaradas
     [data-sp-revela="subir"]    revela al entrar en cuadro
     [data-sp-escalona="80"]     escalona a sus hijos, 80 ms entre cada uno
     [data-sp-paralaje="0.15"]   desplaza con el scroll
     [data-sp-arranque]          secuencia de entrada al cargar (la portada)
     .sp-folio-barra > i         se llena con el avance de lectura

   Regla que no se rompe: si este archivo no corre, la historia
   se lee completa igual. Nada se oculta desde el CSS solo.
   ============================================================ */
(function () {
  'use strict';

  var raiz = document.documentElement;
  var menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  var soportado =
    'IntersectionObserver' in window &&
    typeof CSS !== 'undefined' &&
    CSS.supports &&
    CSS.supports('clip-path', 'inset(0 0 100% 0)');

  if (!soportado || menosMovimiento.matches) {
    arrancarQuieto();
    return;
  }

  raiz.classList.add('sp-cine');

  // Red de seguridad: si en 6 s algo sigue invisible, se muestra todo.
  var rescate = setTimeout(function () {
    raiz.classList.add('sp-rescate');
  }, 4000);

  // Si el lector cambia la preferencia a mitad de lectura, obedece.
  agregarCambio(menosMovimiento, function (e) {
    if (e.matches) raiz.classList.add('sp-rescate');
  });

  var yaInicio = false;
  document.addEventListener('DOMContentLoaded', iniciar);
  if (document.readyState !== 'loading') iniciar();
  function iniciar() {
    if (yaInicio) return;
    yaInicio = true;

    generarGrano();
    partirTitulos();
    observarRevelados();
    montarParalaje();
    montarFolio();
    montarMarquesinas();
    secuenciaDeArranque();

    clearTimeout(rescate);
    // Segunda red, más corta, ya con todo montado.
    setTimeout(function () {
      var pendiente = document.querySelector('.sp-portada [data-sp-revela]:not(.sp-en-cuadro)');
      if (pendiente) raiz.classList.add('sp-rescate');
    }, 2200);
  }

  /* --- Sin cinemática: la historia entera, quieta --- */
  function arrancarQuieto() {
    document.addEventListener('DOMContentLoaded', function () {
      generarGrano();
      montarFolio();
      var abiertos = document.querySelectorAll('[data-sp-revela]');
      for (var i = 0; i < abiertos.length; i++) abiertos[i].classList.add('sp-en-cuadro');
    });
  }

  /* --- Grano de archivo, generado aquí para no cargar un asset --- */
  function generarGrano() {
    if (!document.querySelector('.sp-grano')) return;
    try {
      var lado = 180;
      var c = document.createElement('canvas');
      c.width = c.height = lado;
      var ctx = c.getContext('2d');
      var img = ctx.createImageData(lado, lado);
      for (var i = 0; i < img.data.length; i += 4) {
        var v = (Math.random() * 255) | 0;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      raiz.style.setProperty('--sp-grano-src', 'url(' + c.toDataURL('image/png') + ')');
    } catch (e) {
      var g = document.querySelector('.sp-grano');
      if (g) g.remove();
    }
  }

  /* --- Títulos: cada palabra en su propia máscara --- */
  function partirTitulos() {
    var titulos = document.querySelectorAll('[data-sp-titulo]');
    for (var t = 0; t < titulos.length; t++) {
      var el = titulos[t];
      if (el.dataset.spPartido) continue;
      var paso = parseInt(el.getAttribute('data-sp-titulo'), 10);
      if (isNaN(paso)) paso = 90;
      var base = parseInt(el.getAttribute('data-sp-demora'), 10) || 0;
      var n = 0;
      envolver(el);
      el.dataset.spPartido = '1';

      function envolver(nodo) {
        var hijos = Array.prototype.slice.call(nodo.childNodes);
        for (var h = 0; h < hijos.length; h++) {
          var hijo = hijos[h];
          if (hijo.nodeType === 3) {
            var partes = hijo.nodeValue.split(/(\s+)/);
            var frag = document.createDocumentFragment();
            for (var p = 0; p < partes.length; p++) {
              if (!partes[p]) continue;
              if (/^\s+$/.test(partes[p])) {
                frag.appendChild(document.createTextNode(partes[p]));
                continue;
              }
              var span = document.createElement('span');
              span.className = 'sp-pal';
              var i2 = document.createElement('i');
              i2.textContent = partes[p];
              i2.style.setProperty('--sp-demora', base + n * paso + 'ms');
              n++;
              span.appendChild(i2);
              frag.appendChild(span);
            }
            nodo.replaceChild(frag, hijo);
          } else if (hijo.nodeType === 1) {
            envolver(hijo);
          }
        }
      }
    }
  }

  /* --- Revelados ---
     Se hace por barrido con rAF y no con IntersectionObserver a proposito:
     cuando la pagina scrollea dentro de un contenedor propio (el navegador
     del archivo, .sp-nav-raiz) el observer no dispara y el contenido se
     queda invisible. El barrido mide rects y no depende del root. */
  function observarRevelados() {
    var escalonados = document.querySelectorAll('[data-sp-escalona]');
    for (var e = 0; e < escalonados.length; e++) {
      var paso = parseInt(escalonados[e].getAttribute('data-sp-escalona'), 10) || 80;
      var hijos = escalonados[e].children;
      for (var h = 0; h < hijos.length; h++) {
        if (!hijos[h].hasAttribute('data-sp-revela')) hijos[h].setAttribute('data-sp-revela', 'subir');
        hijos[h].style.setProperty('--sp-demora', h * paso + 'ms');
      }
    }

    var pendientes = [].slice.call(document.querySelectorAll(
      '[data-sp-revela], [data-sp-titulo], .sp-escena--hundida, .sp-corte__palabra, .sp-placa'
    ));
    if (!pendientes.length) return;

    var pedido = false;
    function barrer() {
      pedido = false;
      var alto = window.innerHeight || document.documentElement.clientHeight;
      var margen = alto * 0.12;               // pide que entre un poco, no que asome
      for (var i = pendientes.length - 1; i >= 0; i--) {
        var el = pendientes[i];
        var r = el.getBoundingClientRect();
        if (r.height === 0 && r.width === 0) continue;   // aun sin layout
        if (r.top < alto - margen && r.bottom > 0) {
          el.classList.add('sp-en-cuadro');
          pendientes.splice(i, 1);
        }
      }
    }
    function pedir() { if (!pedido) { pedido = true; requestAnimationFrame(barrer); } }

    window.addEventListener('scroll', pedir, { passive: true, capture: true });
    window.addEventListener('resize', pedir, { passive: true });
    var raizNav = document.querySelector('.sp-nav-raiz');
    if (raizNav) raizNav.addEventListener('scroll', pedir, { passive: true });

    barrer();
    // Un par de barridos tempranos cubren fuentes que llegan tarde y reflows.
    setTimeout(barrer, 120);
    setTimeout(barrer, 600);
  }

  /* --- Paralaje: un solo rAF para toda la página --- */
  function montarParalaje() {
    var capas = document.querySelectorAll('[data-sp-paralaje]');
    if (!capas.length) return;
    var pendiente = false;

    function pintar() {
      pendiente = false;
      var centro = window.innerHeight / 2;
      for (var i = 0; i < capas.length; i++) {
        var capa = capas[i];
        var r = capa.getBoundingClientRect();
        if (r.bottom < -200 || r.top > window.innerHeight + 200) continue;
        var f = parseFloat(capa.getAttribute('data-sp-paralaje')) || 0.12;
        var d = (r.top + r.height / 2 - centro) * f;
        capa.style.transform = 'translate3d(0,' + d.toFixed(2) + 'px,0)';
      }
    }
    function pedir() {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(pintar);
    }
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir, { passive: true });
    pintar();
  }

  /* --- Barra de folio --- */
  function montarFolio() {
    var barra = document.querySelector('.sp-folio-barra > i');
    if (!barra) return;
    var pendiente = false;
    function pintar() {
      pendiente = false;
      var alto = document.documentElement.scrollHeight - window.innerHeight;
      var p = alto > 0 ? Math.min(1, Math.max(0, window.scrollY / alto)) : 0;
      barra.style.width = (p * 100).toFixed(2) + '%';
    }
    function pedir() {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(pintar);
    }
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir, { passive: true });
    pintar();
  }

  /* --- Marquesina: se duplica la pista para que el ciclo no tenga costura --- */
  function montarMarquesinas() {
    var pistas = document.querySelectorAll('.sp-marquesina__pista');
    for (var i = 0; i < pistas.length; i++) {
      var pista = pistas[i];
      if (pista.dataset.spViva) continue;
      var copia = pista.cloneNode(true);
      copia.setAttribute('aria-hidden', 'true');
      while (copia.firstChild) pista.appendChild(copia.firstChild);
      var seg = parseInt(pista.parentNode.getAttribute('data-sp-segundos'), 10) || 40;
      pista.style.setProperty('--sp-marquesina-seg', seg + 's');
      pista.classList.add('sp-marquesina__pista--viva');
      pista.dataset.spViva = '1';
    }
  }

  /* --- Secuencia de entrada de la portada --- */
  function secuenciaDeArranque() {
    var portadas = document.querySelectorAll('[data-sp-arranque]');
    if (!portadas.length) return;

    var listo = document.fonts && document.fonts.ready
      ? Promise.race([document.fonts.ready, esperar(400)])
      : esperar(60);

    listo.then(function () {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          for (var i = 0; i < portadas.length; i++) portadas[i].classList.add('sp-arranque');
        });
      });
    });
  }

  function esperar(ms) {
    return new Promise(function (r) { setTimeout(r, ms); });
  }

  function agregarCambio(mq, fn) {
    if (mq.addEventListener) mq.addEventListener('change', fn);
    else if (mq.addListener) mq.addListener(fn);
  }
})();
