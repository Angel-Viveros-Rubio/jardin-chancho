# Bloom — El jardín de nosotros

**Para Rack y su Chancho. Dos lugares, dos cielos, un mismo amor.**

Una experiencia de cuidado de una planta que crece del **10 de diciembre de 2026 al 1 de octubre de 2027**. Son **295 días naturales de Virginia**. La planta nunca muere; el cuidado cambia su bienestar y sus recuerdos, y la fecha de floración se conserva aunque nadie entre.

## Abrir y probar ahora

Sitio: <https://angel-viveros-rubio.github.io/jardin-chancho/>. Demo separada: <https://angel-viveros-rubio.github.io/jardin-chancho/?demo=1>. El jardín real requiere las cuentas autorizadas.

Para mirar la demostración sin instalar nada, abre `preview.html` con doble clic. Incluye jardín, refugio y selector de cuenta dentro del mismo archivo, exclusivamente en modo demo. Algunos navegadores restringen el almacenamiento de archivos locales; el servidor de abajo es la opción recomendada para probar varias pestañas. Puedes regenerarla con `npm run preview:build`.

Desde una terminal en esta carpeta:

```powershell
npm start
```

Abre <http://localhost:4173/>. No requiere instalar paquetes para funcionar en demo. No abras `index.html` con doble clic: los módulos y los archivos JSON necesitan un servidor HTTP.

- Jardín: <http://localhost:4173/index.html?demo=1>
- Refugio: <http://localhost:4173/admin.html?demo=1>
- Selector de cuenta demo: <http://localhost:4173/login.html?demo=1>

La demo usa exclusivamente `bloom:demo:v1` en este navegador. El refugio demo es accesible sin contraseña y está identificado como demo en pantalla. Las pestañas se comunican con BroadcastChannel; Web Locks serializa sus escrituras. **No hay cuentas reales, envíos a Chancho ni sincronización entre dispositivos en la demo.** Cuando configures Supabase, `?demo=1` seguirá siendo un espacio de pruebas completamente separado.

Al final del jardín demo está el laboratorio. Permite viajar por fechas y horas, cambiar el clima, crear insectos, simular una caída de conexión y ver el encuentro. Abrir dos pestañas del jardín permite probar cuidados simultáneos; abrir el refugio en otra pestaña permite enviar sorpresas. Las simulaciones dejan recuerdos en la demo: usa «Reiniciar demo» para empezar de nuevo. Los relojes muestran la hora simulada cuando usas el laboratorio.

## Lo implementado

| Sistema | Comportamiento |
| --- | --- |
| Crecimiento | Diario, continuo, ocho etapas, límites 0–100%, máximo exacto al comenzar el 1 de octubre en Virginia. |
| Cuidados | Riego diario, hidratación, hasta 20 recompensas de caricia por día, insectos persistentes y repelente. Sin castigos ni muerte. |
| Diálogos | 300 frases originales, 13 categorías, bolsas sin repetición por categoría y frases privadas añadidas desde el refugio. |
| Escena | Canvas pixel art, seis momentos del día, clima ficticio estable por fecha, estrellas, luciérnagas, viento y visitantes. |
| Relojes | Zapopan y Virginia mediante zonas IANA, con cambio de horario estadounidense. |
| Sorpresas | Cartas, mariposas, estrellas fugaces, abrazos, corazones, fotos, poemas, decoraciones, misterios, pétalos y climas. |
| Entrega | Inmediata, próxima visita, programada o siguiente riego confirmado. Los borradores no se entregan. |
| Refugio | Editor, previsualización, borradores, edición/borrado hasta entregar, estadísticas, primera apertura, respuestas, frases y fechas. |
| Recuerdos | Cartas favoritas, regalos, tres poemas secretos, etapas y retratos semanales deterministas. |
| Decoración | Dos macetas, piedras, luces, objetos alusivos a Minecraft, Terraria y Black Clover y dos personajes provisionales. |
| Cariño de vuelta | Corazones, abrazos, mensajes, respuestas y mariposas. El frasco acumula abrazos de ambos. |
| Acompañamiento | «Extraño a Rack» muestra palabras y corazones sin enviar ni guardar un contador de uso. |
| Encuentro | Apertura gradual de la flor, Sol y Luna juntos, pétalos, melodía habilitada y carta final editable. Se puede repetir. |
| Accesibilidad | Teclado, etiquetas, foco visible, diálogos nativos, controles táctiles, movimiento reducido y audio independiente. |
| Resiliencia | Caché por usuario, cola con UUID, reconexión y rechazo de cuidados de otro día. Los contadores solo cambian tras confirmación. |

Los visitantes no leídos no desaparecen por recargar ni por terminar la animación. La duración de la mariposa controla su llegada; después espera a que la abran. Cada tipo de regalo tiene un efecto propio, conservando la lectura en el álbum.

El botón del Sol/Luna está en el cielo; las otras tres estrellas guardan poemas al descubrirlas. Toca la planta para acariciarla, el buzón para leer y el frasco para ver los abrazos.

## Conectar Supabase una sola vez

No compartas tus contraseñas, tu conexión PostgreSQL ni una clave `service_role`. Solo se usan la URL del proyecto y la clave **publishable** pública en el frontend.

1. Crea un proyecto de Supabase. Revisa los límites vigentes de su plan gratuito; no se necesita un plan pagado para este diseño.
2. En **Authentication → Providers / Sign In and Up**, desactiva el registro de nuevos usuarios. Deja habilitado el acceso por correo y contraseña. No hay botón de registro en Bloom.
3. En **Authentication → Users → Add user**, crea manualmente las dos cuentas: una para Rack y otra para Chancho. Cada persona elige y conserva su contraseña. Confirma las cuentas desde el panel cuando corresponda. No introduzcas contraseñas en SQL ni en archivos del proyecto.
4. En **SQL Editor**, ejecuta completo `supabase/migrations/001_bloom.sql`. Está pensado para un proyecto nuevo; no borra ni sustituye tablas existentes.
5. Ejecuta `supabase/seed.sql`. Incluye el jardín, el catálogo y Navidad, Año Nuevo, San Valentín y el 19 de septiembre. No inventa el cumpleaños de Chancho ni su aniversario.
6. Al final de `seed.sql` hay un bloque comentado de asignación de cuentas. Cópialo al editor privado, quita los prefijos `--` y sustituye `RACK_EMAIL` y `CHANCHO_EMAIL` por los correos de las cuentas creadas. Ejecútalo allí. **No guardes esa copia completada en Git.** La función comprueba que las dos cuentas existan y sean distintas. Solo permite un miembro de cada rol.
7. En **Project Settings → API**, copia la URL y la clave publishable a `js/config.js`:

```js
supabaseUrl: 'https://TU_PROYECTO.supabase.co',
supabasePublishableKey: 'sb_publishable_TU_CLAVE_PUBLICA',
```

8. Conserva el `gardenId` incluido, salvo que también lo cambies en la configuración SQL. La clave legacy `anon` también funciona con estas políticas, pero nunca uses `service_role` ni `sb_secret_…`.
9. Verifica en **Database → Replication / Realtime** que `garden_signals` pertenezca a `supabase_realtime`. La migración lo agrega si existe esa publicación. Solo viaja un contador de revisión: el contenido de las cartas futuras no se publica en ese canal.
10. Comprueba en **Storage** que `bloom-private` sea privado. La migración crea el bucket con máximo 5 MB y tipos PNG, JPEG y WebP. No lo conviertas en público.
11. Abre `login.html` sin `?demo=1` e inicia sesión con la cuenta correspondiente. Si hay conexión configurada y falla, la app muestra el error; **no cambia automáticamente a demo**.

El SDK de Supabase se carga desde jsDelivr solo en modo conectado, fijado a `2.89.0`. La demo no lo descarga. Si tu proyecto usa un dominio propio, adapta `connect-src` e `img-src` del servidor de desarrollo.

### Qué protege el jardín

- Todas las tablas privadas tienen RLS; las cuentas del navegador carecen de permisos de escritura directa.
- Las funciones RPC comprueban pertenencia y rol. Las de administración requieren el rol de Rack; un jugador no puede ascender su rol.
- Cada mutación adquiere un bloqueo transaccional del jardín. Un índice único impide dos riegos por día y cada petición usa un UUID idempotente.
- El servidor determina la fecha del cuidado en `America/New_York`. Un cuidado pendiente de ayer se descarta; nunca se convierte en el riego de hoy.
- La lectura del jugador incluye solo regalos entregados. La carta final tampoco se incluye antes de la fecha del encuentro.
- Las fotos usan URLs firmadas por cinco minutos. El jugador solo puede leer imágenes adjuntas a regalos ya entregados; no basta con conocer su ruta.
- Los textos se colocan con `textContent`, sin interpretar HTML, Markdown activo ni código. No se usan analítica, ubicación, rastreadores ni datos del dispositivo.
- El refugio de la cuenta de Rack es privado por permisos de base de datos, aunque `admin.html` sea un archivo públicamente descargable.

No publiques cartas o fotos personales como archivos estáticos: créalas desde el refugio conectado. Los textos iniciales de demo y de la carta final son plantillas públicas y editables. La caché local conserva datos de la cuenta autenticada y se borra al cerrar sesión desde Bloom; evita usar una sesión abierta en dispositivos compartidos.

### Programación y sincronización

La hora del formulario siempre es **hora de Virginia**. La app convierte esa hora a un timestamp con zona, rechaza horas inexistentes del cambio de marzo y elige la primera ocurrencia si una hora se repite en noviembre.

Los regalos programados se almacenan con `due_at`. El servidor comprueba su elegibilidad en cada sincronización. Con Chancho en el jardín, Realtime avisa de cambios y una consulta cada 30 segundos detecta las fechas que acaban de llegar. Si nadie está conectado, la sorpresa queda elegible y se entrega en la siguiente visita. **No depende de que el navegador de Rack siga abierto, ni promete animaciones o notificaciones con un navegador cerrado.**

Las fotos de borradores pueden quedar sin referencia si subes una y abandonas la edición. Puedes limpiar esos archivos manualmente en Storage; no hay un borrado automático de fotos personales.

## Publicar en GitHub Pages

1. Crea un repositorio para este proyecto y sube los archivos fuente. No incluyas `.env`, contraseñas, capturas privadas ni `node_modules`. El `.gitignore` ya excluye archivos de trabajo comunes.
2. En **Settings → Pages → Build and deployment**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)` y guarda. `.nojekyll` permite servir la estructura directamente.
3. Abre `https://TU_USUARIO.github.io/TU_REPOSITORIO/`. Las rutas son relativas y funcionan dentro de una subcarpeta.
4. Añade esa dirección a **Authentication → URL Configuration → Site URL** en Supabase. Si más adelante implementas recuperación por correo, autoriza también su URL de retorno. Bloom usa acceso por contraseña y no procesa enlaces de recuperación ni registra usuarios.
5. Prueba ambas cuentas y el escenario de denegación de acceso descrito en `TESTING.md` antes de compartir la URL con Chancho.

El proyecto de Supabase ya está configurado en `js/config.js` usando únicamente su clave pública. Las dos cuentas de acceso deben crearse en Authentication y asignarse a los roles del jardín antes del primer uso.

## Arte propio y personalización

`ASSETS.md` contiene tamaños, frames, anclas, nombres y claves de reemplazo. Los gráficos actuales son provisionales dibujados por Canvas y SVG. No representan los diseños definitivos de Rack y Chancho y no usan paquetes artísticos externos.

Puedes reemplazar recursos desde `CONFIG.sprites` sin tocar cuidado, entregas o permisos. Cambia los umbrales demo en `CONFIG.stageThresholds`. En el jardín real, la autoridad es `garden_settings.stage_thresholds`; establece allí el mismo arreglo mediante el editor SQL privado. Debe ser una lista creciente de ocho valores desde `0` hasta `1`. Las fechas reales viven en `gardens` y no pueden adelantarse desde el laboratorio.

La música y efectos se sintetizan con Web Audio; no hay archivos de terceros. Las preferencias se guardan localmente. No hay reproducción automática sin interacción.

## Mapa de archivos

| Ruta | Responsabilidad |
| --- | --- |
| `index.html`, `admin.html`, `login.html` | Jardín, escritorio y entrada. |
| `css/` | Identidad visual, responsive, animaciones y movimiento reducido. |
| `js/config.js`, `js/time.js`, `js/growth.js` | Parámetros, zonas horarias y progreso por calendario. |
| `js/core.js`, `js/demo-adapter.js` | Reglas puras y persistencia demo aislada. |
| `js/supabase-client.js`, `js/service.js`, `js/auth.js` | Auth, RPC, Realtime, Storage, caché y cola offline. |
| `js/scene.js`, `js/environment.js`, `js/audio.js`, `js/clocks.js` | Paisaje, clima, síntesis y relojes. |
| `js/garden.js`, `js/admin.js` | Interacciones de las dos experiencias. |
| `js/letters.js`, `js/events.js`, `js/memories.js`, `js/inventory.js` | Entregas visuales, álbum, retratos y objetos equipados. |
| `js/dialogues.js`, `data/dialogues.json` | Selección y banco de 300 frases. |
| `data/decorations.json`, `assets/` | Catálogo y recursos reemplazables. |
| `supabase/migrations/001_bloom.sql`, `supabase/seed.sql` | Esquema, índices, funciones, RLS, bucket privado y configuración inicial. |
| `tests/`, `scripts/` | Pruebas y herramientas de desarrollo. |
| `ASSETS.md`, `TESTING.md` | Guía de dibujo y resultados verificables de pruebas. |

## Validación y pendientes

```powershell
npm test
npm run check
```

Las **38 pruebas de reglas, fechas, entregas y cola offline pasan**. El análisis sintáctico de todos los módulos y JSON pasa. El detalle está en `TESTING.md`.

El proyecto de Supabase ya está conectado. Se ejecutaron el esquema y los datos iniciales; las pruebas de `tests/database-acceptance.sql` pasaron contra PostgreSQL real y revirtieron todos sus datos sintéticos. El repositorio público y GitHub Pages están configurados. Las dos cuentas reales ya están creadas y tienen sus roles asignados. El refugio comprueba el rol con Supabase antes de mostrar su contenido, redirige al jugador al jardín y se oculta si cambia la cuenta en otra pestaña. Los permisos de ambas cuentas se verificaron en PostgreSQL sin modificar sus contraseñas. La revisión de Storage y Realtime entre dispositivos sigue siendo una comprobación de uso real. Los sprites finales quedan a tu cargo según tu solicitud.

La caché y cola mantienen gestos durante una desconexión de una página ya cargada. No se implementa instalación PWA ni arranque completamente offline. La recuperación de contraseña se administra desde Supabase; no hay formulario propio. No hay chat completo, notificaciones push, compras ni monetización.

## Referencias oficiales de la integración

- [Cliente JavaScript de Supabase](https://supabase.com/docs/reference/javascript/initializing)
- [Acceso por contraseña](https://supabase.com/docs/guides/auth/passwords)
- [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Cambios de PostgreSQL en Realtime](https://supabase.com/docs/guides/realtime/postgres-changes)
- [Control de acceso en Storage](https://supabase.com/docs/guides/storage/security/access-control)
- [Publicar desde una rama en GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)


### Cartas con diálogo de la planta

Las cartas privadas pueden incluir `payload.plant_intro` (frases cortas) y `presentation: "chapter"`. Tras la entrega confirmada por el servidor, Chancho ve un diálogo gradual con Enter, espacio o Z; al terminar recibe la carta. Cerrar antes conserva la sorpresa sin leer para otra visita. Una carta abierta permanece en el buzón y el álbum. El texto de las historias personales se guarda en Supabase, nunca en archivos públicos. El laboratorio demo incluye «Probar sorpresa de la planta» con una carta ficticia.
