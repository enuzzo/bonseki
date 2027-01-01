import { MAT } from "../buildings/joinery.mjs";
const { stucco, charred, corrugated, tiled, cedar, plaster } = MAT,
  { floorboards, terrazzo, mosaic } = MAT;

// What the walls of each trade are made of, one shop at a time. Outside: the
// two finishes a contemporary front may have, then the one of a timber house.
// Inside, where people sit and eat, a street shop is lined with cedar that the
// smoke has darkened; glazed tiles stay out in the rain. Underfoot: old boards
// where one sits for hours, little tiles and terrazzo where water is thrown.
const trades = [
  // Yakitori: charcoal, grease, blackened boards.
  {
    out: [
      [charred, 0x6b5747],
      [corrugated, 0x6d4437],
      [charred, 0x5f4a3b],
    ],
    lining: [cedar, 0x85522e],
    under: [floorboards, 0x6e4a2c],
  },
  // Radio repairs: a workshop under painted iron.
  {
    out: [
      [corrugated, 0x7f9896],
      [stucco, 0xb9c0ba],
      [charred, 0x6b5747],
    ],
    lining: [plaster, 0xaeb3a8],
    under: [terrazzo, 0x8f938a],
  },
  // Coffee house: the brown tiles of the seventies, a panelled room.
  {
    out: [
      [tiled, 0x70331f],
      [stucco, 0xd3c4a6],
      [charred, 0x735c48],
    ],
    lining: [cedar, 0x774628],
    under: [mosaic, 0xcdbfa6],
  },
  // Records.
  {
    out: [
      [tiled, 0x24463b],
      [stucco, 0x66727a],
      [charred, 0x5f4a3b],
    ],
    lining: [cedar, 0x8d5a35],
    under: [floorboards, 0x8f6238],
  },
  // Ramen: the palest wood, scrubbed every night.
  {
    out: [
      [corrugated, 0x5f7f78],
      [charred, 0x6b5747],
      [charred, 0x735c48],
    ],
    lining: [cedar, 0xb07c4c],
    under: [terrazzo, 0xa2604a],
  },
  // Photographer: a clean studio.
  {
    out: [
      [tiled, 0xcbbf9f],
      [stucco, 0xeadfc4],
      [charred, 0x6b5747],
    ],
    lining: [plaster, 0xc9c4b6],
    under: [terrazzo, 0xc4bba8],
  },
  // Night market.
  {
    out: [
      [stucco, 0xd9d8cf],
      [tiled, 0xc2c9bd],
      [charred, 0x6b5747],
    ],
    lining: [plaster, 0xd0cec2],
    under: [mosaic, 0xa9bdb6],
  },
  // Arcade: dark, so that the tubes do the talking.
  {
    out: [
      [tiled, 0x2a2e3c],
      [stucco, 0x585468],
      [charred, 0x4c4340],
    ],
    lining: [plaster, 0x4a4652],
    under: [terrazzo, 0x45434f],
  },
];
export function dress(h) {
  const { out, lining, under } = trades[h.shop - 1];
  const [finish, colour] = out[h.style === 1 ? 2 : h.variant % 2];
  return { finish, colour, lining: lining[0], tone: lining[1], under };
}
