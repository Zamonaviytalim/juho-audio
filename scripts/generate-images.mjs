import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const book2 = process.argv.includes('--book=2');
const publicDir = join(root, book2 ? 'public-2' : 'public');
const source = join(publicDir, 'images', 'cover-original.png');
const images = join(publicDir, 'images');
const icons = join(publicDir, 'icons');
await mkdir(images, { recursive: true });
await mkdir(icons, { recursive: true });

await sharp(source)
  .resize({ width: 900, withoutEnlargement: true })
  .webp({ quality: 86, effort: 6 })
  .toFile(join(images, 'cover-optimized.webp'));

const metadata = await sharp(source).metadata();
const width = metadata.width ?? 1334;
const height = metadata.height ?? 2048;
const squareSize = Math.min(width, Math.round(height * 0.62));
const squareTop = Math.min(height - squareSize, Math.round(height * 0.35));

async function icon(size, filename, maskable = false) {
  const artworkSize = maskable ? Math.round(size * 0.72) : size;
  const artwork = await sharp(source)
    .extract({ left: Math.max(0, Math.round((width - squareSize) / 2)), top: squareTop, width: squareSize, height: squareSize })
    .resize(artworkSize, artworkSize, { fit: 'cover' })
    .png()
    .toBuffer();
  if (maskable) {
    await sharp({ create: { width: size, height: size, channels: 4, background: '#063f49' } })
      .composite([{ input: artwork, gravity: 'centre' }])
      .png({ compressionLevel: 9 })
      .toFile(join(icons, filename));
  } else {
    await sharp(artwork).png({ compressionLevel: 9 }).toFile(join(icons, filename));
  }
}

await icon(192, 'icon-192.png');
await icon(512, 'icon-512.png');
await icon(512, 'icon-maskable-512.png', true);

const coverForSocial = await sharp(source)
  .resize({ width: 300, height: 460, fit: 'cover' })
  .png()
  .toBuffer();
const socialOverlay = Buffer.from(`
  <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#063f49"/>
    <circle cx="150" cy="-40" r="300" fill="#09525c" opacity=".55"/>
    <circle cx="850" cy="660" r="310" fill="#032f36" opacity=".6"/>
    <path d="M74 86H590" stroke="#ecad38" stroke-width="3"/>
    <text x="74" y="177" fill="#f4c45b" font-family="Arial, sans-serif" font-size="24" font-weight="700" letter-spacing="5">AUDIO QO‘LLANMA</text>
    <text x="74" y="268" fill="#fffaf0" font-family="Arial, sans-serif" font-size="64" font-weight="700">Juho va uning</text>
    <text x="74" y="344" fill="#fffaf0" font-family="Arial, sans-serif" font-size="64" font-weight="700">hikoyalari${book2 ? ' · 2-qism' : ''}</text>
    <text x="74" y="415" fill="#bad0cd" font-family="Arial, sans-serif" font-size="28">${book2 ? 48 : 30} ta arabcha audio hikoya</text>
    <rect x="74" y="474" width="236" height="58" rx="29" fill="#ecad38"/>
    <text x="192" y="512" fill="#063f49" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="700">Tinglang va o‘rganing</text>
    <rect x="826" y="52" width="300" height="460" rx="9" fill="#022f36" opacity=".35" transform="rotate(4 976 282)"/>
  </svg>
`);
await sharp(socialOverlay)
  .composite([{ input: coverForSocial, left: 826, top: 52 }])
  .png({ compressionLevel: 9 })
  .toFile(join(images, 'social-preview.png'));

const mockupCover = await sharp(source)
  .resize({ width: 600, height: 920, fit: 'cover' })
  .affine([1, -0.035, 0, 1], { background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();
const mockupBackdrop = Buffer.from(`
  <svg width="840" height="1080" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="blur"><feGaussianBlur stdDeviation="25"/></filter>
      <linearGradient id="pages" x1="0" x2="1"><stop stop-color="#c7bda9"/><stop offset=".4" stop-color="#f6eedc"/><stop offset="1" stop-color="#b3a792"/></linearGradient>
    </defs>
    <ellipse cx="438" cy="1015" rx="306" ry="47" fill="#021f24" opacity=".38" filter="url(#blur)"/>
    <path d="M682 75 L724 94 L688 1007 L650 995 Z" fill="url(#pages)"/>
    <path d="M118 92 L143 76 L150 989 L124 1007 Z" fill="#06444e"/>
  </svg>
`);
const mockup = sharp(mockupBackdrop).composite([{ input: mockupCover, left: 122, top: 77 }]);
await mockup.clone().png({ compressionLevel: 9 }).toFile(join(images, 'cover-mockup.png'));
await mockup.clone().webp({ quality: 90 }).toFile(join(images, 'cover-mockup.webp'));

console.log('Muqova nusxalari, PWA ikonkalari va social preview yaratildi.');
