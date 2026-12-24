# Andanzas

Diario de planes en pareja con estética pixel art. Apuntáis cada plan (dónde, cuándo, quién vino, qué fue) y vuestra ciudad, dibujada a partir de OpenStreetMap, se va llenando de recuerdos con los personajes que estuvieron.

**https://sirguanaco.github.io/andanzas/**

## Instalarla en el móvil

Es una web instalable (PWA). Abrid la dirección (Safari en iPhone, Chrome en Android) → menú → «Añadir a pantalla de inicio», y entrad siempre desde el icono.

## Probarla en el ordenador

Hace falta Python 3; no hay que instalar ni compilar nada más:

```
python dev/serve.py 5174
```

- http://localhost:5174 → la app real
- http://localhost:5174/?demo → una Andanza de ejemplo ya llena, que no guarda nada
- http://localhost:5174/?demo=vacio → una recién empezada

El modo de ejemplo solo existe en `localhost`.

## Cómo empieza

1. **¿Quién eres?** Nombre y personaje. Se crea una cuenta anónima y un **código personal** de 6 letras y números.
2. **Tu código.** Se lo pasas a tu pareja o escribes el suyo, ponéis la fecha y **Empezar Andanza**.
3. Al otro le llega la invitación: **¡Vamos!**
4. **¿Dónde vivís?** Elige cualquiera de los dos.

## Qué hay

| Pantalla | Qué hace |
| --- | --- |
| Mapa | Vuestra ciudad real en pixel art, con día, noche, estaciones y luces en diciembre. Tocáis y la pareja camina, con las mascotas detrás. Cada sitio tiene su edificio. La niebla se despeja con planes nuevos. |
| + Apuntar | Dónde, cuándo, quién vino, qué fue. Al elegir un sitio real, el motor adivina qué tipo de local es y monta la escena; se puede cambiar con el dado o decorar a mano. |
| Recuerdo | La escena animada, corazones y frase de cada uno, fotos pixeladas, postal para compartir. |
| Casa | Vuestro salón, que se decora. De aquí salen el Taller, los Sellos, el Mundo, «¿Qué hacemos?» y el resumen del año. |
| Taller | Locales y objetos propios: dibujados casilla a casilla, sacados de una foto o copiados y retocados. Se pasan a otra pareja como archivo. |
| Sellos | 46 sellos que se consiguen con planes; cada uno desbloquea un objeto para la casa. |
| Mundo | Mapamundi con las ciudades donde habéis estado. Cada una se puede dibujar como mapa. |
| Diario, Pandilla, Misiones, Ajustes | Recuerdos por meses, personajes y su afinidad, planes por hacer, copia, sonido, privacidad y borrado. |

## El motor de escenas

No usa inteligencia artificial ni en el móvil ni en un servidor. Una escena es una lista de datos: pared, suelo o paisaje, objetos con su posición y colores, huecos para sentarse o estar de pie, momento del día y tiempo. `js/scene/venues.js` tiene 66 recetas de locales con variaciones por semilla (el mismo sitio sale siempre igual), y `js/scene/stage.js` coloca al grupo, lo ordena por profundidad, lo ilumina y lo anima. Lo que creáis en el Taller usa ese mismo formato.

Las fotos se convierten en píxeles dentro del móvil (`js/studio/pixelate.js`): se reducen, se les calcula una paleta corta y el original se descarta.

## Datos y privacidad

Se guarda en **Firebase** (proyecto `andanzas-4549a`, Firestore en Madrid, plan gratuito). Funciona sin conexión y se envía al volver internet.

| Colección | Qué guarda | Quién puede leer / escribir |
| --- | --- | --- |
| `users/{uid}` | tu nombre, aspecto y código | solo tú |
| `codes/{código}` | a quién pertenece cada código | cualquiera puede buscar un código concreto (no listarlos); solo su dueño lo cambia |
| `invites/{id}` | invitaciones | quien invita y quien recibe |
| `andanzas/{id}` y dentro `people`, `places`, `plans`, `stuff`, `photos`, `cities` | la pareja, la casa, la pandilla, los sitios, los planes, las creaciones, las fotos pixeladas y los mapas de viajes | solo los dos miembros |

Las reglas están en `firestore.rules`. La configuración de `js/firebase-config.js` es pública por diseño: lo que protege los datos son esas reglas.

- No hay galería pública, anuncios ni estadísticas.
- La foto original no se envía a ninguna parte.
- Mayores de 14 años.
- En Ajustes se pueden borrar la Andanza y la cuenta.
- La cuenta es anónima y vive en el navegador del móvil: si se borran sus datos o se cambia de móvil, se pierde (la Andanza sigue para el otro).

**Si la app se abre a gente que no conocéis**, quien la publica pasa a ser responsable de esos datos: hacen falta un nombre y un correo de contacto en `js/screens/legal.js`, y conviene que lo revise un profesional.

## Servicios externos y sus límites

- **Nominatim** (búsqueda de sitios y ciudades). Su servidor público tiene una política de uso que esta app debe cumplir: **https://operations.osmfoundation.org/policies/nominatim/**
  - Como mucho **1 petición por segundo en total, sumando a todos los usuarios de la app**.
  - **Prohibido autocompletar** mientras se escribe: solo se busca al pulsar «Ir».
  - **Nada de descargas masivas** ni consultas sistemáticas.
  - Hay que **guardar los resultados** (se guardan 30 días en el móvil) y **citar a OpenStreetMap**.
  - Pueden cortar el acceso sin avisar. La app limita cada móvil por separado, no la suma de todos: vale para unas pocas parejas, pero si crece hay que cambiar de proveedor o montar un servidor propio (`js/map/osm.js`).
- **Overpass API** (datos del mapa): gratuito, para uso moderado. Se consulta una vez por ciudad.
- Datos del mapa © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL. La cita debe seguir visible en el mapa.
- **Google Fonts** (Pixelify Sans y Silkscreen, licencia OFL) y **GitHub Pages** ven la dirección IP de quien entra.

Los dibujos, los números y los sonidos son propios y se generan por código. No añadáis marcas, logotipos ni personajes de otros.

## Estructura

```
index.html, css/app.css, manifest.webmanifest, sw.js, icons/, fonts/
js/main.js, nav.js    arranque y pestañas
js/store.js           estado de la Andanza abierta
js/clean.js           revisa todo lo que entra desde archivos
js/cloud.js           Firebase: cuenta, código, invitaciones, sincronización, borrado
js/album.js           sellos
js/sound.js           efectos y música, sintetizados
js/pixel/             personajes, iconos y objetos, dibujados por código
js/scene/             motor de escenas
js/studio/            taller: editor de locales, dibujo, fotos a píxeles
js/map/               OpenStreetMap → casillas → mapa, caminos y edificios
js/world/             mapamundi
js/screens/           cada pantalla
dev/                  servidor local, datos de ejemplo, páginas de prueba, generador de los números
```

**Al publicar cambios hay que subir la versión de `sw.js`** (`andanzas-v4` → `v5`…): los móviles abren la copia guardada y solo bajan archivos nuevos cuando cambia. Un archivo nuevo va además en su lista. En el ordenador ese modo está apagado; se prueba con `?sw`.

## Próximo

Vincular la cuenta (p. ej. con Google) para no perderla al cambiar de móvil, y avisos cuando la otra persona apunta algo.
