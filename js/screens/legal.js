// Privacy and credits, in plain words.
import { h, openSheet } from '../ui.js';
import { NOMINATIM_POLICY } from '../map/osm.js';

const a = (href, t) => h('a', { href, target: '_blank', rel: 'noopener' }, t);
const part = (t, ...c) => h('section', h('h3', null, t), ...c.map((x) => h('p', null, x)));

export function openLegal() {
  return openSheet({
    title: 'Privacidad', className: 'legal',
    render: () => [
      part('Edad', 'Andanzas es para mayores de 14 años.'),
      part('Qué se guarda', 'Tu nombre, tu personaje, tu código y lo que apuntáis: planes, sitios con su posición, fechas, notas, corazones, personajes, creaciones, mapas y fotos ya convertidas en píxeles.', 'La cuenta es anónima: no se pide correo, teléfono ni contraseña. No hay anuncios, ni estadísticas de uso, ni seguimiento.'),
      part('Quién lo ve', 'Solo las dos personas de la Andanza. Quien tenga tu código puede ver tu nombre y tu personaje para poder invitarte.', 'No hay galería pública. Una creación solo sale de aquí si compartes su archivo.'),
      part('Dónde', ['En una base de datos de Google (Firebase) situada en Madrid, y una copia en tu móvil para que funcione sin conexión.'], 'El tipo de letra se descarga de Google Fonts y la web está alojada en GitHub: ambos ven la dirección IP, como cualquier página que visitas.'),
      part('Fotos', 'La foto se convierte en píxeles dentro del móvil y el original no se envía a ninguna parte.', 'Sube solo imágenes tuyas o con permiso. Si sale otra persona, pídeselo antes. No uses marcas, logotipos ni personajes de otros en lo que compartas.'),
      part('Tu pandilla', 'Apuntas a gente real: usa solo lo que les parecería bien. Un apodo basta.'),
      part('Borrar', 'En Ajustes puedes borrar la Andanza entera o tu cuenta. No se puede recuperar. De la Andanza solo queda una ficha vacía que impide reabrirla. También puedes descargar una copia de todo.'),
      part('Mapas y búsqueda', ['Los mapas se dibujan con datos de ', a('https://www.openstreetmap.org/copyright', '© colaboradores de OpenStreetMap'), ' (licencia ODbL).'],
        ['Al buscar un sitio, el texto o el punto del mapa se envía a Nominatim, el buscador gratuito de OpenStreetMap. Su ', a(NOMINATIM_POLICY, 'política de uso'), ' permite como mucho una búsqueda por segundo entre todos los usuarios de la app, no permite autocompletar mientras se escribe ni descargas masivas, y pide guardar los resultados. Por eso hay que pulsar «Ir» y a veces tarda un poco.']),
      part('Arte y sonido', 'Los dibujos, los escenarios y la música son originales y los genera la propia app. No usa inteligencia artificial.'),
      part('Contacto', [a('https://github.com/SirGuanaco/andanzas/issues', 'github.com/SirGuanaco/andanzas')]),
    ],
  });
}
