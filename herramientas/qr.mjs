// Genera el QR de la tapa (el que lleva a la web). Uso: npm run qr -- https://TU-USUARIO.github.io/calendario-adviento/
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const url = process.argv[2];
if (!url || !/^https?:\/\//i.test(url)) {
  console.error('\nUso: npm run qr -- https://TU-USUARIO.github.io/calendario-adviento/\n');
  process.exit(1);
}

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const carpeta = path.join(raiz, 'qr');
await mkdir(carpeta, { recursive: true });

const opciones = { margin: 2, errorCorrectionLevel: 'H', color: { dark: '#17382c', light: '#ffffff' } };
await QRCode.toFile(path.join(carpeta, 'qr.png'), url, { ...opciones, width: 1200 });
await QRCode.toFile(path.join(carpeta, 'qr.svg'), url, { ...opciones, type: 'svg' });

console.log(`\n✔ QR creado en qr/qr.png y qr/qr.svg para:\n  ${url}\n`);
