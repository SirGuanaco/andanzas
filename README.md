# Andanzas · v1

Diario de planes en pareja con estética pixel art. Apuntáis cada plan (dónde, cuándo, quién vino, qué fue) y vuestra ciudad, dibujada a partir de OpenStreetMap, se va llenando de recuerdos con los personajes que estuvieron.

## Probarla en el ordenador

Hace falta Python 3 (no hay que instalar nada más ni compilar):

```
python dev/serve.py 5174
```

y abrir http://localhost:5174

## Instalarla en el móvil

La app es una web instalable (PWA). Para usarla en el móvil hay que subir esta carpeta tal cual a cualquier hosting estático con HTTPS (GitHub Pages, Netlify, Cloudflare Pages…). Después, en el móvil: abrir la dirección → menú del navegador → «Añadir a pantalla de inicio».

## Qué hay

| Pantalla | Qué hace |
| --- | --- |
| Mapa | Vuestra ciudad en pixel art. En cada sitio salís vosotros dos y hasta dos personas más de las que fueron, con un contador de recuerdos. Niebla que se despeja al apuntar planes en sitios nuevos (% explorado), contador de días juntos, misiones con «!», casa. Zoom con botones, rueda o pellizco. |
| + Apuntar | Cuatro pasos: ¿dónde? (búsqueda, vuestros sitios o elegir en el mapa), ¿cuándo? (fecha y momento del día; si es futura o «algún día» pasa a ser misión), ¿quién vino? (la pandilla, o crear a alguien al vuelo), ¿qué fue? (8 tipos con escena pixel art en vivo, título, corazones y nota). |
| Recuerdo | La escena con quienes fueron, fecha, sitio, corazones y nota. Editar, volver a ir, borrar. |
| Diario | Todos los recuerdos por meses, con filtros por tipo y por persona. |
| Pandilla | La pareja (nombres, aspecto, «juntos desde») y los personajes de vuestra vida con su afinidad (corazones según planes compartidos). Editor de sprites: pelo, colores, piel, gafas, barba, ropa, estampados, mascotas. |
| Misiones | Planes por hacer. «¡Hecho!» los convierte en recuerdo y lo celebra en el mapa. |
| Ajustes | Mover la casa, cambiar de ciudad, copia de seguridad (descargar / cargar), borrar todo. |

Al abrir la app, si hace un año (o más) de algún plan ese mismo día, aparece un aviso «Hace 1 año hoy».

## Datos

Todo se guarda en el navegador (localStorage), en este dispositivo. Para tener el mismo mapa en los dos móviles, de momento: Ajustes → Descargar copia, y en el otro móvil: «Ya tengo una copia» (o Ajustes → Cargar copia).

Servicios externos que usa: Nominatim (búsqueda de sitios y ciudades) y Overpass API (datos del mapa), ambos de OpenStreetMap, gratuitos y con límites de uso razonable. Datos del mapa © colaboradores de OpenStreetMap (ODbL).

## Estructura

```
index.html, css/app.css, manifest.webmanifest, sw.js, icons/
js/main.js            arranque, pestañas
js/store.js           estado y reglas (recuerdos, misiones, afinidad, días juntos)
js/ui.js              utilidades de interfaz (hojas, avisos, diálogos)
js/pixel/             sprites, iconos y escenas, dibujados píxel a píxel por código
js/map/osm.js         OpenStreetMap → cuadrícula de casillas
js/map/render.js      casillas → pixel art, niebla
js/map/view.js        mapa interactivo
js/screens/           cada pantalla
dev/                  servidor local y páginas de prueba
```

## Próximo (v2)

Mapa compartido en tiempo real entre los dos móviles (necesita un servidor, p. ej. Supabase), fotos en los recuerdos, sellos, mapa del mundo para los viajes.
