/**
 * How a book looks on the shelf. Nothing here follows from the subject: the cloth, its shade, the book's height and
 * width and what is printed on the front are all drawn from the title, so a shelf reads as books that came from
 * different presses in different years.
 */
export const CLOTH = [18, 38, 51, 84, 116, 149, 182, 215, 247, 280, 313, 345];
const WIDTHS = [0.6, 0.63, 0.667, 0.69, 0.72];

export interface Look {
  /** A number that stands for the title, used wherever the shelf needs an order that is no order. */
  shuffle: number;
  hue: number;
  /** 0 deep cloth, 1 bright cloth, 2 pale paper, 3 black cloth with coloured type, 4 light cloth with dark type. */
  tone: number;
  /** Height as a share of the tallest book on the shelf. */
  tall: number;
  /** Width over height. */
  wide: number;
  /** Which of the plain front designs it takes when its subject does not call for a map or a letter. */
  cut: number;
}

export function look(title: string): Look {
  const n = Array.from(title).reduce((sum, ch) => (sum * 131 + ch.charCodeAt(0)) % 1000003, 7);
  const pick = (salt: number, of: number) => Math.floor(n / salt) % of;
  return { shuffle: (n * 7919) % 100003, hue: CLOTH[pick(1, 12)], tone: pick(12, 5), tall: 0.8 + pick(60, 6) * 0.04, wide: WIDTHS[pick(360, 5)], cut: pick(16200, 4) };
}
