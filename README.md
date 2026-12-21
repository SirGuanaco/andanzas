# Andanzas

Diario de planes en pareja con estética pixel art. Apuntáis cada plan (dónde, cuándo, quién vino, qué fue) y vuestra ciudad, dibujada a partir de OpenStreetMap, se va llenando de recuerdos con los personajes que estuvieron.

## Probarla en el ordenador

Hace falta Python 3 (no hay que instalar nada más ni compilar):

```
python dev/serve.py 5174
```

y abrir http://localhost:5174

## Instalarla en el móvil

La app es una web instalable (PWA). Para usarla en el móvil hay que subir esta carpeta tal cual a cualquier hosting estático con HTTPS (GitHub Pages, Netlify, Cloudflare Pages…). Después, en el móvil: abrir la dirección → menú del navegador → «Añadir a pantalla de inicio».

## Cómo empieza

1. **¿Quién eres?** Tu nombre y tu personaje. La app te crea una cuenta anónima (sin correo ni contraseña) y un **código personal** de 6 letras y números.
2. **Tu código.** Se lo pasas a tu pareja, o escribes el suyo. Al encontrarlo se ven los dos personajes; ponéis la fecha («desde») y pulsáis **Empezar Andanza**.
3. Al otro le llega la invitación al momento. Con **¡Vamos!** se crea la Andanza.
4. **¿Dónde vivís?** Cualquiera de los dos elige la ciudad; al otro se le cierra sola.

Desde ahí, los dos veis y apuntáis los mismos planes, en tiempo real. Una persona puede tener varias Andanzas (Ajustes → Nueva Andanza).

## Qué hay

| Pantalla | Qué hace |
| --- | --- |
| Mapa | Vuestra ciudad en pixel art. En cada sitio salís vosotros dos y hasta dos personas más de las que fueron, con un contador de recuerdos. Niebla que se despeja al apuntar planes en sitios nuevos (% explorado), contador de días juntos, misiones con «!», casa. Zoom con botones, rueda o pellizco. |
| + Apuntar | Cuatro pasos: ¿dónde? (búsqueda, vuestros sitios o elegir en el mapa), ¿cuándo? (fecha y momento del día; si es futura o «algún día» pasa a ser misión), ¿quién vino? (la pandilla, o crear a alguien al vuelo), ¿qué fue? (8 tipos con escena pixel art en vivo, título, corazones y nota). |
| Recuerdo | La escena con quienes fueron, fecha, sitio, corazones y nota. Editar, volver a ir, borrar. |
| Diario | Todos los recuerdos por meses, con filtros por tipo y por persona. |
| Pandilla | La pareja (nombres, aspecto, «juntos desde») y los personajes de vuestra vida con su afinidad (corazones según planes compartidos). Editor de sprites: pelo, colores, piel, gafas, barba, ropa, estampados, mascotas. |
| Misiones | Planes por hacer. «¡Hecho!» los convierte en recuerdo y lo celebra en el mapa. |
| Ajustes | Tu código, tus Andanzas (cambiar entre ellas o empezar otra), mover la casa, cambiar de ciudad, descargar una copia. |

Al abrir la app, si hace un año (o más) de algún plan ese mismo día, aparece un aviso «Hace 1 año hoy».

## Datos

Se guarda en **Firebase** (proyecto `andanzas-4549a`, Firestore en Madrid, plan gratuito Spark). Funciona sin conexión: los cambios se guardan en el móvil y se envían al volver internet.

| Colección | Qué guarda | Quién puede leer / escribir |
| --- | --- | --- |
| `users/{uid}` | tu nombre, aspecto y código | solo tú |
| `codes/{código}` | a quién pertenece cada código | cualquiera puede buscar un código concreto (no listarlos); solo su dueño lo cambia |
| `invites/{id}` | invitaciones a empezar una Andanza | solo quien invita y quien recibe |
| `andanzas/{id}` + `people`, `places`, `plans` | la pareja, la ciudad, la pandilla, los sitios y los planes | solo los dos miembros |

Las reglas están en `firestore.rules` (se publican en la consola de Firebase → Firestore → Reglas). La configuración web de `js/firebase-config.js` es pública por diseño: lo que protege los datos son esas reglas.

**Importante:** la cuenta es anónima y vive en el navegador del móvil. Si se borran los datos del navegador o se cambia de móvil, esa cuenta se pierde (la Andanza sigue ahí para el otro). Instalada como app en la pantalla de inicio no se borra sola.

Servicios externos que usa: Nominatim (búsqueda de sitios y ciudades) y Overpass API (datos del mapa), ambos de OpenStreetMap, gratuitos y con límites de uso razonable. Datos del mapa © colaboradores de OpenStreetMap (ODbL).

## Estructura

```
index.html, css/app.css, manifest.webmanifest, sw.js, icons/
js/main.js            arranque, pestañas
js/store.js           estado de la Andanza abierta y reglas (recuerdos, misiones, afinidad, días juntos)
js/cloud.js           Firebase: cuenta, código, invitaciones, sincronización
js/firebase-config.js configuración web de Firebase
firestore.rules       reglas de acceso a los datos
js/ui.js              utilidades de interfaz (hojas, avisos, diálogos)
js/pixel/             sprites, iconos y escenas, dibujados píxel a píxel por código
js/map/osm.js         OpenStreetMap → cuadrícula de casillas
js/map/render.js      casillas → pixel art, niebla
js/map/view.js        mapa interactivo
js/screens/           cada pantalla
dev/                  servidor local y páginas de prueba
```

## Próximo

Vincular la cuenta (p. ej. con Google) para no perderla al cambiar de móvil, fotos en los recuerdos, sellos, mapa del mundo para los viajes.
