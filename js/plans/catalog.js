// The long list of plans. One line each: id | name | place it is drawn as | sign on the map | other ways to say it.
// "~" after the id: it happens at home. The words are compared by their root (see match.js), so there is
// no need for plurals or verb forms. Adding a plan is adding a line; ids are stored, so never change one.
import { VENUES } from '../scene/venues.js';

const LIST = `
# cena
comer|Comer fuera|restaurante|carne|restaurante, comida, almuerzo, almorzar, mesón, bistró, gastronómico, estrella michelin, menú del día, mesa reservada
cenar|Cena|restaurante|velas|cenar, cena romántica, cena fuera, salir a cenar, velada, cita
pizza|Pizza|italiano|pizza|pizzería, napolitana, domino's, telepizza, cuatro quesos
italiano|Italiano|italiano|pasta|pasta, trattoria, espaguetis, lasaña, risotto, ñoquis, osteria
sushi|Sushi|japones|sushi|japonés, maki, nigiri, poke, izakaya, wasabi
ramen|Ramen|japones|ramen|udon, gyozas, fideos, noodles, soba
chino|Chino|chino|farolillo|restaurante chino, dim sum, wok, arroz tres delicias, rollitos, pato pekín, hot pot
coreano|Coreano|japones|barbacoaPlato|kimchi, bibimbap, korean, barbacoa coreana
tailandes|Tailandés|indio|curry|thai, pad thai, vietnamita, pho, asiático
indio|Indio|indio|curry|curry, hindú, tikka masala, naan, pakistaní, nepalí
mexicano|Mexicano|mexicano|tacos|tacos, burritos, nachos, quesadillas, fajitas, cantina, guacamole
burger|Hamburguesa|burger|hamburguesa|hamburguesería, burger, smash, mcdonald's, burger king, goiko, five guys
kebab|Kebab|burger|barbacoaPlato|döner, durum, falafel, shawarma, turco, libanés, árabe
bocata|Bocadillo|burger|patatas|bocata, bocadillo, sándwich, perrito, hot dog, almuerzo popular, esmorzaret, montadito, 100 montaditos
comidarapida|Comida rápida|burger|patatas|patatas fritas, nuggets, kfc, pollo frito, food truck, autoservicio
tapas|Tapas|tapas|tapas|tapear, tapeo, picar, raciones, taberna, tasca, pinchos, pintxos, bravas, picoteo, de cañas y tapas
marisco|Marisco|arroceria|marisco|marisquería, gambas, pulpo, pescado, mejillones, ostras, pescaíto, chiringuito
paella|Paella|arroceria|paella|arroz, arrocería, fideuá, arroz al horno, paellita
asador|Asador|asador|carne|chuletón, carne a la brasa, parrilla, brasa, argentino, sidrería, steak, costillas
barbacoa|Barbacoa|huerto|barbacoa|bbq, asado, parrillada, torrada, chuletas, calçotada, calçots
buffet|Bufé libre|restaurante|ensalada|buffet, todo incluido, all you can eat, wok libre
vegano|Vegetariano|brunch|ensalada|vegano, veggie, ensalada, saludable, healthy
picnic|Picnic|picnic|cesta|merienda en el parque, comer en el campo, manta y tortilla, comer al aire libre
foodtruck|Feria gastronómica|mercado|puesto|street food, food trucks, ruta gastronómica, degustación, cata de quesos, feria de la tapa
cenafamilia|Comida familiar|restaurante|corazon|comida con la familia, comer con mis padres, cena con los suegros, comida de domingo, abuelos, familia, suegros, primos, tíos
cenaamigos|Cena con amigos|tapas|cervezas|cena con la pandilla, cena de grupo, quedada, colegas, reencuentro, cena de clase
cenatrabajo|Cena de empresa|restaurante|vino|comida de trabajo, cena del trabajo, compañeros, empresa, afterwork
# cafe
cafe|Café|cafe|cafe|cafetería, tomar café, un cafelito, starbucks, capuchino, coffee, ponerse al día
desayuno|Desayuno|brunch|desayuno|desayunar, tostadas, desayuno fuera, zumo
brunch|Brunch|brunch|tortitas|tortitas, pancakes, huevos benedictinos, aguacate
merienda|Merienda|pasteleria|tarta|merendar, tarta, pastel, bollos, dulces, pastelería, crepes, gofres, donuts
churros|Chocolate con churros|cafe|churros|churros, porras, chocolate caliente, buñuelos, chocolatería
helado|Helado|heladeria|helados|heladería, helados, granizado, horchata, fartons, frozen yogurt
te|Té|te|te|tetería, infusión, bubble tea, matcha, té moruno, cachimba, shisha
gatos|Café de gatos|cafe|gatoLocal|cat café, gatoteca, café con gatos
# copas
bar|Bar|bar|cervezas|cerveza, cañas, cañita, birra, pub, tomar algo, vermut, tomar unas, irlandés, unas cervezas
copas|Copas|cocteleria|cocteles|cóctel, coctelería, gin tonic, mojito, copichuela, salir de copas, chupitos
vino|Vinos|vinoteca|vino|cata de vinos, vinoteca, bodega, ruta del vino, enoturismo, viñedo, tinto
terraza|Terraza|terraza|sombrilla|terraceo, rooftop, azotea, al sol, tardeo
cerveceria|Cata de cerveza|bar|cervezas|cervecería, artesana, craft beer, fábrica de cerveza, oktoberfest
discoteca|Discoteca|discoteca|disco|salir de fiesta, fiesta, club, bailar toda la noche, salir por la noche, perreo, discoteca, rave, after, de marcha
botellon|Botellón|plaza|altavoz|litros, botelleo, beber en la calle
barjuegos|Bar de juegos|juegos|dados|board game café, café de juegos, quiz, trivial, pub quiz, dardos
# cine
cine|Cine|cine|palomitas|película, peli, estreno, palomitas, cinesa, yelmo, kinepolis, imax, ver una película
cineverano|Cine de verano|festival|tele|autocine, cine al aire libre, cine en la playa
festivalcine|Festival de cine|teatro|pantalla|cortometrajes, cortos, premiere, filmoteca, documental
plató|Plató de tele|teatro|tele|ir de público, programa de televisión, rodaje, grabación
# cultura
museo|Museo|museo|retrato|museos, galería, exposición, cuadros, prado, arte, bellas artes, guggenheim
exposicion|Exposición|museo|abstracto|expo, exposición inmersiva, muestra, fotografía expuesta, arte moderno, ivam
teatro|Teatro|teatro|telonS|obra de teatro, obra, función, microteatro, escenario
musical|Musical|teatro|i:musica|el rey león, broadway, ópera musical
opera|Ópera|teatro|arana|zarzuela, liceu, palau
ballet|Danza|teatro|corazon|ballet, espectáculo de danza, flamenco, tablao
monologo|Monólogo|jazz|micro|comedia, stand up, humorista, club de la comedia, cómico, improvisación, risas
circo|Circo|feria|globos|circo del sol, payasos, acróbatas, trapecistas
magia|Magia|teatro|dados|mago, ilusionismo, hipnosis, trucos
ciencias|Museo de ciencias|ciencias|dino|dinosaurios, ciencia, planetario, ciudad de las artes, hemisférico
acuario|Acuario|acuario|pesera|oceanográfico, peces, tiburones, delfines, oceanogràfic
biblioteca|Biblioteca|biblioteca|estanteria|estudiar en la biblioteca, sala de estudio, préstamo
charla|Charla|teatro|micro|conferencia, congreso, ponencia, coloquio, debate, mesa redonda, presentación de libro, firma de libros
monumento|Monumentos|castillo|columna|visita guiada, ruinas, patrimonio, casco histórico, free tour, monumento, palacio, alcázar, alhambra
castillo|Castillo|castillo|castillo|fortaleza, muralla, torre medieval, medieval
iglesia|Iglesia|iglesia|campana|catedral, misa, ermita, monasterio, templo, sagrada familia, basílica
arquitectura|Ruta de arquitectura|ciudad|camaraF|edificios, gaudí, arte urbano, grafitis, murales, street art
recital|Recital de poesía|jazz|libros|poesía, micro abierto, open mic, lectura
clublectura|Club de lectura|biblioteca|libros|libro del mes, comentar un libro
# musica
concierto|Concierto|concierto|guitarraP|directo, gira, banda, música en directo, grupo, cantante, sala, bolo, wizink
festival|Festival|festival|altavoz|festi, primavera sound, mad cool, viña rock, arenal, macrofestival, fib, benicassim, medusa
karaoke|Karaoke|karaoke|micro|cantar, sing star
jazz|Jazz|jazz|i:musica|blues, jam session, saxofón, soul, swing
orquesta|Música clásica|teatro|i:musica|orquesta, sinfónica, auditorio, clásica, violín, candlelight, coro
tocar|Tocar música|jazz|bateria|ensayo, ensayar, tocar la guitarra, piano, clase de guitarra, clase de música, componer, instrumento
baile|Clase de baile|baile|corazon|bailar, salsa, bachata, tango, clases de baile, zumba, swing, lindy hop, coreografía
vinilos|Tienda de discos|tienda|tocadiscos|vinilos, discos, tocadiscos
dj|Sesión de DJ|discoteca|disco|techno, electrónica, reggaeton, dj
# naturaleza
montana|Montaña|montana|pino|monte, sierra, cima, pico, subir a la montaña, cumbre, pirineos, picos de europa, ascensión
senderismo|Senderismo|bosque|senal|ruta, caminata, trekking, hiking, sendero, excursión, barranco, ruta de senderismo, andar por el monte
paseo|Paseo|parque|banco|caminar, pasear, andar, dar una vuelta, dar un paseo, callejear, pasear de la mano, vuelta
parque|Parque|parque|arbol|jardín, tumbarse en el césped, retiro, columpios, río, césped, turia
playa|Playa|playa|sombrilla|arena, mar, cala, costa, bañarse en el mar, tomar el sol, malvarrosa, chapuzón
bosque|Bosque|bosque|pino|hayedo, pinar, árboles, selva, naturaleza
lago|Lago|lago|barca|río, pantano, embalse, laguna, albufera, barca de remos, poza, bañarse en el río
cascada|Cascada|lago|roca|salto de agua, cataratas, pozas, fuente natural
camping|Camping|camping|tienda|acampar, acampada, tienda de campaña, vivac, glamping, bungalow, fogata
nieve|Nieve|nieve|munecoNieve|muñeco de nieve, nevada, trineo, raquetas de nieve, guerra de bolas, nevar
mirador|Mirador|mirador|telescopio|vistas, vistas de la ciudad, faro, acantilado
atardecer|Atardecer|mirador|banco|puesta de sol, ver el atardecer, sunset, ocaso, hora dorada
amanecer|Amanecer|playa|palmera|salida del sol, ver amanecer, madrugar, sunrise
estrellas|Ver estrellas|estrellas|telescopio|lluvia de estrellas, perseidas, astronomía, constelaciones, telescopio, eclipse, luna llena, vía láctea
campo|Campo|campo|girasol|pueblo, girasoles, lavanda, almendros en flor, cerezos, campo de flores, casa de campo
cueva|Cuevas|montana|roca|cueva, gruta, espeleología, coves
jardinbot|Jardín botánico|huerto|cactus|botánico, invernadero, orquídeas, plantas
huerto|Huerto|huerto|huerta|plantar, sembrar, regar, jardinería, cosechar, tomates, plantar un árbol
frutas|Coger fruta|huerto|calabaza|recoger naranjas, fresas, cerezas, calabazas, vendimia, aceitunas, moras
setas|Setas|bosque|seta|buscar setas, níscalos, micología, recoger setas
zoo|Zoo|zoo|jirafa|zoológico, bioparc, animales, safari, jirafas, leones, faunia
granja|Granja|zoo|caballo|granja escuela, vacas, ovejas, gallinas, burros, cabras
caballo|Montar a caballo|caballos|caballo|caballos, hípica, equitación, paseo a caballo
perros|Pasear al perro|perros|perroLocal|perro, perros, parque canino, sacar al perro, mascota, cachorro, adoptar
aves|Ver pájaros|lago|gaviota|aves, ornitología, flamencos, prismáticos
pescar|Pescar|lago|cania|pesca, caña, pescado en el puerto
cometa|Volar cometas|playa|cometa|cometa, volar una cometa, dron
fotos|Sesión de fotos|parque|camaraF|fotografía, hacer fotos, fotos, book, polaroid, reportaje, analógica
lluvia|Pasear bajo la lluvia|ciudad|farola|lluvia, paraguas, tormenta, charcos
hoguera|Hoguera|camping|hoguera|fuego, san juan, nubes de azúcar, saltar la hoguera
limpieza|Limpiar la playa|playa|cesta|recoger basura, medio ambiente, plogging, reforestar
# viaje
viaje|Viaje|ciudad|maletas|viajar, vacaciones, escapada, turismo, viaje de novios, luna de miel, viaje juntos
escapada|Escapada de finde|hotel|maletas|fin de semana, finde, puente, casa rural, escapadita, finde fuera
rural|Casa rural|asador|chimenea|cabaña, casita, refugio, casa del pueblo, airbnb, alojamiento rural
hotel|Hotel|hotel|cama|noche de hotel, hostal, parador, suite, jacuzzi, resort, albergue
turismo|Visitar una ciudad|ciudad|mapaP|conocer una ciudad, turistear, city break, hacer turismo, roma, parís, lisboa, londres, madrid, barcelona, sevilla, granada
pueblo|Visitar un pueblo|plaza|fuente|pueblo bonito, pueblo con encanto, aldea, villa, fiestas del pueblo
avion|Vuelo|aeropuerto|avion|avión, volar, aeropuerto, embarque, ryanair, vueling, despegar
tren|Viaje en tren|estacion|tren|ave, renfe, estación, interrail, cercanías, metro, ouigo
coche|Ruta en coche|carretera|coche|road trip, carretera, coche, conducir, viaje por carretera, blablacar, autocaravana, furgoneta, camper, moto
barco|Barco|barco|velero|velero, crucero, ferry, catamarán, navegar, yate, excursión en barco, góndola, tabarca
puerto|Puerto|puerto|velero|paseo por el puerto, marina, muelle, lonja
isla|Isla|playa|palmera|mallorca, ibiza, menorca, formentera, canarias, tenerife, archipiélago
desierto|Desierto|desierto|cactus|dunas, camello, marruecos, sáhara, tabernas
globo|Globo aerostático|globo|globoA|globo, viaje en globo, capadocia
extranjero|Otro país|aeropuerto|brujula|extranjero, erasmus, japón, italia, portugal, francia, nueva york, internacional, tokio
mochilero|De mochila|estacion|brujula|mochilero, camino de santiago, hostel, interraíl
visita|Ir de visita|estacion|corazon|visitar a alguien, ir a verte, a distancia, venir a verme, reencontrarnos, recoger en la estación
# casa
pelicasa~|Peli en casa|salon|tele|película en casa, netflix, manta y peli, sofá y manta, maratón de películas, disney, hbo, palomitas en casa
serie~|Ver una serie|salon|tele|serie, series, capítulo, maratón, episodio, anime, temporada
cocinar~|Cocinar juntos|cocinar|cocina|cocinar, receta, hacer la cena, cocinitas, masterchef, hacer pizza casera, hacer sushi, preparar la comida
reposteria~|Hornear|cocinar|tarta|hacer un pastel, galletas, bizcocho, repostería, hacer pan, hornear, hacer una tarta, cupcakes
cenacasa~|Cena en casa|cocinar|velas|cenar en casa, cena casera, cena a la luz de las velas en casa, fondue, raclette
delivery~|Pedir a domicilio|salon|pizza|glovo, just eat, uber eats, pedir comida, a domicilio
videojuegos~|Videojuegos|videojuegos|mandoG|jugar a la play, consola, playstation, nintendo, switch, xbox, mario kart, viciada, pokémon, minecraft, fifa, zelda, steam, gaming, jugar online
juegosmesa~|Juegos de mesa|juegos|dados|catan, parchís, monopoly, cartas, uno, trivial, ajedrez, rol, dungeons, juego de mesa, virus, jungle speed, carcassonne
puzzle~|Puzle|juegos|cuadro|puzzle, rompecabezas, lego, maqueta, construir
leer~|Leer un libro|salon|libros|leer, leyendo, lectura, libro, novela, cómic, manga, leer juntos
siesta~|Siesta|dormitorio|cama|dormir, dormir juntos, echarse la siesta, descansar, pijama, abrazos, mimos, vaguear, cucharita, día de cama
sofa~|Tarde de sofá|salon|sofa|sofá, manta, no hacer nada, quedarse en casa, relax en casa, chill
invitados~|Invitar a casa|juegos|cervezas|invitados, amigos en casa, vienen a casa, anfitrión
pijamada~|Fiesta de pijamas|dormitorio|cojin|pijamas, dormir en casa de, noche de chicas
partido~|Ver el partido|salon|balon|ver el fútbol, partido por la tele, champions en casa, mundial, eurocopa, ver la fórmula 1
eurovision~|Ver una gala|salon|corazon|eurovisión, óscar, goya, operación triunfo, gala, campanadas
estudiar~|Estudiar juntos|estudio|portatil|estudiar, exámenes, deberes, tfg, apuntes, oposición, trabajar juntos, teletrabajo, estudiar en casa
limpiar~|Limpieza|mudanza|cajas|limpiar, ordenar, poner orden, colada, planchar, marie kondo
mudanza~|Mudanza|mudanza|cajas|mudarse, piso nuevo, casa nueva, irse a vivir juntos, buscar piso, hipoteca, llaves del piso
bricolaje~|Bricolaje|mudanza|caja|montar muebles, muebles de ikea, pintar la casa, reforma, arreglar, decorar la casa
nevera~|Desayuno en la cama|dormitorio|desayuno|desayunar en la cama, café en la cama
charlar~|Hablar hasta tarde|salon|cafe|hablar, charlar, conversación, contarse la vida, llamada, videollamada, noche en vela
mascota~|Adoptar mascota|salon|gatoLocal|gatito, gato, cachorro en casa, nuevo miembro, adoptar un perro
musica~|Escuchar música|salon|tocadiscos|poner música, playlist, vinilo en casa, escuchar un disco
terrazacasa~|Balcón|terraza|macetita|balcón, terraza de casa, tomar el aire
# deporte
futbol|Partido de fútbol|estadio|balon|fútbol, estadio, mestalla, bernabéu, camp nou, liga, champions, partido, ir al fútbol, valencia, levante, real madrid, atleti, barça, betis, sevilla fc
baloncesto|Baloncesto|estadio|canasta|basket, nba, tiros a canasta, pabellón
jugarfutbol|Jugar al fútbol|estadio|porteria|pachanga, futbito, fútbol sala, fútbol 7
padel|Pádel|tenis|trofeo|pádel, jugar al pádel, pista de pádel, pala
tenis|Tenis|tenis|trofeo|raqueta, tenis de mesa, ping pong, bádminton, wimbledon, squash
voley|Vóley playa|playa|balon|vóley, voleibol, palas, voleyplaya
gimnasio|Gimnasio|gimnasio|pesas|gym, gimnasio, entrenar, pesas, crossfit, pierna, spinning, máquinas
correr|Correr|parque|senal|running, salir a correr, carrera popular, maratón deportiva, 10k, media maratón, trotar, footing
bici|Bici|bici|bici|bicicleta, ciclismo, pedalear, mtb, ruta en bici, tándem, montar en bici, valenbisi
piscina|Piscina|piscina|tumbona|nadar, natación, piscina municipal, largos, waterpolo, darse un baño
aquapark|Parque acuático|piscina|sombrilla|toboganes, aquapark, aqualandia, aquópolis
surf|Surf|surf|surf|olas, paddle surf, bodyboard, windsurf, kitesurf, sup
kayak|Kayak|lago|barca|piragua, canoa, rafting, remar, descenso del río
buceo|Buceo|surf|pesera|snorkel, submarinismo, bucear, gafas de bucear, corales
esqui|Esquí|esqui|esquis|esquiar, snowboard, snow, baqueira, sierra nevada, formigal, pistas, forfait
patinaje|Patinaje sobre hielo|hielo|patin|patinar, pista de hielo, patines, hielo
patines|Patinar|parque|patin|patines en línea, skate, monopatín, longboard, roller
escalada|Escalada|escalada|roca|escalar, rocódromo, boulder, búlder, vía ferrata, barranquismo
yoga|Yoga|yoga|esterilla|pilates, estiramientos, yoga en la playa, acroyoga
golf|Golf|golf|hoyo|minigolf, mini golf, campo de golf
boxeo|Boxeo|gimnasio|trofeo|kick boxing, artes marciales, judo, karate, defensa personal, mma, combate
carrera|Carreras|karts|trofeo|motogp, fórmula 1, circuito, moto gp, rally, cheste
paracaidas|Paracaidismo|globo|avion|paracaídas, puenting, parapente, ala delta, salto, tirolina, adrenalina
multiaventura|Parque de aventuras|bosque|cesta|multiaventura, tirolinas, árboles, paintball, gotcha, airsoft
patinete|Patinete|ciudad|patinete|patinete eléctrico, segway, scooter
deportever|Ver deporte|estadio|trofeo|torneo, competición, campeonato, final, balonmano, rugby
# juego
bolos|Bolos|bolera|bolos|bolera, pleno, strike, jugar a los bolos, bowling
billar|Billar|billar|billar|pool, jugar al billar
arcade|Recreativos|arcade|arcade|máquinas recreativas, salón de juegos, arcade, pinball, futbolín, máquina de peluches, realidad virtual
escape|Escape room|escape|candado|escape, sala de escape, scape room, enigma, acertijos, hall escape, casa del terror
karts|Karts|karts|kart|karting, coches de choque
lasertag|Láser tag|arcade|trofeo|laser tag, pistolas láser
casino|Casino|bar|dados|bingo, póker, ruleta, apuestas, blackjack
tesoro|Búsqueda del tesoro|bosque|mapaP|gymkana, pistas, geocaching, juego de pistas, pokémon go
camaelastica|Camas elásticas|gimnasio|balon|trampolines, urban planet, jump, saltar
rol|Partida de rol|juegos|dados|dragones y mazmorras, d&d, dungeon master, warhammer, magic
# crear
ceramica|Cerámica|ceramica|torno|alfarería, barro, torno, taller de cerámica, pintar cerámica, arcilla, taza, modelar
pintar|Pintar|pintura|caballete|pintura, acuarela, lienzo, clase de pintura, art and wine, óleo, pintar cuadros
dibujar|Dibujar|pintura|paleta|dibujo, retrato, bocetos, colorear, mandalas, urban sketching
tejer|Tejer|manualidades|ovillo|ganchillo, crochet, punto, lana, coser, costura, bordar, amigurumi
manualidades|Manualidades|manualidades|tijeras|scrapbook, diy, álbum de fotos, collage, papel, origami, abalorios, pulseras, velas, jabones, macramé
clasecocina|Clase de cocina|cocinar|chefS|curso de cocina, taller de cocina, showcooking, clase de sushi
joyeria|Taller de joyería|manualidades|corazon|hacer anillos, anillos, joyas, plata
carpinteria|Carpintería|manualidades|caja|madera, tallar, restaurar muebles, soldar
taller|Taller|manualidades|taller2|curso, workshop, aprender algo, clase
escribir|Escribir|estudio|libros|diario, escribir cartas, carta, poema, relato, escritura
video|Grabar un vídeo|estudio|camaraF|vlog, tiktok, youtube, podcast, streaming, corto, grabar
programar|Crear un juego|estudio|portatil|programar, hackathon, game jam, código, videojuego propio
idiomas|Aprender idiomas|estudio|libros|inglés, clase de idiomas, intercambio de idiomas, francés, japonés clase
tatuaje|Tatuaje|peluqueria|corazon|tatuarse, tattoo, piercing, tatuajes a juego
# relax
spa|Spa|spa|camilla|balneario, termas, aguas termales, circuito termal, hammam, baños árabes, sauna, jacuzzi
masaje|Masaje|spa|camilla|masajes, masaje en pareja, fisio, masajista
banera~|Baño de espuma|bano|banera|bañera, baño relajante, burbujas, sales de baño
mascarilla~|Noche de mascarillas|bano|espejo|mascarilla, skincare, cuidarse, autocuidado, belleza
peluqueria|Peluquería|peluqueria|tijeras|corte de pelo, barbería, teñirse, cambio de look, peluquero
manicura|Manicura|peluqueria|paleta|uñas, pedicura, maquillaje, estética, pestañas
meditar|Meditar|yoga|velas|meditación, mindfulness, respirar, retiro, desconectar
solo|Día para mí|cafe|corazon|tiempo a solas, a mi aire, yo solo, yo sola, desconexión, día libre
# fiesta
cumple|Cumpleaños|cumple|tarta|cumple, cumpleaños, soplar velas, felicitar, tarta de cumpleaños, fiesta de cumpleaños
sorpresa|Fiesta sorpresa|cumple|regalo|sorpresa, despedida, bienvenida, fiesta sorpresa
aniversario|Aniversario|restaurante|corazon|mesiversario, un año juntos, celebrar, primer aniversario, hacemos años
sanvalentin|San Valentín|restaurante|corazon|día de los enamorados, 14 de febrero, san valentín, sant jordi, rosa
primeracita|Primera cita|cafe|flores|primera vez, conocernos, nos conocimos, primer beso, el día que
pedida|Pedida de mano|mirador|arco|pedir matrimonio, compromiso, anillo, me caso, prometidos
boda|Boda|boda|arco|casarse, casamiento, bodorrio, enlace, novios, nos casamos, banquete
bautizo|Bautizo o comunión|iglesia|campana|bautizo, comunión, confirmación
babyshower|Bebé en camino|cumple|globos|baby shower, embarazo, bebé, nacimiento, ecografía, revelación de sexo
graduacion|Graduación|teatro|trofeo|orla, graduarse, fin de carrera, terminar la carrera, título, selectividad, fin de curso
navidad|Navidad|navidad|abeto|nochebuena, papá noel, villancicos, decorar el árbol, árbol de navidad, belén, comida de navidad
luces|Luces de Navidad|ciudad|abeto|alumbrado, ver las luces, luces, encendido
mercadillonav|Mercado navideño|mercado|puesto|mercadillo navideño, puestos de navidad
nochevieja|Nochevieja|cumple|disco|año nuevo, fin de año, uvas, cotillón, campanadas
reyes|Reyes Magos|navidad|regalo|roscón, cabalgata, reyes, amigo invisible, regalos
halloween|Halloween|bar|calabaza|disfraces, truco o trato, terror, casa encantada, zombies
carnaval|Carnaval|feria|globos|disfraz, comparsa, chirigota, cádiz, fiesta de disfraces, cosplay
fallas|Fallas|feria|hoguera|mascletà, mascleta, cremà, ofrenda, falla, nit del foc, ninot
fuegos|Fuegos artificiales|mirador|globos|castillo de fuegos, pirotecnia, petardos, fuegos
feria|Feria|feria|carrusel|noria, atracciones, algodón de azúcar, tómbola, casetas, feria de abril, coches de choque
parqueatracciones|Parque de atracciones|feria|noria|portaventura, warner, disneyland, montaña rusa, terra mítica, tibidabo, parque temático, tivoli
fiestaspueblo|Fiestas del pueblo|feria|puesto|verbena, orquesta de pueblo, peñas, fiestas patronales, charanga, san fermín, romería, moros y cristianos
semanasanta|Semana Santa|iglesia|velas|procesión, pascua, mona de pascua, torrijas
orgullo|Orgullo|plaza|corazon|pride, manifestación, manifa, desfile
despedida|Despedida de soltero|discoteca|globos|despedida de soltera, despedida
fiestacasa~|Fiesta en casa|cumple|altavoz|guateque, fiestón, house party, montar una fiesta
# compras
compras|Ir de compras|tienda|bolsas|comprar, tiendas, shopping, centro comercial, ropa, zara, primark, rebajas, probarse ropa, outlet, zapatos
super|Hacer la compra|super|carrito|supermercado, mercadona, compra semanal, lidl, consum, carrefour, comprar comida
mercado|Mercado|mercado|puesto|mercado central, puestos, fruta, plaza de abastos, bio
rastro|Rastro|mercado|jarron|mercadillo, antigüedades, segunda mano, vintage, flea market, rastrillo, wallapop, humana
ikea|Muebles|super|sillon|ikea, comprar muebles, sofá nuevo, leroy merlin, decoración
libreria|Librería|libreria|libros|comprar libros, librerías, feria del libro, cómics, manga, fnac, casa del libro
floristeria|Flores|floristeria|flores|floristería, ramo, comprar flores, regalar flores, vivero, comprar plantas
regalo|Comprar un regalo|tienda|regalo|regalo, regalar, detalle, buscar regalo
tecnologia|Tecnología|tienda|portatil|móvil nuevo, ordenador, mediamarkt, apple store, comprar un juego, game
coche2|Comprar coche|tienda|coche|coche nuevo, concesionario, carnet de conducir, autoescuela, comprar una moto
# cultura
voluntariado|Voluntariado|plaza|corazon|ayudar, protectora de animales, banco de alimentos, solidario, donar sangre, ong
medico|Médico|spa|cruz|hospital, acompañar al médico, urgencias, dentista, operación, vacuna, revisión
tramites|Papeleo|estudio|portatil|trámites, dni, pasaporte, banco, empadronarse, entrevista, notario
trabajo|Trabajo|estudio|portatil|primer día de trabajo, nuevo trabajo, ascenso, oficina, reunión, coworking
clase|Clase|biblioteca|pizarra|universidad, uni, facultad, colegio, instituto, examen, academia
votar|Ir a votar|plaza|caja|elecciones, votar, urna
`;

// Signs that are not an object of the catalogue: an icon instead.
const SIGN = { telonS: 'i:cine', chefS: 'cocina', taller2: 'i:taller', pantalla: 'i:cine', pesera: 'i:lluvia', arana: 'velas' };
const plainId = (s) => s.normalize('NFD').replace(/[^a-z0-9]/g, '');

export const KINDS = {};
let type = 'cena';
for (const line of LIST.trim().split('\n')) {
  if (line[0] === '#') { type = line.slice(2).trim(); continue; }
  const [id0, name, venue, sign, words] = line.split('|'), home = id0.endsWith('~'), id = plainId(id0);
  KINDS[id] = { id, name, type, venue: VENUES[venue] ? venue : 'plaza', sign: SIGN[sign] || sign, home, words: words.split(',').map((w) => w.trim()).filter(Boolean) };
}
export const kindsOf = (t) => Object.values(KINDS).filter((k) => k.type === t);

// Plans written before the list existed: the plain plan of their place.
const BY_VENUE = { restaurante: 'cenar', bar: 'bar', cocteleria: 'copas', salon: 'pelicasa', cocinar: 'cocinar', ciudad: 'turismo', parque: 'parque', feria: 'feria', tienda: 'compras', museo: 'museo', plaza: 'pueblo', estadio: 'futbol', playa: 'playa', lago: 'lago', bosque: 'bosque', juegos: 'juegosmesa', cumple: 'cumple', cafe: 'cafe', castillo: 'castillo', jazz: 'jazz', camping: 'camping', hotel: 'hotel', gimnasio: 'gimnasio', mirador: 'mirador', brunch: 'brunch', discoteca: 'discoteca', aeropuerto: 'avion', estacion: 'tren', mercado: 'mercado', piscina: 'piscina', tenis: 'padel', teatro: 'teatro', biblioteca: 'biblioteca', burger: 'burger', concierto: 'concierto', arroceria: 'paella', boda: 'boda', navidad: 'navidad', montana: 'montana', campo: 'campo', tapas: 'tapas', italiano: 'italiano', japones: 'sushi' };
export const kindForVenue = (v) => KINDS[BY_VENUE[v]] || Object.values(KINDS).find((k) => k.venue === v) || null;
export const kindOf = (p) => KINDS[p?.kind] || kindForVenue(p?.venue) || null;
