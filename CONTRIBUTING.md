# Cómo contribuir a Galactic Empire: Conquest

¡Gracias por querer ayudar! Este es un proyecto hecho con HTML, CSS y
JavaScript puro, y cualquier aportación cuenta: código, pruebas en móviles
reales, documentación, traducciones, ideas de equilibrio o reportes de bugs.

## Formas de colaborar

- **Reportar un bug**: abre un issue con lo que pasó, lo que esperabas que
  pasara, cómo reproducirlo y tu navegador/dispositivo.
- **Proponer una idea o mejora**: abre un issue explicando el problema o la
  necesidad antes de escribir código.
- **Mejorar la documentación**: README, guía de juego, arquitectura, textos de
  la página de presentación o comentarios del código.
- **Probar en dispositivos reales**: especialmente móviles Android/iOS y
  navegadores distintos; cuéntanos si algo se desborda, no se ve bien en algún
  tema o falla el guardado.
- **Enviar un pull request** con una corrección o mejora pequeña y concreta.
- **Compartir el proyecto** con quien pueda estar interesado.

## Antes de abrir un issue

1. Comprueba que no existe ya un issue parecido.
2. Si es un bug visual, indica el tema de MobilKit activo y, si puedes, adjunta
   una captura.
3. No incluyas datos personales ni el JSON completo de tu partida si contiene
   información que no quieras publicar.

## Flujo para un pull request

1. Haz un fork del repositorio y crea una rama descriptiva
   (`arreglo-guardado`, `mejora-mercado`, `docs-guia`, etc.).
2. Mantén el proyecto **sin dependencias, sin CDN y sin recursos externos**.
3. Conserva el funcionamiento con `file://` y sin conexión.
4. Respeta la estructura y el estilo existentes:
   - JavaScript clásico con `'use strict'`, sin frameworks ni transpiladores.
   - CSS basado en los tokens `--mk-*` de MobilKit (nada de colores fijos que
     rompan el tema claro).
   - Interfaz con componentes MobilKit (`mk-btn`, `mk-card`, `mk-input`,
     diálogos, toasts...).
   - Nombres y comentarios en español, siguiendo el código actual.
5. Comprueba la sintaxis antes de subir:
   ```bash
   node --check js/script.js
   node --check js/mobilkit.min.js
   ```
6. Prueba manualmente en el navegador:
   - Crear perfil y entrar al juego.
   - Recorrer las vistas tocadas y comprobar que no aparecen errores en la
     consola.
   - Probar el panel lateral, los diálogos y el cambio de tema.
   - Recargar y verificar que la partida se sigue guardando.
7. Actualiza la documentación si el cambio afecta al juego, a la arquitectura
   o a la hoja de ruta.
8. Explica en el pull request qué cambia y cómo lo probaste.

## Alcance del proyecto

- **El simulador de batallas está cancelado**: no se aceptan aportaciones que
  lo implementen. El motor real de combate (`simulateCombat`) sí se mantiene y
  se puede mejorar.
- Las funciones planeadas para versiones futuras (multijugador, backend/base de
  datos, alertas en tiempo real) se debatirán primero en un issue para acordar
  el diseño.
- Los cambios grandes de equilibrio o de interfaz es mejor hablarlos antes en
  un issue.

## Estilo de código

- JavaScript: `const`/`let`, funciones con nombres claros, nada de librerías
  externas. Mantén las funciones auxiliares existentes (`$`, `$$`, `fmt`,
  `escapeHtml`, etc.).
- CSS: usa las variables de MobilKit y los alias `--g-*` ya definidos en
  `css/style.css`.
- HTML: respeta los `id` que usa `js/script.js` y las clases de MobilKit.
- No dejes `console.log` de depuración en el código final.
- Comentarios breves y en español cuando ayuden a entender una decisión.

## Código de conducta

Se espera un trato respetuoso y colaborativo. No se toleran insultos,
acoso ni discriminación. Las críticas deben centrarse en el código y en las
ideas, no en las personas.

## Licencia

MobilKit (el framework incluido en `css/mobilkit.min.css` y
`js/mobilkit.min.js`) se distribuye bajo licencia MIT por su autor, el mismo
creador del juego. La licencia del código del juego está pendiente de definir;
si tienes dudas sobre su uso, contacta con el autor antes de redistribuirlo.
