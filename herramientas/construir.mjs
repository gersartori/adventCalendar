// Lee fuente/contenido.json (en texto plano, NO se publica) y genera data.json (cifrado, SÍ se publica).
// Uso: node herramientas/construir.mjs   (o: npm run build)

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contextoCripto = { crypto, TextEncoder, TextDecoder, Uint8Array, btoa, atob };
vm.createContext(contextoCripto);
vm.runInContext(await readFile(path.join(raiz, 'cripto.js'), 'utf8'), contextoCripto);
const { cifrar, normalizar, ITERACIONES } = vm.runInContext('({ cifrar, normalizar, ITERACIONES })', contextoCripto);
const carpetaFuente = path.join(raiz, 'fuente');
const origen = path.join(carpetaFuente, 'contenido.json');
const destino = path.join(raiz, 'data.json');
const destinoJs = path.join(raiz, 'data.js');

const TIPOS_IMAGEN = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

function fallar(mensaje) {
  console.error(`\n✖ ${mensaje}\n`);
  process.exit(1);
}

if (!existsSync(origen)) {
  fallar(`No encuentro ${path.relative(raiz, origen)}. Ahí va el contenido de cada día (mirá el README).`);
}

let fuente;
try {
  fuente = JSON.parse(await readFile(origen, 'utf8'));
} catch (e) {
  fallar(`contenido.json no es un JSON válido: ${e.message}`);
}

const config = fuente.config ?? {};
const dias = fuente.dias;
if (!Array.isArray(dias) || dias.length === 0) fallar('Falta la lista "dias" en contenido.json.');

const vistos = new Set();
const claves = new Map();
const avisos = [];

for (const dia of dias) {
  const n = dia.dia;
  if (!Number.isInteger(n) || n < 1 || n > 24) fallar(`Un día tiene un número inválido: ${JSON.stringify(n)} (tiene que ser de 1 a 24).`);
  if (vistos.has(n)) fallar(`El día ${n} está repetido.`);
  vistos.add(n);

  if (typeof dia.clave !== 'string' || !normalizar(dia.clave)) fallar(`Al día ${n} le falta la contraseña ("clave").`);
  if (!dia.titulo || !dia.mensaje) fallar(`Al día ${n} le falta "titulo" o "mensaje".`);

  const normal = normalizar(dia.clave);
  if (claves.has(normal)) {
    fallar(`Los días ${claves.get(normal)} y ${n} tienen la misma contraseña ("${dia.clave}"). Cada día necesita la suya.`);
  }
  claves.set(normal, n);
  if (normal.length < 4) avisos.push(`Día ${n}: la contraseña "${dia.clave}" es muy corta, se adivina fácil.`);
}

if (dias.length !== 24) avisos.push(`Hay ${dias.length} días en vez de 24.`);

const paquetes = [];
let bytesTotales = 0;

for (const dia of [...dias].sort((a, b) => a.dia - b.dia)) {
  const contenido = {
    emoji: dia.emoji || '🎁',
    titulo: dia.titulo,
    mensaje: dia.mensaje,
  };

  if (dia.imagen) {
    const ruta = path.join(carpetaFuente, dia.imagen);
    if (!existsSync(ruta)) fallar(`Día ${dia.dia}: no encuentro la imagen fuente/${dia.imagen}.`);
    const tipo = TIPOS_IMAGEN[path.extname(ruta).toLowerCase()];
    if (!tipo) fallar(`Día ${dia.dia}: formato de imagen no soportado (usá jpg, png, webp o gif).`);
    const bytes = await readFile(ruta);
    if (bytes.length > 600 * 1024) avisos.push(`Día ${dia.dia}: la imagen pesa ${(bytes.length / 1024).toFixed(0)} KB. Conviene achicarla (menos de 400 KB).`);
    contenido.imagen = `data:${tipo};base64,${bytes.toString('base64')}`;
    if (dia.imagenAlt) contenido.imagenAlt = dia.imagenAlt;
  }

  if (dia.enlace) {
    const { texto, url } = dia.enlace;
    if (!texto || !/^https?:\/\//i.test(url ?? '')) fallar(`Día ${dia.dia}: "enlace" necesita "texto" y una "url" que empiece con http:// o https://.`);
    contenido.enlace = { texto, url };
  }

  const paquete = await cifrar(contenido, dia.clave);
  bytesTotales += paquete.ct.length;
  paquetes.push({ d: dia.dia, ...paquete });
}

const salida = { v: 1, iter: ITERACIONES, config, dias: paquetes };
const jsonStr = JSON.stringify(salida);
await writeFile(destino, jsonStr);
await writeFile(destinoJs, `window.DATOS_ADVIENTO = ${jsonStr};\n`);

if (bytesTotales > 8 * 1024 * 1024) avisos.push('data.json pesa más de 8 MB: la web va a tardar en cargar con datos móviles.');

console.log(`\n✔ Listo: ${paquetes.length} días cifrados → data.json (${(bytesTotales / 1024).toFixed(0)} KB).`);
for (const aviso of avisos) console.log(`⚠ ${aviso}`);
console.log('');
