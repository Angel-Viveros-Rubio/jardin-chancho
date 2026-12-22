# Verificación de Bloom

Registro del 10 de diciembre de 2026. Se distingue lo ejecutado de lo que necesita un entorno adicional.

## Ejecutado

**`npm test`: 38 de 38 pruebas pasan, cero fallos.** Usa `node:test`, sin instalar paquetes.

| Área | Casos comprobados |
| --- | --- |
| Calendario | Intervalo de 295 días, 0% al inicio, 100% a medianoche de Virginia del 1 de octubre, límites y días posteriores. |
| Progreso | Aumento cada día natural, las ocho etapas, independencia de cuidados. |
| Horario de verano | Medianoche de Virginia, salto de marzo, diferencias reales con México, hora ambigua de noviembre. |
| Programación | Conversión de hora de Virginia a UTC y rechazo de horas inexistentes. |
| Riego | Cien intentos distintos producen un día de recompensa; reintentar el mismo UUID no duplica. |
| Caricias | Cincuenta intentos conceden solo veinte recompensas al día. |
| Insectos | Aparición estable, eliminación persistente y regalos amigables intactos. |
| Entregas | Programadas con emisor cerrado, persistencia sin leer, no repetición, próxima visita, siguiente riego y borradores. |
| Fechas y floración | Una sola celebración anual por día y una sola carta final. Ocho recuerdos de etapas. |
| Capturas | Misma representación por semana y recuperación de semanas no visitadas. |
| Frases | 300 distintas, categorías válidas, texto sin marcado ejecutable. |
| Cola offline | Conserva UUID; descarta el cuidado de otro día; los errores de permisos no se encolan como fallos de red. |

También se prueba el renderizador con un contexto Canvas de prueba en ocho fechas, seis horas y siete climas, verificando coordenadas finitas. Es una comprobación de ejecución del dibujo; no sustituye una revisión visual. Se comprueban además la compilación de la demo portátil, las rutas locales y la ausencia de IDs HTML duplicados.

**`npm run check`: pasa.** Valida sintaxis JavaScript y JSON. No equivale a ejecutar el navegador ni el motor de base de datos.

## Integración y limitaciones

- La instalación de herramientas de integración falló con `ENOTFOUND registry.npmjs.org` debido al bloqueo de red del entorno. No quedó una instalación de prueba parcial utilizable.
- El servidor de desarrollo pudo iniciar, pero Chrome agotó el tiempo de conexión al puerto local. La comprobación visual y funcional se realizó después contra GitHub Pages: carga del jardín y el refugio demo, riego, persistencia al recargar, recepción de carta entre dos pestañas, lectura como texto de etiquetas HTML y redirección del jardín real hacia el acceso privado. No se observaron errores JavaScript en la demo. No se certifican Safari ni tamaños móviles.
- El proyecto Supabase está conectado: esquema y datos iniciales instalados, 17 tablas con RLS, bucket privado y `garden_signals` agregado a Realtime. `tests/database-acceptance.sql` pasó contra PostgreSQL real: permisos de anónimo y tercero, aislamiento del administrador, regalos futuros y fotos privados, entregas por visita/riego, deduplicación, límites, apertura, respuestas y floración final. Los usuarios y el jardín sintéticos se revirtieron con ROLLBACK.
- Las dos cuentas reales ya tienen sus roles. Las comprobaciones SQL con esas identidades confirmaron que Rack administra y Chancho no puede crear sorpresas, leer los ajustes privados ni modificar su rol. No se cambió ninguna contraseña. Queda pendiente probar transferencia de imágenes y WebSocket entre dos dispositivos.

## Suites de integración incluidas

### Motor PostgreSQL aislado

En una terminal con acceso al registro oficial de npm:

```powershell
npm install --no-save @electric-sql/pglite
npm run test:db
```

`scripts/test-database.mjs` crea roles, esquemas mínimos de Auth/Storage y tres usuarios ficticios en una base temporal de PGlite. Ejecuta los archivos SQL reales, no una copia del esquema. Comprueba RLS, bloqueo de administración al jugador, imposibilidad de cambiar su rol, privacidad de futuros regalos y fotos, apertura idempotente, límites diarios, programación y evento final. Los datos se destruyen al terminar. No certifica el servicio HTTP de Auth, los WebSockets ni el servidor de Storage de Supabase.

### Navegador demo

```powershell
npm install --no-save @playwright/test
npx playwright install chromium
npm start
```

En otra terminal:

```powershell
npm run test:browser
```

`scripts/test-browser.mjs` solo abre `127.0.0.1` en modo demo. Comprueba dos pestañas, un riego por día, envío de carta, texto HTML inerte, repelente, reconexión, floración y ausencia de desbordamiento horizontal en 1440, 768, 390 y 320 píxeles. Es una suite proporcionada para ejecución posterior; no se ha ejecutado en este entorno.

## Aceptación con Supabase antes de compartir

Usa un proyecto de prueba separado del jardín privado. Conserva las credenciales dentro de tu navegador.

1. Accede con Chancho. Abre dos pestañas y riega en ambas a la vez. Verifica un registro `water` en `care_actions` y una recompensa total.
2. Con la cuenta de jugador intenta abrir `admin.html`, invocar `bloom_save_event`, actualizar `garden_members` y llamar al helper `bloom_tick`. Deben rechazarse las tres mutaciones por permisos de servidor.
3. Con una tercera cuenta sin membresía intenta leer el jardín. Debe fallar. Repite sin iniciar sesión.
4. Prepara una carta programada con una foto privada. Antes de la fecha, el jugador no debe obtener su contenido por snapshot, consulta directa de `events` ni URL firmada de Storage.
5. Programa la carta para unos minutos después y cierra el refugio. Con el jardín abierto, debe aparecer dentro del intervalo de consulta; con el jardín cerrado, debe estar al volver. Recargar no debe duplicar `event_receipts`.
6. Abre una mariposa y recarga. El primer `opened_at` no debe cambiar. Antes de abrirla debe seguir visible tras recargar.
7. Marca una carta como favorita y responde. Verifica que la respuesta aparece en el refugio y el favorito sobrevive al cambio de dispositivo.
8. Desconecta una página ya cargada, acaricia/riega y reconecta. Confirma la cola sin duplicados. Un cuidado de la fecha anterior nunca debe regar el día siguiente.
9. Prueba audio apagado, solo efectos, solo música y ambos. No debe comenzar solo al cargar. Activa movimiento reducido en el sistema y desde preferencias.
10. Revisa con Android, Safari en iPhone y un escritorio: foco del teclado, diálogo, cierre, scroll, buzón y herramientas. Comprueba que no queden botones fuera de pantalla.
11. Usa la demo para simular el encuentro y repetirlo. Para probar el SQL final sin modificar el real, usa otra base temporal con fechas de prueba. Confirma la floración al 100% y el contador de días desde el encuentro.

No adelantes la fecha del jardín privado para una prueba: el laboratorio demo existe precisamente para mantener separados los datos reales.


## Correcciones de maceta, riego y acceso al refugio

Las 33 pruebas incluyen admisión solo con membresía de administrador confirmada por el servidor, rechazo del jugador incluso si su perfil local declara otro rol, denegación sin conexión y contenido privado oculto antes de autenticar. La escena comprueba los glifos R y C, el ciclo de ida y vuelta de la regadera y la ausencia de una segunda regadera durante el riego. Se generaron vistas de la semilla y del riego con el renderizador real para inspeccionar la base completa y las iniciales.


## Actualización del 22 de diciembre de 2026

38 pruebas de Node y validación sintáctica pasan. La nueva cobertura verifica el desbloqueo a medianoche de Virginia, la entrega una sola vez, roles, apertura persistente, escritura por caracteres, avance manual, cierre sin recibir, movimiento reducido, temporizadores del navegador y formato de énfasis con HTML literal. En PostgreSQL real se comprobaron la privacidad antes de la fecha y las entregas y aperturas idempotentes; todas las modificaciones de prueba se revirtieron con ROLLBACK. La actualización usa las tablas existentes y no modifica credenciales, cuidados ni recuerdos anteriores.
