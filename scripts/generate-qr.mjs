import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const valueIndex = process.argv.indexOf('--url');
const input = valueIndex >= 0 ? process.argv[valueIndex + 1] : undefined;

if (!input) {
  console.error('URL kiriting: pnpm generate:qr --url "https://sayt-manzili/"');
  process.exit(1);
}

let url;
try {
  url = new URL(input);
} catch {
  console.error('URL formati noto‘g‘ri.');
  process.exit(1);
}

if (url.protocol !== 'https:' || ['localhost', '127.0.0.1'].includes(url.hostname) || /final-site-url/i.test(url.href)) {
  console.error('Final QR uchun barqaror HTTPS manzil kiriting. Vaqtinchalik yoki lokal URL qabul qilinmaydi.');
  process.exit(1);
}

url.hash = '';
const outputDirectory = join(root, 'public', 'qr');
await mkdir(outputDirectory, { recursive: true });
const options = { errorCorrectionLevel: 'H', margin: 4, color: { dark: '#063f49', light: '#ffffff' } };
await QRCode.toFile(join(outputDirectory, 'juho-audio-qr.png'), url.href, { ...options, type: 'png', width: 1800 });
await QRCode.toFile(join(outputDirectory, 'juho-audio-qr.svg'), url.href, { ...options, type: 'svg', width: 1800 });
console.log(`QR yaratildi: ${url.href}`);
console.log('public/qr/juho-audio-qr.png');
console.log('public/qr/juho-audio-qr.svg');

