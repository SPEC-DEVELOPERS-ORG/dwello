import sharp from 'sharp';

/**
 * Draws simple pictures, so the demo needs no downloaded photos (no copyright questions,
 * and nobody mistakes them for a real house). `seed` changes the colors.
 */
const WALLS = ['#e9c46a', '#e76f51', '#8ab17d', '#90b4ce', '#d4a5a5', '#c9ada7'];
const ROOFS = ['#7f4f24', '#6d2e46', '#264653', '#3d405b'];

const windowAt = (x: number, y: number) =>
  `<rect x="${x}" y="${y}" width="120" height="120" fill="#cfe8f3" stroke="#fff" stroke-width="10"/>` +
  `<path d="M${x + 60} ${y}v120M${x} ${y + 60}h120" stroke="#fff" stroke-width="8"/>`;

const outside = (wall: string, roof: string) => `
  <rect width="1200" height="800" fill="#bfe3f5"/><circle cx="1020" cy="140" r="70" fill="#ffe08a"/>
  <rect y="620" width="1200" height="180" fill="#7fb069"/>
  <rect x="300" y="340" width="600" height="320" fill="${wall}"/><path d="M250 350L600 150L950 350z" fill="${roof}"/>
  <rect x="540" y="480" width="120" height="180" fill="${roof}"/>${windowAt(360, 420)}${windowAt(720, 420)}`;

const inside = (wall: string, roof: string) => `
  <rect width="1200" height="800" fill="${wall}"/><rect y="600" width="1200" height="200" fill="#b08968"/>
  ${windowAt(240, 180)}${windowAt(840, 180)}
  <rect x="340" y="430" width="520" height="130" rx="30" fill="${roof}"/><rect x="300" y="510" width="600" height="130" rx="30" fill="${roof}"/>`;

export const drawPictures = (seed: number): Promise<Buffer[]> => {
  const wall = WALLS[seed % WALLS.length]!;
  const roof = ROOFS[seed % ROOFS.length]!;
  return Promise.all(
    [outside(wall, roof), inside(wall, roof)].map((shapes) =>
      sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">${shapes}</svg>`)).png().toBuffer(),
    ),
  );
};
