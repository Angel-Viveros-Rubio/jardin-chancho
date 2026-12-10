# Sprites para el jardín de Chancho

Todo lo actual es provisional. Las dimensiones de esta tabla son **por frame**, en píxeles. Dibuja con fondo transparente, sin antialiasing y guarda PNG. Usa una fila horizontal para cada animación. La escena lógica mide **640 × 330** y se escala con `image-rendering: pixelated`.

## Reemplazar desde el manifiesto

En `js/config.js`, agrega las entradas deseadas dentro de `sprites`. Solo son rutas y metadatos visuales; no cambian las reglas del jardín.

```js
sprites: {
  'plant-2': {
    src: 'assets/sprites/planta-02.png',
    width: 64, height: 176,
    frames: 4, fps: 4,
    anchor: [0.5, 1],
  },
  pot: {src:'assets/sprites/maceta.png',width:72,height:44,frames:1,anchor:[0.5,1]},
  'icon-water': {src:'assets/icons/regadera.png'},
},
```

Las anclas `[0.5, 1]` significan **centro abajo**. Mantén iguales el lienzo y la posición de la raíz en todas las etapas de planta. La raíz se dibuja en `(320, 270)` y la base de maceta en `(320, 304)`. Las coordenadas son de la escena lógica, antes del recorte responsive.

El renderizador elige `plant-0` hasta `plant-7` según la etapa. Si no encuentra esa clave, busca `plant`; si tampoco hay PNG, dibuja la planta procedural. Con los PNG, la animación se reproduce dentro de la etapa y una escala progresiva de 85% a 100% conserva un cambio diario entre estados. El recurso procedural además transforma la geometría de tallo y hojas. Las reglas de fechas no necesitan cambiarse.

## Planta y objetos principales

| Archivo propuesto | Clave | Tamaño/frame | Frames | Animación | Ancla | Carpeta y posición |
| --- | --- | --- | --- | --- | --- | --- |
| `planta-00.png` | `plant-0` | 64 × 176 | 4 | Semilla, respiración sutil | Centro abajo | `assets/sprites`, raíz (320,270) |
| `planta-01.png` | `plant-1` | 64 × 176 | 4 | Brote pequeño, balanceo | Centro abajo | Igual |
| `planta-02.png` | `plant-2` | 64 × 176 | 4 | Primeras hojas | Centro abajo | Igual |
| `planta-03.png` | `plant-3` | 64 × 176 | 4 | Planta joven | Centro abajo | Igual |
| `planta-04.png` | `plant-4` | 64 × 176 | 4 | Planta desarrollada | Centro abajo | Igual |
| `planta-05.png` | `plant-5` | 64 × 176 | 4 | Primer capullo | Centro abajo | Igual |
| `planta-06.png` | `plant-6` | 64 × 176 | 4 | Capullo maduro | Centro abajo | Igual |
| `planta-07.png` | `plant-7` | 64 × 176 | 8 | Flor abierta, brillo | Centro abajo | Igual |
| `maceta.png` | `pot` | 72 × 44 | 1 | Incluye A + E y corazón | Centro abajo | `assets/sprites`, (320,304) |
| `buzon.png` | `mailbox` | 64 × 72 | 4 | Sobre/brillo discreto | Centro abajo | `assets/sprites`, (163,303) |
| `frasco-abrazos.png` | `jar` | 48 × 48 | 4 | Destellos dentro del cristal | Centro abajo | `assets/sprites`, (475,305) |

Los contadores y botones permanecen como elementos accesibles sobre el dibujo. El sprite de frasco no necesita dibujar un corazón por cada abrazo: el número real se consulta al tocarlo.

## Fondos, visitantes y cielo

| Archivo propuesto | Clave | Tamaño/frame | Frames | Animación | Ancla | Carpeta y posición |
| --- | --- | --- | --- | --- | --- | --- |
| `cielo-dia.png` | `sky-day` | 640 × 330 | 1 | Cielo base | Centro abajo | `assets/backgrounds`, (320,330) |
| `cielo-noche.png` | `sky-night` | 640 × 330 | 1 | Cielo nocturno | Centro abajo | Igual |
| `cielo-ocaso.png` | `sky-dusk` | 640 × 330 | 1 | Amanecer/atardecer | Centro abajo | Igual |
| `paisaje.png` | `landscape` | 640 × 330 | 1 | Colinas, cerca, suelo y faroles; cielo transparente | Centro abajo | `assets/backgrounds`, (320,330), encima del paisaje provisional |
| `nube.png` | `cloud` | 64 × 24 | 1 | El código mueve las nubes | Centro abajo | `assets/sprites`, varias posiciones |
| `sol.png` | `sun` | 32 × 32 | 4 | Brillo suave | Centro abajo | `assets/sprites`, (512,60); también (402,65) durante el encuentro |
| `luna.png` | `moon` | 32 × 32 | 4 | Brillo suave | Centro abajo | `assets/sprites`, (512,60) |
| `mariposa-ambiente.png` | `visitor-butterfly` | 16 × 16 | 4 | Aleteo | Centro abajo | `assets/sprites`, trayectoria ambiental |

Las mariposas mensajeras usan el icono `icon-butterfly`, para que su botón sea accesible. El color personalizado tiñe el SVG provisional; un PNG debe traer su propio color. Las alas y el nombre se conservan como propiedades de cada mensaje.

Para los insectos utiliza las claves `aphid` y `beetle` (8 × 8, 4 frames); para las amigas, `ladybug` (8 × 8, 4 frames) y `firefly` (4 × 4, 4 frames). Las partículas del cielo admiten `raindrop`, `snowflake`, `petal` y `wind-particle` (8 × 8, 4 frames). Todas usan ancla centro abajo y la trayectoria del recurso provisional. El arcoíris admite `rainbow` (256 × 136, 1 frame) centrado abajo en (350,220). Guarda esos PNG en `assets/sprites`. Los corazones de las interacciones son elementos CSS y se pueden cambiar en `css/animations.css`.

## Decoraciones

| Archivo propuesto | Clave | Tamaño/frame | Frames | Animación | Ancla | Carpeta y posición |
| --- | --- | --- | --- | --- | --- | --- |
| `piedritas.png` | `pebbles` | 176 × 16 | 1 | Estática | Centro abajo | `assets/decorations`, (320,310) |
| `luces.png` | `fairy-lights` | 176 × 32 | 4 | Destello alterno | Centro abajo | `assets/decorations`, (320,301) |
| `bloquecito.png` | `craft-block` | 24 × 24 | 1 | Estática | Centro abajo | `assets/decorations`, (385,299) |
| `estrella-terraria.png` | `terraria-star` | 24 × 24 | 4 | Brillo | Centro abajo | `assets/decorations`, (380,298) |
| `trebol.png` | `clover` | 24 × 24 | 4 | Balanceo | Centro abajo | `assets/decorations`, (384,299) |
| `rack-chancho.png` | `rack-chancho` | 192 × 32 | 4 | Dos personajes juntos, descanso | Centro abajo | `assets/decorations`, (320,300) |

Para cambiar texturas de maceta utiliza las claves `pot-terracotta` y `pot-moon-pot`, ambas de 72 × 44, un frame y ancla centro abajo. Si falta una, se intenta `pot` y después el dibujo procedural. Así cada maceta equipada conserva su propio arte.

## Iconos y herramientas

Todos se guardan en `assets/icons`. Tamaño sugerido **16 × 16**, un frame, ancla centro. La clase `.icon` mantiene el tamaño visual y el botón mantiene su etiqueta.

| Archivo | Clave | Uso |
| --- | --- | --- |
| `flor.png` | `icon-flower` | Marca, decoraciones, regalos |
| `regadera.png` | `icon-water` | Herramienta y barra de hidratación |
| `corazon.png` | `icon-heart` | Caricias y abrazos |
| `repelente.png` | `icon-spray` | Repelente |
| `sobre.png` | `icon-mail` | Correspondencia |
| `estrella.png` | `icon-star` | Poemas y estrellas fugaces |
| `album.png` | `icon-book` | Álbum y fotografías |
| `sol.png` | `icon-sun` | Relojes y clima |
| `luna.png` | `icon-moon` | Relojes |
| `hojita.png` | `icon-leaf` | Diálogos y progreso |
| `nota.png` | `icon-music` | Audio |
| `ajustes.png` | `icon-gear` | Preferencias |
| `mariposa.png` | `icon-butterfly` | Mensajeras y cariño de vuelta |
| `frasco.png` | `icon-jar` | Misterios y abrazos |
| `cerrar.png` | `icon-close` | Cerrar ventanas |

## Audio opcional

`assets/audio/` queda reservado para tu música y efectos propios. La versión actual sintetiza agua, destellos y una melodía; sustituye la reproducción en `js/audio.js` si incorporas `agua.ogg`, `caricia.ogg`, `carta.ogg` o `jardin.ogg`. Conserva los dos interruptores independientes y la activación por gesto del usuario.

Prioridad sugerida: planta y maceta → buzón y frasco → cielo y paisaje → mariposas → decoraciones → herramientas. Así puedes convertir el jardín en tu propio pixel art por partes.
