// The world is a grid of tiles, one character each. It is invented: nobody's real map.
export const T = { GRASS: 0, PARK: 1, FOREST: 2, WATER: 3, SAND: 4, ROAD: 5, PATH: 6, PLAZA: 7, BUILDING: 8, PITCH: 9, FARM: 10, BRIDGE: 11, MEADOW: 12, CITY: 13, ROCK: 15, SNOW: 16, DUNE: 17 };
export const GW = 96, GH = 116;
export const encode = (arr) => { let s = ''; for (const v of arr) s += String.fromCharCode(48 + v); return s; };
export const decode = (s) => { const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) - 48; return a; };
export const OK_ROW = /^[0-9:;<=?@A]+$/;

// Brushes of the editor, in order.
export const BRUSHES = [
  [T.GRASS, 'Hierba'], [T.MEADOW, 'Flores'], [T.PARK, 'Parque'], [T.FOREST, 'Bosque'], [T.WATER, 'Agua'], [T.SAND, 'Arena'], [T.ROCK, 'Montaña'], [T.SNOW, 'Nieve'],
  [T.DUNE, 'Desierto'], [T.PATH, 'Camino'], [T.ROAD, 'Calle'], [T.PLAZA, 'Plaza'], [T.CITY, 'Acera'], [T.BUILDING, 'Casas'], [T.FARM, 'Huerto'], [T.PITCH, 'Césped'],
];
// Things to put on the map: objects of the scenes that fit.
export const THINGS = ['arbol', 'cerezo', 'pino', 'palmera', 'arbusto', 'flores', 'girasol', 'cactus', 'seta', 'calabaza', 'huerta', 'abeto', 'roca', 'tronco', 'banco', 'farola', 'fuente', 'senal', 'valla', 'columpio', 'hoguera', 'tienda', 'sombrilla', 'toalla', 'castillo', 'barca', 'velero', 'coche', 'bici', 'puesto', 'noria', 'carrusel', 'globoA', 'escultura', 'columna', 'munecoNieve', 'caballo', 'jirafa', 'patos', 'gaviota', 'perroLocal', 'gatoLocal', 'corazon', 'globos', 'arco', 'dino'];
