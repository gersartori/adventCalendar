// Cifrado compartido entre el navegador (descifrar) y Node (cifrar al construir).
// Usa WebCrypto: PBKDF2 (SHA-256) para derivar la clave + AES-GCM para cifrar.

const codificador = new TextEncoder();
const decodificador = new TextDecoder();

const ITERACIONES = 250000;

// "  Pan   DULCE " y "pan dulce" y "Pán dulce" valen lo mismo.
function normalizar(texto) {
  return String(texto)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function aBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let s = '';
  const lote = 0x8000;
  for (let i = 0; i < bytes.length; i += lote) {
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + lote));
  }
  return btoa(s);
}

function deBase64(texto) {
  const bin = atob(texto);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function derivarClave(contrasena, sal, iteraciones) {
  const base = await crypto.subtle.importKey(
    'raw',
    codificador.encode(normalizar(contrasena)),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: sal, iterations: iteraciones, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function cifrar(objeto, contrasena, iteraciones = ITERACIONES) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const clave = await derivarClave(contrasena, sal, iteraciones);
  const cifrado = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    clave,
    codificador.encode(JSON.stringify(objeto))
  );
  return { salt: aBase64(sal), iv: aBase64(iv), ct: aBase64(cifrado) };
}

// Devuelve el contenido, o null si la contraseña no es la correcta.
async function descifrar(paquete, contrasena, iteraciones = ITERACIONES) {
  try {
    const clave = await derivarClave(contrasena, deBase64(paquete.salt), iteraciones);
    const plano = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: deBase64(paquete.iv) },
      clave,
      deBase64(paquete.ct)
    );
    return JSON.parse(decodificador.decode(plano));
  } catch {
    return null;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ITERACIONES, normalizar, cifrar, descifrar };
}
