# Sistema visual — Spoiler Político

Sistema de **navegación de información** para spoilerpolitico.com.

No es una plantilla de artículo. Es la gramática con la que se recorre el
archivo: cada scroll es una estación, cada estación dice una sola cosa, y
los vínculos entre expedientes se navegan como nodos.

Transpone la mecánica de [Ancient Oath](https://motionsites.ai/?prompt=ancient-oath)
— escena a pantalla completa, tipografía enorme, un objeto ancla que
persiste, anotaciones diminutas en las esquinas — a un uso periodístico:
en lugar de una moneda romana, el objeto ancla es el sello del expediente;
en lugar de una narración lineal, un archivo con vínculos.

## Qué hay aquí

```
sistema/
  css/tokens.css        Color, tipografía, ritmo, tiempos. Todo sale de aquí.
  css/escenas.css       Bloques de lectura: fichas, línea de tiempo, documento, cifras.
  css/declamacion.css   El segundo lenguaje: enunciado, objeto ancla, palabra al corte, placa.
  css/navegador.css     Estaciones, barra de mando, índice lateral, vínculos.
  css/cinematica.css    Todo el movimiento. Nada más oculta contenido.
  js/cinematica.js      Revelados, paralaje, marquesina, secuencia de entrada. Sin dependencias.
  js/navegador.js       Estación activa, índice, teclado, folio, saltos entre expedientes.
  sello.svg.html        El objeto ancla. Se pega una vez y se invoca con <use>.

historias/
  navegador-del-archivo.html   El navegador. Es el entregable principal.
  expediente-demo.html         Un expediente completo, para leer en largo.
  la-matrix.html               Expediente real: las reglas que producen la realidad
                               de México y Jalisco, y quién gana con ellas.
```

`navegador-del-archivo.html` y `expediente-demo.html` usan datos **ficticios**.
Personas, empresas y cifras están inventadas para probar el sistema sin publicar
acusaciones. `la-matrix.html` usa datos **reales** con fuente al pie de cada
estación; lo que tiene una sola fuente va marcado en amarillo.

## La regla que no se rompe

**Si el JavaScript no corre, el contenido se lee igual.** Nada se oculta
desde CSS por su cuenta: la clase `sp-cine` la pone el motor, y solo si el
navegador lo soporta y el lector no pidió `prefers-reduced-motion`. Sin JS
se pierde el movimiento y el índice, nunca la información.

Los revelados se hacen midiendo rectángulos en un barrido con
`requestAnimationFrame`, no con `IntersectionObserver`: el observer no
dispara cuando la página scrollea dentro de un contenedor propio
(`.sp-nav-raiz`) y dejaba el contenido invisible.

## Cómo se arma una estación

```html
<section class="sp-estacion" id="SP-2026-014"
         data-folio="SP-2026-014" data-rotulo="La carretera">
  <div class="sp-estacion__ojo">    <!-- clasificación, folio, estado -->
  <div class="sp-estacion__cuerpo"> <!-- una sola idea -->
  <div class="sp-estacion__pie">    <!-- método, fuente, salto al vínculo -->
</section>
```

El índice lateral se construye solo con `data-rotulo`. Para saltar entre
expedientes: `<button data-sp-ir="SP-2026-009">`.

Atributos del motor cinemático:

| atributo | qué hace |
| --- | --- |
| `data-sp-titulo="85"` | parte el texto en palabras enmascaradas, 85 ms entre cada una |
| `data-sp-revela="subir"` | revela al entrar en cuadro (`subir`, `mascara`, `escala`, `papel`, `izquierda`, `derecha`) |
| `data-sp-escalona="110"` | escalona a los hijos del contenedor |
| `data-sp-paralaje="0.06"` | desplaza con el scroll |
| `data-sp-arranque` | secuencia de entrada al cargar |

## Tipografía

Instrument Serif (display) · Newsreader (lectura) · IBM Plex Mono (datos de
expediente). Las tres desde Google Fonts. Si no cargan, las pilas de
respaldo son Georgia y monospace del sistema.

## Pendiente

- Integración con la plataforma real de spoilerpolitico.com (ver abajo).
- Imágenes: el sistema tiene el componente `.sp-placa` a sangre, pero las
  historias reales necesitan fotografía o ilustración propia.
- El objeto ancla es el mismo sello para todos los expedientes. Si cada caso
  merece el suyo, hay que producirlos.
