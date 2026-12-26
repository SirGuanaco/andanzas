// The score. Every tune is original. Melodies: note:length in eighths, bars split by |, "-" is a rest.
// Chords: one per bar, or two with a comma. Sections say who plays the melody and with what behind.
//   lead/chords/bass: [instrument, volume, style]   drums: 16ths of a bar (x strong, o soft)
const WALTZ = 6;
export const SONGS = {
  portada: { name: 'En camino', bpm: 112, echo: 0.2,
    mel: {
      a: 'a4:3 d5 f#5:3 e5 | e5:2 c#5:2 a4:3 b4 | d5:3 f#5 b5:3 a5 | a5:2 g5 f#5 g5:4 | f#5:3 a5 d6:3 c#6 | b5:2 a5 g5 b5:3 a5 | g5:2 f#5:2 e5:2 d5:2 | e5:6 -:2',
      b: 'f#5:2 b5:2 d6:3 c#6 | c#6:2 a5:2 f#5:4 | g5:2 b5:2 d6:3 b5 | a5:6 f#5 a5 | b5:3 a5 g5:2 e5:2 | c#5:2 e5:2 a5:4 | b5:3 d6 b5:2 g5:2 | a5:8' },
    ch: { a: 'D A/C# Bm7 G D/F# G Em7 A', b: 'Bm F#m7 G D Em7 A/C# G Asus4,A' },
    parts: [
      { m: 'a', lead: ['flute', 0.5], chords: ['harp', 0.3, 'arp16'], pad: ['strings', 0.13], bass: ['bass', 0.4, 'hold'], drums: { shaker: 'o.o.o.o.o.o.o.o.' } },
      { m: 'a', lead: ['brass', 0.42], harm: ['strings', 0.2], chords: ['harp', 0.24, 'arp16'], pad: ['strings', 0.15], bass: ['bass', 0.45, 'march'], drums: { kick: 'x.......x.o.....', snare: '....x.......x..o', hat: 'o.o.o.o.o.o.o.o.' } },
      { m: 'b', lead: ['strings', 0.42], harm: ['brass', 0.2], chords: ['piano', 0.24, 'arp8'], pad: ['choir', 0.12], bass: ['bass', 0.45, 'march'], drums: { kick: 'x.......x.o.....', snare: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', tamb: '....o.......o...' } }] },

  mapa: { name: 'Calle arriba', bpm: 126, echo: 0.14,
    mel: {
      a: 'c5 f5 a5:2 g5 f5 g5:2 | e5 g5 c6:3 a5 g5:2 | f5 a5 d6:2 c6 a5 f5:2 | g5 f5 d5:2 f5:4 | c5 f5 a5:2 c6 a5 f5:2 | d6:2 c6 a#5 a5:2 f5:2 | g5 a5 a#5:2 a5 g5 d5:2 | e5:3 g5 c5:4',
      c: 'c5 f5 a5:2 g5 f5 g5:2 | e5 g5 c6:3 a5 g5:2 | f5 a5 d6:2 c6 a5 f5:2 | g5 f5 d5:2 f5:4 | c5 f5 a5:2 c6 a5 f5:2 | d6:2 c6 a#5 a5:2 f5:2 | g5 a5 a#5:2 g5 e5 g5:2 | f5:4 -:4',
      b: 'd6:3 c6 a#5:2 f5:2 | e5:2 g5:2 c6:4 | c6:3 a5 g5:2 e5:2 | f5:2 a5:2 d5:4 | a#5:3 a5 g5:2 d5:2 | e5:2 g5:2 a#5:3 g5 | a5:2 g5 f5 c5:4 | g5:2 a5 a#5 c6:4' },
    ch: { a: 'F C/E Dm7 Bb F/A Bb Gm7 C7', c: 'F C/E Dm7 Bb F/A Bb Gm7,C7 F', b: 'Bb C Am7 Dm Gm7 C7 F C7' },
    parts: [
      { m: 'a', lead: ['flute', 0.48], chords: ['guitar', 0.32, 'strum'], bass: ['bass', 0.46, 'bounce'], drums: { kick: 'x.......x.......', rim: '....x.......x...', shaker: 'o.oxo.oxo.oxo.ox' } },
      { m: 'c', lead: ['clarinet', 0.42], harm: ['flute', 0.18], chords: ['guitar', 0.32, 'strum'], pad: ['strings', 0.1], bass: ['bass', 0.46, 'bounce'], drums: { kick: 'x.....o.x.......', snare: '....x.......x..o', hat: 'o.o.o.o.o.o.o.o.' } },
      { m: 'b', lead: ['brass', 0.36], harm: ['strings', 0.2], chords: ['piano', 0.26, 'offbeat'], pad: ['strings', 0.13], bass: ['bass', 0.46, 'bounce'], drums: { kick: 'x.....o.x.......', snare: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', tamb: '....o.......o...' } }] },

  noche: { name: 'Farolas', bpm: 84, echo: 0.3,
    mel: {
      a: 'c5 f5 a5:4 g5:2 | g5:2 a#5:2 a5:2 c#5:2 | d5 f5 a5:4 f5:2 | d5:6 -:2 | a#5:3 a5 g5:2 d5:2 | e5:2 g5:2 a#5:4 | a5:2 g5 e5 f#5:4 | g5:4 e5:4',
      b: 'd6:4 a5:4 | c#6:4 g5:4 | c6:3 a5 g5:2 e5:2 | f5:6 -:2 | a#5:2 a5 g5 f5:2 d5:2 | f5:4 g5:4 | a5:6 -:2 | -:4 c5:2 e5:2' },
    ch: { a: 'Fmaj7 Em7b5,A7 Dm7 Bbmaj7 Gm7 C7 Am7,D7 Gm7,C7', b: 'Bbmaj7 Bbm6 Am7 Dm7 Gm7 C7sus4 Fmaj7 Gm7,C7' },
    parts: [
      { m: 'a', lead: ['vibes', 0.6], chords: ['epiano', 0.32, 'lofi'], pad: ['strings', 0.1], bass: ['upright', 0.6, 'half'], drums: { kick: 'x.........o.....', brush: '....x.......x...', hat: 'o...o...o...o...' } },
      { m: 'b', lead: ['flute', 0.4], chords: ['epiano', 0.32, 'lofi'], pad: ['choir', 0.13], bass: ['upright', 0.6, 'half'], drums: { kick: 'x.........o.....', brush: '....x.......x...', hat: 'o...o...o...o...' } }] },

  casa: { name: 'Zapatillas de casa', bpm: 96, echo: 0.12,
    mel: {
      a: 'b4:2 d5:2 g5:3 f#5 | f#5:2 d5:2 a4:4 | g4:2 b4:2 e5:3 d5 | d5:2 b4:2 c5:4 | b4:2 d5:2 g5:2 a5:2 | g5:3 e5 c5:4 | c5:2 e5:2 d5:2 c5:2 | a4:4 f#4:2 a4:2',
      c: 'b4:2 d5:2 g5:3 f#5 | f#5:2 d5:2 a4:4 | g4:2 b4:2 e5:3 d5 | d5:2 b4:2 c5:4 | b4:2 d5:2 g5:2 a5:2 | g5:3 e5 c5:4 | c5:2 b4:2 a4:2 f#4:2 | g4:6 -:2',
      b: 'g5:3 e5 b4:4 | f#5:3 d5 a4:4 | e5:3 d5 c5:2 e5:2 | d5:8 | c5:2 e5:2 a5:3 g5 | g5:2 d#5:2 c5:4 | b4:2 d5:2 g5:2 b5:2 | a5:4 f#5:4' },
    ch: { a: 'G D/F# Em7 Cmaj7 G/B C Am7 D7', c: 'G D/F# Em7 Cmaj7 G/B C Am7,D7 G', b: 'Em7 Bm7 Cmaj7 G Am7 Cm6 G/D D7' },
    parts: [
      { m: 'a', lead: ['clarinet', 0.42], chords: ['guitar', 0.36, 'arp8'], bass: ['upright', 0.55, 'half'], drums: { shaker: 'o...o...o...o...' } },
      { m: 'c', lead: ['marimba', 0.5], harm: ['clarinet', 0.18], chords: ['guitar', 0.34, 'arp8'], bass: ['upright', 0.55, 'bounce'], drums: { rim: '....o.......o...', shaker: 'o.o.o.o.o.o.o.o.' } },
      { m: 'b', lead: ['flute', 0.42], harm: ['clarinet', 0.2], chords: ['piano', 0.26, 'arp8'], pad: ['strings', 0.13], bass: ['upright', 0.55, 'half'], drums: { shaker: 'o...o...o...o...' } }] },

  mesa: { name: 'Mesa para dos', bpm: 148, beat: WALTZ, echo: 0.08,
    mel: {
      a: 'e5:2 a5:2 c6:2 | b5 a5 e5:4 | f5:2 a5:2 d6:2 | c6:4 a5:2 | b5:2 g#5:2 e5:2 | d6:2 c6 b5 g#5:2 | a5:4 e5:2 | e5:2 g#5:2 b5:2',
      c: 'e5:2 a5:2 c6:2 | b5 a5 e5:4 | f5:2 a5:2 d6:2 | c6:4 a5:2 | b5:2 g#5:2 e5:2 | d6:2 b5:2 g#5:2 | a5:6 | a5:2 g5:2 f5:2',
      b: 'g5:2 e5:2 g5:2 | f5:3 e5 d5:2 | b5:2 a5 g5 f5:2 | e5:4 c5:2 | a5:2 f5:2 a5:2 | g5:3 a5 e5:2 | d5:2 g5:2 b5:2 | c6:6 | a5:2 c6:2 f6:2 | e6:4 c6:2 | b5:2 d6:2 g#5:2 | a5:4 e5:2 | f5:2 a5:2 d6:2 | c6:2 b5 a5 e5:2 | g#5:2 b5:2 d6:2 | b5:4 -:2' },
    ch: { a: 'Am Am Dm Am E7 E7 Am E7', c: 'Am Am Dm Am E7 E7 Am G7', b: 'C G7 G7 C F C G7 C F C E7 Am Dm Am E7 E7' },
    parts: [
      { m: 'a', lead: ['accordion', 0.34], chords: ['guitar', 0.6, 'waltz'], bass: ['upright', 0.6, 'waltz'], drums: {} },
      { m: 'c', lead: ['accordion', 0.34], harm: ['clarinet', 0.2], chords: ['guitar', 0.6, 'waltz'], bass: ['upright', 0.6, 'waltz'], drums: { tamb: '....o...o...' } },
      { m: 'b', lead: ['clarinet', 0.42], harm: ['accordion', 0.13], chords: ['guitar', 0.6, 'waltz'], pad: ['strings', 0.08], bass: ['upright', 0.6, 'waltz'], drums: { tamb: '....o...o...' } }] },

  cafe: { name: 'Con espuma', bpm: 120, echo: 0.16,
    mel: {
      a: 'f#5:3 e5 c#5:2 a4:2 | - a4 c#5 e5 f#5:4 | g5:3 f#5 e5:2 b4:2 | - c#5 e5 g5 a5:4 | a5:3 g#5 e5:2 c#5:2 | - d#5 f#5 a5 c6:4 | b5:2 a5 g5 e5:2 d5:2 | c#5:4 -:4',
      b: 'b5:3 a5 f#5:4 | a#5:3 a5 g5:4 | a5:3 f#5 e5:4 | d#5:2 f#5:2 a5:4 | g5:2 b5:2 d6:3 b5 | c#6:2 a5:2 g5:2 e5:2 | f#5:6 -:2 | -:4 e5:2 g5:2' },
    ch: { a: 'Dmaj7 Dmaj7 Em7 A7 F#m7 B7 Em7 A7', b: 'Gmaj7 Gm6 F#m7 B7 Em7 A7 Dmaj7 A7' },
    parts: [
      { m: 'a', lead: ['flute', 0.42], chords: ['guitar', 0.56, 'bossa'], bass: ['upright', 0.5, 'bossa'], drums: { rim: 'x.....x...x.....', shaker: 'o.o.o.o.o.o.o.o.' } },
      { m: 'b', lead: ['vibes', 0.62], chords: ['guitar', 0.52, 'bossa'], pad: ['strings', 0.1], bass: ['upright', 0.5, 'bossa'], drums: { rim: 'x.....x...x.....', shaker: 'o.o.o.o.o.o.o.o.', kick: 'o.....o.o.....o.' } }] },

  copas: { name: 'La penúltima', bpm: 132, swing: 0.32, echo: 0.12,
    mel: {
      a: '- g4 c5 d#5 g5:3 f5 | d#5 c5 a#4:2 c5:4 | - c5 f5 g#5 c6:3 a#5 | g5:2 d#5:2 c5:4 | g#5 g5 f5 d5 f5:4 | g5 f5 d5 b4 d5:2 f5:2 | d#5 d5 c5:5 - | -:8',
      b: 'c6:3 g5 g#5:2 c6:2 | d6:3 a#5 g#5:2 f5:2 | g5:3 a#5 d6:4 | a#5:2 g5:2 f5 d#5 a#4:2 | f5 g#5 c6:2 g#5:2 f5:2 | b5:2 g5:2 f5:2 d5:2 | c5:6 -:2 | -:8' },
    ch: { a: 'Cm7 Cm7 Fm7 Cm7 Dm7b5 G7 Cm7 G7', b: 'Abmaj7 Bb7 Ebmaj7 Ebmaj7 Dm7b5 G7 Cm7 G7' },
    parts: [
      { m: 'a', lead: ['brass', 0.42], chords: ['piano', 0.32, 'comp'], bass: ['upright', 0.54, 'walk'], drums: { hat: '....x.......x...', brush: 'x...o.o.x...o.o.' } },
      { m: 'b', lead: ['vibes', 0.66], chords: ['piano', 0.3, 'comp'], pad: ['organ', 0.05], bass: ['upright', 0.54, 'walk'], drums: { hat: '....x.......x...', brush: 'x...o.o.x...o.o.' } }] },

  fiesta: { name: 'Hasta que cierren', bpm: 128, echo: 0.16,
    mel: {
      a: '- a5 c6 a5 e6:2 c6:2 | d6 b5:2 g5 b5:2 d6:2 | c6 a5:2 e5 a5:4 | - e5 g5 a5 c6 a5 g5 e5 | f5 a5:2 c6 f6:2 e6:2 | d6 b5:2 d6 g6:2 d6:2 | e6:3 c6 g5:4 | g#5 b5:2 e6 d6:2 b5:2',
      b: 'f5:2 a5 d6:2 c6 a5:2 | b5:2 g5 b5:2 d6 g5:2 | e5:2 g5 b5:2 c6 b5:2 | a5:3 e5 c5:4 | d5 f5 a5 d6 f6:2 e6:2 | e6 d6 b5 g#5 e5:4 | a5 - a5 - c6 b5 a5:2 | g#5:4 b5:4' },
    ch: { a: 'Fmaj7 G Am Am7 F G C E7', b: 'Dm7 G Cmaj7 Am Dm7 E7 Am E7' },
    parts: [
      { m: 'a', lead: ['lead', 0.42], chords: ['piano', 0.24, 'disco'], pad: ['strings', 0.1], bass: ['synbass', 0.42, 'octaves'], drums: { kick: 'x...x...x...x...', clap: '....x.......x...', open: '..o...o...o...o.' } },
      { m: 'a', lead: ['lead', 0.42], harm: ['brass', 0.2], chords: ['piano', 0.24, 'disco'], pad: ['strings', 0.13], bass: ['synbass', 0.42, 'octaves'], drums: { kick: 'x...x...x...x...', clap: '....x.......x..o', open: '..o...o...o...o.', shaker: 'oooooooooooooooo' } },
      { m: 'b', lead: ['brass', 0.52], chords: ['organ', 0.18, 'offbeat'], pad: ['strings', 0.11], bass: ['synbass', 0.42, 'octaves'], drums: { kick: 'x...x...x...x...', clap: '....x.......x...', open: '..o...o...o...o.', conga: 'o..o..o.o..o..oo' } }] },

  campo: { name: 'Merienda en la hierba', bpm: 104, echo: 0.24,
    mel: {
      a: 'e5:2 g5:2 b5:3 a5 | a5:2 f#5:2 d5:4 | d5:2 f#5:2 a5:3 f#5 | g5:2 f#5 e5 b4:4 | c5:2 e5:2 g5:3 a5 | f#5:2 a5:2 d6:4 | b5:6 a5 g5 | d5:8',
      b: 'b5:3 g5 e5:4 | a5:3 f#5 d5:4 | g5:3 e5 c5:2 e5:2 | d5:6 b4:2 | c5:2 e5:2 a5:2 g5:2 | f#5:2 d5:2 b5:4 | g5:2 a5:2 b5:2 c6:2 | a5:8' },
    ch: { a: 'Cmaj7 D/C Bm7 Em C D G G', b: 'Em D C G/B Am7 Bm7 C D' },
    parts: [
      { m: 'a', lead: ['ocarina', 0.46], chords: ['harp', 0.36, 'arp8'], pad: ['strings', 0.1], bass: ['upright', 0.5, 'hold'], drums: {} },
      { m: 'a', lead: ['ocarina', 0.44], harm: ['flute', 0.2], chords: ['harp', 0.34, 'arp16'], pad: ['strings', 0.13], bass: ['upright', 0.55, 'march'], drums: { shaker: 'o.o.o.o.o.o.o.o.', conga: 'x.....o.x...o...' } },
      { m: 'b', lead: ['strings', 0.4], harm: ['clarinet', 0.2], chords: ['harp', 0.34, 'arp16'], pad: ['choir', 0.1], bass: ['upright', 0.55, 'march'], drums: { shaker: 'o.o.o.o.o.o.o.o.', conga: 'x.....o.x...o...' } }] },

  mar: { name: 'Arena en los bolsillos', bpm: 100, echo: 0.18,
    mel: {
      a: 'c#5 e5 a5:3 g#5 e5:2 | b5:3 g#5 e5:4 | a5 g#5 f#5:3 e5 c#5:2 | d5:2 f#5:2 a5:4 | c#6 b5 a5:3 e5 a5:2 | g#5:3 b5 e5:4 | f#5 a5 d6:3 c#6 a5:2 | b5:8',
      b: 'a5:3 c#6 e6:4 | e6:2 b5:2 g#5:4 | f#5:3 a5 d6:3 c#6 | c#6:4 a5:4 | b5:2 d6:2 f#5:2 a5:2 | g#5:3 a5 b5:4 | a5:6 -:2 | -:8' },
    ch: { a: 'A E/G# F#m7 D A E D E', b: 'F#m7 C#m7 D A Bm7 E A E' },
    parts: [
      { m: 'a', lead: ['steel', 0.66], chords: ['guitar', 0.36, 'reggae'], bass: ['bass', 0.5, 'calypso'], drums: { kick: 'x.......x.......', rim: '....o..x....o...', shaker: 'o.oxo.oxo.oxo.ox' } },
      { m: 'b', lead: ['marimba', 0.8], harm: ['steel', 0.16], chords: ['guitar', 0.36, 'reggae'], pad: ['strings', 0.08], bass: ['bass', 0.5, 'calypso'], drums: { kick: 'x.......x.......', conga: 'x..o..o.x..o..oo', shaker: 'o.oxo.oxo.oxo.ox' } }] },

  cultura: { name: 'Sala de los espejos', bpm: 112, beat: WALTZ, echo: 0.24,
    mel: {
      a: 'a5:2 f5:2 d5:2 | a#5:4 g5:2 | a5:2 g5:2 e5:2 | f5:4 d5:2 | d6:3 c6 a#5:2 | a5:4 f5:2 | g5:2 e5:2 a#5:2 | a5:4 c#5:2',
      b: 'c6:3 a5 f5:2 | g5:4 e5:2 | f5:2 a5:2 d6:2 | c#6:4 a5:2 | d6:2 a#5:2 f5:2 | g5:2 a#5:2 d6:2 | c#6:2 a5:2 g5:2 | f5:2 d5:4' },
    ch: { a: 'Dm Gm/D A7/C# Dm Bb F/A Gm6 A7', b: 'F C/E Dm A/C# Bb Gm A7 Dm' },
    parts: [
      { m: 'a', lead: ['harpsi', 0.6], chords: ['harp', 0.26, 'arp8'], bass: ['upright', 0.5, 'hold'], drums: {} },
      { m: 'b', lead: ['flute', 0.4], chords: ['harpsi', 0.24, 'arp8'], pad: ['strings', 0.1], bass: ['upright', 0.5, 'waltz'], drums: { tri: 'o...........' } },
      { m: 'a', lead: ['strings', 0.4], harm: ['flute', 0.18], chords: ['harpsi', 0.24, 'arp8'], bass: ['upright', 0.55, 'waltz'], drums: { tri: 'o...........' } },
      { m: 'b', lead: ['harpsi', 0.6], harm: ['strings', 0.18], chords: ['harp', 0.26, 'arp8'], pad: ['choir', 0.12], bass: ['upright', 0.55, 'waltz'], drums: { tri: 'o...........' } }] },

  viaje: { name: 'Próxima parada', bpm: 140, echo: 0.14,
    mel: {
      a: 'd5:2 g5:2 b5:3 g5 | a5:2 f5:2 c5:4 | e5:2 g5:2 c6:3 b5 | b5:2 a5 g5 d5:4 | d5:2 g5:2 b5:3 d6 | c6:3 a5 f5:4 | e5:2 g5:2 c6:2 e6:2 | d6:8',
      b: 'e6:3 d6 b5:4 | c6:3 b5 g5:4 | b5:2 d6:2 g5:4 | a5:3 b5 a5:2 f#5:2 | g5:2 b5:2 e6:4 | e6:2 d6 c6 g5:4 | a5:2 c6:2 e6:2 c6:2 | d6:4 f#5:2 a5:2' },
    ch: { a: 'G F C G G F C D', b: 'Em C G D Em C Am7 D' },
    parts: [
      { m: 'a', lead: ['clarinet', 0.42], chords: ['guitar', 0.36, 'strum'], bass: ['bass', 0.46, 'train'], drums: { kick: 'x...o...x...o...', brush: 'o.xoo.xoo.xoo.xo' } },
      { m: 'a', lead: ['brass', 0.38], harm: ['strings', 0.2], chords: ['guitar', 0.34, 'strum'], bass: ['bass', 0.46, 'train'], drums: { kick: 'x...o...x...o...', snare: '..o...x...o...x.', brush: 'o.xoo.xoo.xoo.xo' } },
      { m: 'b', lead: ['strings', 0.42], harm: ['brass', 0.18], chords: ['piano', 0.26, 'arp8'], pad: ['strings', 0.1], bass: ['bass', 0.46, 'train'], drums: { kick: 'x...o...x...o...', snare: '..o...x...o...x.', brush: 'o.xoo.xoo.xoo.xo' } }] },

  nieve: { name: 'Primera nevada', bpm: 88, echo: 0.3,
    mel: {
      a: 'g5:2 c6:2 e6:3 d6 | d6:2 b5:2 g5:4 | c6:2 b5 a5 e5:4 | g5:4 b5:4 | a5:2 c6:2 f6:3 e6 | e6:2 c6:2 g5:4 | f5:2 a5:2 d6:2 c6:2 | c6:4 b5:4',
      b: 'a5:3 c6 e6:4 | d6:3 c6 g#5:4 | g5:3 b5 d6:4 | c#6:4 e5:2 g5:2 | f5:2 a5:2 c6:3 a5 | b5:2 d6:2 f5:4 | e5:8 | -:4 d5:2 f5:2' },
    ch: { a: 'Cmaj7 G/B Am7 Em7 Fmaj7 C/E Dm7 G7sus4,G7', b: 'Fmaj7 Fm6 Em7 A7 Dm7 G7 C G7' },
    parts: [
      { m: 'a', lead: ['bell', 0.56], chords: ['harp', 0.34, 'arp8'], pad: ['choir', 0.09], bass: ['upright', 0.45, 'hold'], drums: { tamb: 'o...o...o...o...' } },
      { m: 'b', lead: ['flute', 0.4], harm: ['bell', 0.14], chords: ['harp', 0.34, 'arp8'], pad: ['strings', 0.13], bass: ['upright', 0.45, 'half'], drums: { tamb: 'o.o.o.o.o.o.o.o.' } }] },

  deporte: { name: '¡A por todas!', bpm: 160, echo: 0.1,
    mel: {
      a: 'e5 e5 b5:3 a5 g5:2 | e5 g5 c6:3 b5 g5:2 | a5 a5 d6:3 c6 a5:2 | b5:6 e5 f#5 | g5 g5 b5:3 e6 d6:2 | c6:2 b5 g5 e5:4 | a5 b5 c6:2 b5 a5 e5:2 | f#5:2 d#5:2 b4:4',
      b: 'b5:3 a5 g5:2 d5:2 | f#5:3 g5 a5:4 | g5:3 e5 c5:2 e5:2 | d5:4 g5:2 b5:2 | c6:3 b5 a5:2 e5:2 | g5:3 f#5 e5:4 | d#5:2 f#5:2 a5:2 c6:2 | b5:8' },
    ch: { a: 'Em C D Em Em C Am B7', b: 'G D C G Am Em B7 B7' },
    parts: [
      { m: 'a', lead: ['brass', 0.52], chords: ['organ', 0.16, 'offbeat'], bass: ['synbass', 0.42, 'eighths'], drums: { kick: 'x.....x.x.....x.', snare: '....x.......x..o', hat: 'x.o.x.o.x.o.x.o.' } },
      { m: 'a', lead: ['lead', 0.4], harm: ['brass', 0.22], chords: ['piano', 0.2, 'offbeat'], pad: ['strings', 0.1], bass: ['synbass', 0.42, 'eighths'], drums: { kick: 'x.....x.x.....x.', snare: '....x.......x..o', hat: 'x.o.x.o.x.o.x.o.' } },
      { m: 'b', lead: ['strings', 0.42], harm: ['brass', 0.22], chords: ['piano', 0.24, 'arp8'], bass: ['synbass', 0.42, 'eighths'], drums: { kick: 'x...x...x...x...', snare: '....x.......x...', tamb: 'o.o.o.o.o.o.o.o.' } }] },

  recuerdos: { name: 'Fotos en una caja', bpm: 76, echo: 0.28,
    mel: {
      a: 'd5:2 f5:2 a5:2 a#5:2 | c6:4 a5:2 f5:2 | a#5:2 a5 g5 d5:4 | g5:4 f5:2 d#5:2 | d5:2 f5:2 a#5:2 d6:2 | d#6:3 d6 a#5:4 | c6:2 a#5 g5 d#5:4 | f5:4 a5:4',
      b: 'g5:3 a#5 d#6:4 | c6:3 a5 f5:4 | a5:3 c6 f6:2 d6:2 | d6:4 a#5:4 | g5:2 a#5:2 c6:2 d#6:2 | d6:2 c6:2 a5:4 | a#5:8 | -:8' },
    ch: { a: 'Bbmaj7 F/A Gm7 Ebmaj7 Bb/D Eb Cm7 F7', b: 'Eb F/Eb Dm7 Gm7 Cm7 F7 Bb F7sus4,F7' },
    parts: [
      { m: 'a', lead: ['piano', 0.5], chords: ['piano', 0.24, 'arp8'], bass: ['upright', 0.4, 'hold'], drums: {} },
      { m: 'b', lead: ['clarinet', 0.38], harm: ['flute', 0.14], chords: ['piano', 0.28, 'arp8'], pad: ['strings', 0.14], bass: ['upright', 0.45, 'hold'], drums: {} }] },
};

// ---------------------------------------------------------------- what plays where
const by = (o) => Object.fromEntries(Object.entries(o).flatMap(([t, l]) => l.split(' ').map((v) => [v, t])));
const VENUE = by({
  mesa: 'restaurante italiano japones chino mexicano indio burger tapas arroceria asador cocinar mercado',
  cafe: 'cafe brunch pasteleria heladeria te biblioteca tienda libreria floristeria ceramica pintura manualidades peluqueria estudio super',
  copas: 'bar cocteleria vinoteca terraza jazz billar hotel',
  fiesta: 'discoteca karaoke concierto festival arcade cumple boda feria bolera baile',
  campo: 'picnic parque bosque camping mirador campo montana bici huerto zoo caballos perros golf',
  mar: 'playa lago puerto piscina acuario surf spa bano',
  cultura: 'cine teatro museo ciencias castillo escape iglesia',
  viaje: 'ciudad plaza aeropuerto estacion carretera desierto globo barco',
  nieve: 'nieve navidad esqui hielo', noche: 'estrellas dormitorio', deporte: 'estadio gimnasio tenis karts escalada videojuegos', casa: 'salon juegos yoga mudanza',
});
const LAND = by({ viaje: 'calle plaza desierto metro', campo: 'jardin parque bosque montana mirador campo', mar: 'playa lago puerto piscina', nieve: 'nieve', copas: 'terraza', fiesta: 'festival feria', deporte: 'estadio', cultura: 'castillo' });
// The tune of a scene. A landscape you chose yourself counts more than the room it came from.
export function songOf(stage, weather = '') {
  if (!stage) return 'mapa';
  if (stage.out && (weather === 'nieve' || !VENUE[stage.venue] || stage.venue === 'salon')) return weather === 'nieve' ? 'nieve' : LAND[stage.out] || 'campo';
  return VENUE[stage.venue] || 'casa';
}
