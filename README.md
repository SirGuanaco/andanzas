# Andanzas

Diario de planes con estética pixel art, a tu aire o en pareja. Cada cual se inventa su mundo y le pone nombre; cada plan que apuntas (qué, cuándo, quién vino) planta en él un sitio con los personajes que estuvieron. Dónde fue de verdad se escribe si se quiere.

**https://sirguanaco.github.io/andanzas/**

## Instalarla en el móvil

Es una web instalable (PWA). Abrid la dirección (Safari en iPhone, Chrome en Android) → menú → «Añadir a pantalla de inicio», y entrad siempre desde el icono. El botón «Instalar» de la app lo hace solo en Android y enseña los dos pasos en iPhone.

Para pasársela a alguien: «Compartir» o «QR» en Ajustes. El enlace lleva vuestro código (`?c=ABC123`) y, al abrirlo, la otra persona llega directa a la invitación.

## Probarla en el ordenador

Hace falta Python 3; no hay que instalar ni compilar nada más:

```
python dev/serve.py 5174
```

- http://localhost:5174 → la app real
- http://localhost:5174/?demo → una Andanza de ejemplo ya llena, que no guarda nada
- http://localhost:5174/?demo=solo → un mundo de una sola persona
- http://localhost:5174/?demo=vacio → una recién empezada
- http://localhost:5174/?demo&muchos → un mundo con más de 200 planes

El modo de ejemplo solo existe en `localhost`.

## Cómo empieza

1. **¿Quién eres?** Nombre y personaje. Se crea una cuenta anónima y un **código personal** de 6 letras y números.
2. **Mi mundo** o **En pareja**. Se pueden tener los dos, y cambiar cuando se quiera desde el botón con tu cara.
   - *Mi mundo*: le pones nombre, eliges terreno y a jugar.
   - *En pareja*: le pasas tu código o escribes el suyo, ponéis la fecha y **Empezar Andanza**. Al otro le llega la invitación (**¡Vamos!**) y cualquiera de los dos crea el mundo y le pone nombre.

## Qué hay

| Pantalla | Qué hace |
| --- | --- |
| Mapa | Vuestro mundo inventado, con día, noche, estaciones y luces en diciembre. Tocáis y la pareja camina, con las mascotas detrás. Cada plan tiene su edificio y su letrero, y los caminos salen solos. Empieza casi vacío, y los recuerdos nunca tapan ni quitan lo que ya había: buscan hueco libre y los caminos lo rodean. Cada sitio se puede mover. |
| + Apuntar | Qué, cuándo, quién vino y los detalles. Al escribir, la app busca entre 248 planes («clase de ceram…» → Cerámica) y monta la escena; se puede cambiar con el dado o decorar a mano. Si no hay ninguno que encaje, vale el nombre que escribáis. |
| Pintar | El pincel del mapa: terreno (agua, bosque, nieve, ciudad…), cosas (árboles, bancos y las del Taller) y píxeles sueltos, con deshacer. |
| Recuerdo | La escena animada, corazones y frase de cada uno, fotos pixeladas, postal para compartir. |
| Casa | Vuestro salón, que se decora. De aquí salen el Taller, los Sellos, el Mundo, «¿Qué hacemos?» y el resumen del año. |
| Taller | Locales y objetos propios: dibujados casilla a casilla, sacados de una foto o copiados y retocados. Se pasan a otra pareja como archivo. |
| Sellos | 46 sellos que se consiguen con planes; cada uno desbloquea un objeto para la casa. |
| Mundo | Nombre, terreno, caminos y dónde está la casa. |
| Diario, Pandilla, Misiones, Ajustes | Recuerdos por meses, personajes y su afinidad, planes por hacer, copia, sonido, privacidad y borrado. |

## El motor de escenas

No usa inteligencia artificial ni en el móvil ni en un servidor. Una escena es una lista de datos: pared, suelo o paisaje, objetos con su posición y colores, huecos para sentarse o estar de pie, momento del día y tiempo. `js/scene/venues.js` tiene 66 recetas de locales con variaciones por semilla (el mismo sitio sale siempre igual), y `js/scene/stage.js` coloca al grupo, lo ordena por profundidad, lo ilumina y lo anima. Lo que creáis en el Taller usa ese mismo formato.

Las fotos se convierten en píxeles dentro del móvil (`js/studio/pixelate.js`): se reducen, se les calcula una paleta corta y el original se descarta.

## La regla del píxel

Todo se dibuja al mismo tamaño: **1 píxel dibujado = 2 píxeles CSS**, sin excepción, en personajes, mapa, locales, paisajes, iconos, marcos y letras. Nada se estira ni se encoge; si no cabe, se recorta. `js/scale.js` ajusta la página para que cada píxel caiga en un número entero de puntos de la pantalla.

- Contorno oscuro (`INK`), luz arriba a la izquierda y dos o tres tonos por color, igual que los personajes. La base está en `js/pixel/art.js` y `js/pixel/paint.js`.
- Los exteriores se ven desde arriba, con suelo hasta el borde y fondo construido (casas, setos, mar, montaña): nada de una franja de cielo sobre otra de césped. Están en `js/scene/terrain.js` y `js/scene/outdoors.js`.
- Letras: 16 px (Etiqueta), 22 px (Andanza) y 44 px (Cartel), que son los tamaños en los que su píxel mide 2.
- Para revisarlo: `/dev/scenes.html` (locales), `/dev/outs.html` (exteriores), `/dev/bits.html` (piezas), `/dev/marks.html` (edificios del mapa), `/dev/map.html` (terrenos) y `/dev/plans.html` (autocompletado).

## La lista de planes

`js/plans/catalog.js`: una línea por plan, `id|Nombre|escenario|letrero|sinónimos`; `~` tras el id si se hace en casa. Para añadir uno basta otra línea. `match.js` compara lo escrito con nombres y sinónimos (acepta erratas y palabras a medias) y aprende de lo que ya habéis apuntado.

## Datos y privacidad

Se guarda en **Firebase** (proyecto `andanzas-4549a`, Firestore en Madrid, plan gratuito). Funciona sin conexión y se envía al volver internet.

| Colección | Qué guarda | Quién puede leer / escribir |
| --- | --- | --- |
| `users/{uid}` | tu nombre, aspecto y código | solo tú |
| `codes/{código}` | a quién pertenece cada código | cualquiera puede buscar un código concreto (no listarlos); solo su dueño lo cambia |
| `invites/{id}` | invitaciones | quien invita y quien recibe |
| `andanzas/{id}` y dentro `people`, `places`, `plans`, `stuff`, `photos`, `paint` | la pareja, la casa, la pandilla, los sitios, los planes, las creaciones, las fotos pixeladas y lo pintado a mano | solo sus miembros (en un mundo propio, los dos asientos son la misma persona) |

Las reglas están en `firestore.rules`. La configuración de `js/firebase-config.js` es pública por diseño: lo que protege los datos son esas reglas.

- No hay galería pública, anuncios ni estadísticas.
- La foto original no se envía a ninguna parte.
- Mayores de 14 años.
- En Ajustes se pueden borrar la Andanza y la cuenta.
- La cuenta es anónima y vive en el navegador del móvil: si se borran sus datos o se cambia de móvil, se pierde (la Andanza sigue para el otro).

**Si la app se abre a gente que no conocéis**, quien la publica pasa a ser responsable de esos datos: hacen falta un nombre y un correo de contacto en `js/screens/legal.js`, y conviene que lo revise un profesional.

## Servicios externos

No hay buscador de sitios ni mapas de terceros: el mundo se genera en el móvil.

- **Firebase** (Google): cuenta anónima y base de datos.
- **GitHub Pages** ve la dirección IP de quien entra.

Los dibujos, el logo, las tipografías y los sonidos son propios y se generan por código. No añadáis marcas, logotipos ni personajes de otros.

## Estructura

```
index.html, css/app.css, manifest.webmanifest, sw.js, icons/, fonts/
js/main.js, nav.js    arranque y pestañas
js/store.js           estado de la Andanza abierta
js/clean.js           revisa todo lo que entra desde archivos
js/cloud.js           Firebase: cuenta, código, invitaciones, sincronización, borrado
js/album.js           sellos
js/sound.js           efectos, y qué música suena (la que dice `data-tema` en la pantalla de delante)
js/audio/             instrumentos, partitura de los 15 temas y qué tema va con cada local (songs.js)
js/pixel/             personajes, iconos, objetos, la marea de la portada y el QR
js/scene/             motor de escenas
js/studio/            taller: editor de locales, dibujo, fotos a píxeles
js/map/               el mundo: terrenos, hueco de cada sitio, caminos, dibujo y edificios
js/plans/             la lista de planes (catalog.js) y el autocompletado (match.js)
js/screens/           cada pantalla
dev/                  servidor local, datos de ejemplo, páginas de prueba, make-font.py (tipografías) y make-logo.py (logo e iconos)
```

**Al publicar cambios hay que subir la versión de `sw.js`** (`andanzas-v11` → `v12`…): los móviles abren la copia guardada y solo bajan archivos nuevos cuando cambia. Un archivo nuevo va además en su lista. En el ordenador ese modo está apagado; se prueba con `?sw`.

## Próximo

Vincular la cuenta (p. ej. con Google) para no perderla al cambiar de móvil, y avisos cuando la otra persona apunta algo.
