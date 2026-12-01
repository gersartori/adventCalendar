const CLAVE_ALMACEN = 'adviento-progreso-v1';
const CLAVE_MUSICA = 'adviento-musica-cola-v1';
const ES_GITHUB_PAGES = /\.github\.io$/i.test(location.hostname);

// Mientras no esté subido a GitHub Pages, borramos el progreso guardado para poder testear desde cero
if (!ES_GITHUB_PAGES) {
  try {
    localStorage.removeItem(CLAVE_ALMACEN);
    localStorage.removeItem('taller_anio_0_v2_ramas');
  } catch { /* sin almacenamiento */ }
}

const CANCIONES = [
  "canciones/Bing Crosby - Frosty The Snowman (Visualizer).mp3",
  "canciones/Bing Crosby - It's Beginning To Look A Lot Like Christmas (Lyric Video).mp3",
  "canciones/Bing Crosby - Winter Wonderland (Official Video).mp3",
  "canciones/Bobby Helms - Jingle Bell Rock.mp3",
  "canciones/Gene Autry - Rudolph the Red-Nosed Reindeer (Audio).mp3",
  "canciones/Nat King Cole - The Christmas Song (Merry Christmas To You).mp3",
  "canciones/Perry Como, The Fontane Sisters - It's Beginning to Look a Lot Like Christmas (Official Music Video).mp3",
];
const $ = (selector) => document.querySelector(selector);

const CANDADO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 10V8a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1Zm2 0h6V8a3 3 0 0 0-6 0v2Z"/><circle cx="12" cy="15.2" r="1.6" fill="#000" opacity=".4"/><rect x="11.2" y="16" width="1.6" height="3" rx=".8" fill="#000" opacity=".4"/></svg>`;

const el = {
  estado: $('#mensaje-estado'),
  intro: $('#intro'),
  bienvenida: $('#bienvenida'),
  pasos: $('#pasos'),
  empezar: $('#empezar'),
  calendario: $('#calendario'),
  grilla: $('#grilla'),
  verIntro: $('#ver-intro'),
  dialogo: $('#dialogo'),
  cerrar: $('#cerrar'),
  cancelar: $('#cancelar'),
  vistaCargando: $('#vista-cargando'),
  vistaClave: $('#vista-clave'),
  vistaContenido: $('#vista-contenido'),
  claveDia: $('#clave-dia'),
  form: $('#form'),
  clave: $('#clave'),
  error: $('#error'),
  btnAbrir: $('#btn-abrir'),
  cDia: $('#c-dia'),
  cEmoji: $('#c-emoji'),
  cTitulo: $('#c-titulo'),
  cMensaje: $('#c-mensaje'),
  cImagen: $('#c-imagen'),
  cEnlace: $('#c-enlace'),
  juegoFinal: $('#juego-final'),
  juegoTitulo: $('#juego-titulo'),
  juegoDescripcion: $('#juego-descripcion'),
  juegoBtn: $('#juego-btn'),
};

let datos = null;
let desfase = 0; // diferencia entre la hora del servidor y la del dispositivo
let actual = null; // paquete del día abierto en la ventana
let ocupado = false;
let animarDia = null;
let estado = leerEstado();

/* ---------- Progreso guardado en el dispositivo ---------- */
function leerEstado() {
  if (!ES_GITHUB_PAGES) return { visto: false, abiertos: {} };
  try {
    const crudo = JSON.parse(localStorage.getItem(CLAVE_ALMACEN));
    if (crudo && typeof crudo === 'object') {
      return {
        visto: Boolean(crudo.visto),
        abiertos: crudo.abiertos && typeof crudo.abiertos === 'object' ? crudo.abiertos : {},
      };
    }
  } catch { /* sin almacenamiento: seguimos igual, sin recordar */ }
  return { visto: false, abiertos: {} };
}

function guardarEstado() {
  if (!ES_GITHUB_PAGES) return;
  try { localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(estado)); } catch { /* idem */ }
}

/* ---------- Pantallas ---------- */
function mostrarIntro() {
  el.calendario.hidden = true;
  el.intro.hidden = false;
  window.scrollTo(0, 0);
}

function mostrarCalendario() {
  el.intro.hidden = true;
  el.calendario.hidden = false;
  window.scrollTo(0, 0);
}

function llenarIntro() {
  const c = datos.config ?? {};
  if (c.titulo) {
    document.title = c.titulo;
  }
  el.bienvenida.textContent = c.bienvenida ?? '';
  el.bienvenida.hidden = !c.bienvenida;
  el.pasos.replaceChildren(
    ...(c.pasos ?? []).map((texto) => {
      const li = document.createElement('li');
      li.textContent = texto;
      return li;
    })
  );
}

function dibujarGrilla() {
  const botones = datos.dias.map((p) => {
    const abierto = estado.abiertos[p.d];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = abierto ? 'puerta abierta' : 'puerta';
    b.dataset.dia = p.d;
    b.setAttribute('aria-label', `Día ${p.d}, ${abierto ? 'abierto' : 'con candado'}`);

    const num = document.createElement('span');
    num.className = 'num';
    num.textContent = p.d;

    const icono = document.createElement('span');
    icono.className = 'icono';
    if (abierto) icono.textContent = abierto.emoji || '🎁';
    else icono.innerHTML = CANDADO;

    b.append(num, icono);
    b.addEventListener('click', () => abrirDia(p));
    b.addEventListener('animationend', () => b.classList.remove('recien'));
    return b;
  });
  el.grilla.replaceChildren(...botones);
}

/* ---------- Ventana del casillero ---------- */
function vista(nombre) {
  el.vistaCargando.hidden = nombre !== 'cargando';
  el.vistaClave.hidden = nombre !== 'clave';
  el.vistaContenido.hidden = nombre !== 'contenido';
}

function abrirVentana() {
  if (!el.dialogo.open) el.dialogo.showModal();
}

function mostrarFormulario(p) {
  el.claveDia.textContent = p.d;
  el.dialogo.setAttribute('aria-label', `Día ${p.d}: contraseña`);
  el.clave.value = '';
  el.error.textContent = '';
  vista('clave');
  abrirVentana();
  el.clave.focus();
}

function mostrarContenido(p, c) {
  el.dialogo.setAttribute('aria-label', `Día ${p.d}: ${c.titulo}`);
  el.cDia.textContent = p.d;
  el.cEmoji.textContent = c.emoji || '🎁';
  el.cTitulo.textContent = c.titulo;

  el.cMensaje.replaceChildren(
    ...String(c.mensaje)
      .split(/\n{2,}/)
      .map((parrafo) => {
        const pEl = document.createElement('p');
        pEl.textContent = parrafo.trim();
        return pEl;
      })
  );

  if (c.imagen && c.imagen.startsWith('data:image/')) {
    el.cImagen.src = c.imagen;
    el.cImagen.alt = c.imagenAlt ?? '';
    el.cImagen.hidden = false;
  } else {
    el.cImagen.removeAttribute('src');
    el.cImagen.hidden = true;
  }

  if (c.enlace && /^https?:\/\//i.test(c.enlace.url)) {
    el.cEnlace.href = c.enlace.url;
    el.cEnlace.textContent = c.enlace.texto;
    el.cEnlace.hidden = false;
  } else {
    el.cEnlace.hidden = true;
  }

  vista('contenido');
  abrirVentana();
}

async function abrirDia(p) {
  actual = p;
  const guardado = estado.abiertos[p.d];
  if (guardado) {
    vista('cargando');
    abrirVentana();
    const contenido = await descifrar(p, guardado.clave, datos.iter);
    if (actual !== p) return; // cerró la ventana o abrió otro día mientras tanto
    if (contenido) {
      mostrarContenido(p, contenido);
      return;
    }
    delete estado.abiertos[p.d]; // la contraseña guardada ya no sirve
    guardarEstado();
    dibujarGrilla();
  }
  mostrarFormulario(p);
}

el.form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!actual || ocupado) return;

  const escrita = el.clave.value;
  if (!normalizar(escrita)) {
    mostrarError('Escribí la contraseña que está en el papelito.');
    return;
  }

  const p = actual;
  ocupado = true;
  el.btnAbrir.disabled = true;
  el.btnAbrir.textContent = 'Abriendo…';
  const contenido = await descifrar(p, escrita, datos.iter);
  ocupado = false;
  el.btnAbrir.disabled = false;
  el.btnAbrir.textContent = 'Abrir';

  if (!contenido) {
    mostrarError('Esa no es la contraseña de este día. Revisá el papelito.');
    el.clave.select();
    return;
  }

  estado.abiertos[p.d] = { clave: escrita, emoji: contenido.emoji || '🎁' };
  guardarEstado();
  animarDia = p.d;
  dibujarGrilla();
  if (actual === p) mostrarContenido(p, contenido);
});

function mostrarError(texto) {
  el.error.classList.remove('sacudir');
  void el.error.offsetWidth; // reinicia la animación
  el.error.textContent = texto;
  el.error.classList.add('sacudir');
}

function cerrarVentana() {
  if (!el.dialogo.open) return;
  el.clave.blur();
  el.dialogo.close();
}

function enlazarCierreTactil(boton) {
  if (!boton) return;
  let inicio = null;
  boton.addEventListener('mousedown', (e) => e.preventDefault());
  boton.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    inicio = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  boton.addEventListener('touchend', (e) => {
    if (!inicio) return;
    const t = e.changedTouches[0];
    const dist = Math.hypot(t.clientX - inicio.x, t.clientY - inicio.y);
    inicio = null;
    if (dist < 18) {
      e.preventDefault();
      cerrarVentana();
    }
  });
  boton.addEventListener('click', cerrarVentana);
}

enlazarCierreTactil(el.cerrar);
enlazarCierreTactil(el.cancelar);

let toqueFondo = null;
el.dialogo.addEventListener('touchstart', (e) => {
  if (e.target === el.dialogo) {
    const t = e.changedTouches[0];
    toqueFondo = { x: t.clientX, y: t.clientY };
  } else {
    toqueFondo = null;
  }
}, { passive: true });
el.dialogo.addEventListener('touchend', (e) => {
  if (toqueFondo && e.target === el.dialogo) {
    const t = e.changedTouches[0];
    const dist = Math.hypot(t.clientX - toqueFondo.x, t.clientY - toqueFondo.y);
    toqueFondo = null;
    if (dist < 16) {
      e.preventDefault();
      cerrarVentana();
    }
  } else {
    toqueFondo = null;
  }
});
el.dialogo.addEventListener('click', (e) => {
  if (e.target === el.dialogo) cerrarVentana();
});
el.dialogo.addEventListener('close', () => {
  actual = null;
  el.clave.value = '';
  if (animarDia !== null) {
    const boton = el.grilla.querySelector(`[data-dia="${animarDia}"]`);
    if (boton) boton.classList.add('recien');
    animarDia = null;
  }
});

/* ---------- Botones generales ---------- */
el.empezar.addEventListener('click', () => {
  estado.visto = true;
  guardarEstado();
  mostrarCalendario();
});
el.verIntro.addEventListener('click', mostrarIntro);

/* ---------- Juego final (se habilita en una fecha) ---------- */
// La hora sale del servidor (encabezado Date), no del reloj del dispositivo:
// así cambiar la hora del celular no adelanta el juego.
const ahora = () => Date.now() + desfase;

const formatoFecha = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'America/Argentina/Buenos_Aires',
});

let momentoJuego = NaN;
let relojJuego = null;

function formatoFalta(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const dos = (n) => String(n).padStart(2, '0');
  const dias = d > 0 ? `${d} ${d === 1 ? 'día' : 'días'} ` : '';
  return `${dias}${dos(h)} h ${dos(m)} min ${dos(s)} s`;
}

function actualizarJuego() {
  const falta = momentoJuego - ahora();
  if (falta > 0) {
    el.juegoFinal.classList.remove('lista');
    el.juegoTitulo.textContent = 'Regalo debajo del arbolito';
    el.juegoTitulo.hidden = false;
    el.juegoDescripcion.textContent = `Se habilita el ${formatoFecha.format(momentoJuego)}. Faltan ${formatoFalta(falta)}.`;
    el.juegoBtn.textContent = 'Bloqueado';
    el.juegoBtn.disabled = true;
    return;
  }
  clearInterval(relojJuego);
  relojJuego = null;
  el.juegoFinal.classList.add('lista');
  el.juegoTitulo.textContent = datos.config.juego.titulo ?? 'El cuarto Rey';
  el.juegoTitulo.hidden = false;
  el.juegoDescripcion.textContent = datos.config.juego.descripcion ?? '¡Feliz Navidad!';
  el.juegoBtn.textContent = 'Jugar';
  el.juegoBtn.disabled = false;
}

function configurarJuego() {
  const cfg = datos.config?.juego;
  momentoJuego = cfg ? Date.parse(cfg.desbloqueo) : NaN;
  if (!cfg || Number.isNaN(momentoJuego)) {
    if (cfg) console.warn('config.juego.desbloqueo no es una fecha válida.');
    el.juegoFinal.hidden = true;
    return;
  }
  el.juegoFinal.hidden = false;

  relojJuego = setInterval(actualizarJuego, 1000);
  actualizarJuego();
}

el.juegoBtn.addEventListener('click', () => {
  if (!(ahora() >= momentoJuego)) return;
  window.location.href = 'game.html';
});

/* ---------- Música navideña aleatoria sin repetición (siempre activa, sin controles ni título) ---------- */
let reproductor = null;

function mezclarCanciones(lista, evitarPrimera = null) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  if (evitarPrimera && copia.length > 1 && copia[0] === evitarPrimera) {
    const k = 1 + Math.floor(Math.random() * (copia.length - 1));
    [copia[0], copia[k]] = [copia[k], copia[0]];
  }
  return copia;
}

function obtenerSiguienteCancion() {
  let cola = [];
  let ultima = null;
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_MUSICA));
    if (guardado && Array.isArray(guardado.cola)) {
      cola = guardado.cola.filter((c) => CANCIONES.includes(c));
      ultima = guardado.ultima ?? null;
    }
  } catch { /* sin almacenamiento */ }

  if (cola.length === 0) {
    cola = mezclarCanciones(CANCIONES, ultima);
  }

  const elegida = cola.shift();
  try {
    localStorage.setItem(CLAVE_MUSICA, JSON.stringify({ cola, ultima: elegida }));
  } catch { /* idem */ }

  return elegida;
}

function iniciarMusica() {
  if (!CANCIONES.length) return;
  const rutaInicial = obtenerSiguienteCancion();

  reproductor = new Audio(encodeURI(rutaInicial));
  reproductor.volume = 0.65;

  // Cuando termina una canción, pasa automáticamente a la siguiente de la cola sin repetir
  reproductor.addEventListener('ended', () => {
    const sigRuta = obtenerSiguienteCancion();
    reproductor.src = encodeURI(sigRuta);
    reproductor.play().catch(() => {});
  });

  const intentarReproducir = () => {
    if (!reproductor || !reproductor.paused) return;
    reproductor.play().then(() => {
      quitarDesbloqueoAudio();
    }).catch(() => {});
  };

  const EventosInteraccion = ['click', 'touchstart', 'keydown'];
  function quitarDesbloqueoAudio() {
    EventosInteraccion.forEach((ev) => document.removeEventListener(ev, intentarReproducir));
  }
  EventosInteraccion.forEach((ev) => document.addEventListener(ev, intentarReproducir, { passive: true }));

  intentarReproducir();
}

/* ---------- Arranque ---------- */
async function iniciar() {
  if (location.protocol !== 'file:') {
    try {
      const respuesta = await fetch(`data.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      const horaServidor = Date.parse(respuesta.headers.get('Date') ?? '');
      if (!Number.isNaN(horaServidor)) desfase = horaServidor - Date.now();
      datos = await respuesta.json();
    } catch {
      datos = window.DATOS_ADVIENTO ?? null;
    }
  } else {
    datos = window.DATOS_ADVIENTO ?? null;
  }

  if (!datos) {
    el.estado.textContent = 'No se pudo cargar el calendario. Revisá tu conexión y recargá la página.';
    return;
  }
  el.estado.hidden = true;
  llenarIntro();
  dibujarGrilla();
  configurarJuego();
  iniciarMusica();
  if (estado.visto) mostrarCalendario();
  else mostrarIntro();
}

iniciar();
