// Los 10 desafíos del minijuego de bolos. Coordenadas en la pista (100 de ancho x 150 de largo):
// x de izquierda a derecha, y = 0 es el fondo (donde están los bolos) e y = 150 es donde estás tú.
// pins: [x, y]; rects: [x, y, ancho, alto]; shots: tiros disponibles; start: posición de la bola (opcional).
export const BOLOS_LEVELS = [
  { name: 'Calentamiento',      shots: 3, pins: [[50, 25]], rects: [] },
  { name: 'Un poco de lado',    shots: 3, pins: [[80, 25]], rects: [] },
  { name: 'Rodea el bloque',    shots: 3, pins: [[15, 20]], rects: [[30, 60, 40, 8]] },
  { name: 'Dos de un golpe',    shots: 3, pins: [[42, 25], [58, 25]], rects: [] },
  { name: 'El pasillo',         shots: 3, pins: [[50, 22]], rects: [[28, 70, 10, 45], [62, 70, 10, 45]] },
  { name: 'Uno a cada lado',    shots: 4, pins: [[15, 25], [85, 25]], rects: [[35, 50, 30, 30]] },
  { name: 'El rincón',          shots: 4, pins: [[88, 18]], rects: [[45, 38, 55, 8]] },
  { name: 'Dos refugios',       shots: 4, pins: [[18, 18], [82, 18]], rects: [[0, 65, 35, 8], [65, 65, 35, 8]] },
  { name: 'Solo por los lados', shots: 4, pins: [[50, 18]], rects: [[24, 45, 52, 8]] },
  { name: 'El laberinto',       shots: 5, pins: [[15, 18], [85, 18]], rects: [[0, 55, 30, 8], [70, 55, 30, 8], [40, 85, 20, 18]] },
];

// Introducción antes del primer desafío: cada texto sale, desaparece y da paso al siguiente.
export const BOLOS_INTRO = [
  'Bienvenida a JumpSky',
  'Lugar el cual no sería lo que es sin la mejor monitora, María Bailera',
  'Vas a tener que superar los 10 niveles y tirar todos los bolos',
  'Espero que te sea fácil',
  'Después del pleno del otro día, que seguramente fue el primero que haces nunca, no te puede costar mucho',
  'Suerte mi vida',
];
