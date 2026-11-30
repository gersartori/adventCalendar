# Calendario de adviento

Web estática para acompañar un calendario de cartón: 24 casilleros bloqueados con candado que se abren con la contraseña que viene dentro de cada puertita.

- El QR de la tapa se escanea una sola vez y lleva a la web.
- Cada día, la persona abre la puertita, encuentra el regalo y un papelito con una contraseña, y la escribe en la web.
- El contenido de cada día está **cifrado**: aunque alguien abra el código de la página, no puede leer los casilleros sin su contraseña.

## 1. Personalizar el contenido

Editá `fuente/contenido.json`. Tiene dos partes:

**`config`** (es público, no pongas spoilers acá): título, nombre de quien recibe y quien regala, texto de bienvenida y los pasos de la introducción.

**`dias`**: un bloque por día.

| Campo | Qué es |
| --- | --- |
| `dia` | Número, de 1 a 24 |
| `clave` | La contraseña que escribís en el papelito (distinta en cada día) |
| `emoji` | Se muestra en el casillero cuando se abre |
| `titulo` | Título del casillero |
| `mensaje` | Texto. Para separar párrafos, dejá una línea en blanco (`\n\n`) |
| `imagen` | Opcional. Archivo dentro de `fuente/`, por ejemplo `"fotos/dia5.jpg"` |
| `imagenAlt` | Opcional. Descripción de la imagen |
| `enlace` | Opcional. `{ "texto": "Ver video", "url": "https://..." }` |

Las contraseñas no distinguen mayúsculas ni acentos: `Pan Dulce`, `pan dulce` y `pán  dulce` valen lo mismo.

Las imágenes quedan cifradas dentro de `data.json`. Achicalas antes (menos de 400 KB cada una) para que la web cargue rápido con datos móviles.

> Las contraseñas de ejemplo ya están publicadas en este README, así que **tenés que cambiarlas** antes de subir nada.

### El juego final

Debajo de la grilla hay una tarjeta con un juego de memoria (12 parejas) que se habilita en una fecha y hora. Hasta entonces muestra el candado y una cuenta regresiva. Se configura en `config.juego`:

| Campo | Qué es |
| --- | --- |
| `desbloqueo` | Fecha y hora de habilitación, con zona horaria. Argentina es `-03:00`: `"2026-12-24T23:59:00-03:00"` |
| `titulo` | Título de la tarjeta |
| `descripcion` | Texto que aparece cuando ya se puede jugar |
| `mensajeFinal` | Mensaje que aparece al ganar (párrafos separados por una línea en blanco) |

Si borrás `juego` de `config`, la tarjeta no aparece.

**Cómo se calcula la hora:** la web usa la hora del servidor de GitHub (no la del celular), así que cambiar el reloj del teléfono no adelanta el juego. El desbloqueo corre en el navegador y se habilita solo cuando llega la hora, sin recargar.

**Qué no protege:** el juego y `mensajeFinal` están en el código público. Alguien con conocimientos técnicos podría abrirlo sin esperar. Para un regalo alcanza, pero no pongas ahí nada que deba ser secreto de verdad.

**Para probarlo:** poné en `desbloqueo` una fecha pasada (para jugar ya) o dentro de un minuto (para ver la cuenta regresiva), corré `npm run build` y recargá. Antes de publicar, volvé a poner el 24 de diciembre.

## 2. Generar la versión cifrada

Necesitás [Node.js](https://nodejs.org) 18 o más nuevo.

```bash
npm run build
```

Esto lee `fuente/contenido.json` y escribe `data.json`. Repetilo cada vez que cambies algo.

El script avisa si dos días tienen la misma contraseña, si falta algún dato o si una contraseña es muy corta.

## 3. Probarlo en tu computadora

La web no funciona abriendo `index.html` con doble clic (el navegador bloquea la carga de `data.json`). Levantá un servidor local:

```bash
npm run serve
# o, si tenés Python:  python3 -m http.server 8000
```

Para volver a ver la introducción, usá "Borrar mi progreso" al pie de la grilla.

## 4. Publicar en GitHub Pages

1. Creá un repositorio en GitHub (tiene que ser público para usar Pages gratis).
2. Subí todo el contenido de esta carpeta. El archivo `.gitignore` deja afuera `fuente/` a propósito: ahí está el texto sin cifrar y **no se tiene que subir**. Sí tiene que subirse `data.json`.
3. En el repo: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save**.
4. En un minuto o dos la web queda en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

Guardá una copia de `fuente/` en otro lado (por ejemplo en tu nube): es tu única copia del contenido en texto plano.

## 5. Generar el QR de la tapa

```bash
npm install
npm run qr -- https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/
```

Crea `qr/qr.png` y `qr/qr.svg`. Imprimilo a más de 3 cm de lado y probalo con distintos celulares antes de pegarlo.

## Qué tan seguro es

Protege contra la curiosidad: nadie puede espiar los regalos mirando el código ni adivinando direcciones. Pero las contraseñas se pueden probar offline, así que una persona decidida con tiempo podría adivinar una corta (como `estrella`). Para un regalo entre personas que se quieren es más que suficiente; si querés más margen, usá contraseñas de dos o tres palabras.

## Estructura

```
index.html, style.css, app.js   La web
juego.js                        El juego de memoria
cripto.js                       Cifrado (PBKDF2 + AES-GCM, compartido por la web y el script)
data.json                       Contenido cifrado (se publica)
fuente/contenido.json           Contenido en texto plano (NO se publica)
herramientas/construir.mjs      Genera data.json
herramientas/qr.mjs             Genera el QR
```

## Contraseñas de los ejemplos

Solo para probar. Cambialas.

`estrella`, `galletita`, `bufanda`, `muerdago`, `campanita`, `nevada`, `turron`, `pinito`, `guirnalda`, `trineo`, `reno rudolf`, `chocolatada`, `velita`, `cascabel`, `pan dulce`, `sidra`, `medias rojas`, `nochebuena`, `paquete`, `brindis`, `lucecitas`, `abrazo fuerte`, `cabalgata`, `feliz navidad` (días 1 a 24, en ese orden).
