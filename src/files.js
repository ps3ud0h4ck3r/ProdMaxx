// The app's own files travel inside the Worker, which writes the version and the icon into them.
import html from '../app/index.html';
import loginHtml from '../app/login.html';
import css from '../app/style.css';
import app from '../app/app.js';
import device from '../app/device.js';
import logic from '../app/logic.js';
import motion from '../app/motion.js';
import store from '../app/store.js';
import ear from '../app/ear.js';
import talk from '../app/talk.js';
import sw from '../app/sw.js';
import licenses from '../app/fonts/LICENSES.txt';
import icon from '../app/icon.png';
import big from '../app/fonts/big-shoulders-display-latin.woff2';
import bigExt from '../app/fonts/big-shoulders-display-latin-ext.woff2';
import mono from '../app/fonts/jetbrains-mono-latin.woff2';
import monoExt from '../app/fonts/jetbrains-mono-latin-ext.woff2';
import text from '../app/fonts/schibsted-grotesk-latin.woff2';
import textExt from '../app/fonts/schibsted-grotesk-latin-ext.woff2';

const JS = 'text/javascript; charset=utf-8';
let made, fill;

export function files(version) {
  if (made) return made;
  let bin = ''; for (const b of new Uint8Array(icon)) bin += String.fromCharCode(b);
  const iconUrl = 'data:image/png;base64,' + btoa(bin);
  fill = page => page.replaceAll('%VERSION%', version).replaceAll('%ICON%', iconUrl);
  const scripts = { app, device, ear, logic, motion, store, talk };
  const fonts = { 'big-shoulders-display-latin': big, 'big-shoulders-display-latin-ext': bigExt, 'jetbrains-mono-latin': mono, 'jetbrains-mono-latin-ext': monoExt, 'schibsted-grotesk-latin': text, 'schibsted-grotesk-latin-ext': textExt };
  const manifest = {
    id: '/', name: 'ProdMaxx', short_name: 'ProdMaxx', start_url: '/', scope: '/', display: 'standalone', background_color: '#060403', theme_color: '#060403',
    icons: ['any', 'maskable'].map(purpose => ({ src: iconUrl, sizes: '512x512', type: 'image/png', purpose })),
  };
  const keep = ['/', `/style.css?v=${version}`, ...Object.keys(scripts).map(n => `/${n}.js?v=${version}`), ...Object.keys(fonts).map(n => `/fonts/${n}.woff2`)];
  made = {
    '/': { type: 'text/html; charset=utf-8', body: fill(html) },
    '/style.css': { type: 'text/css; charset=utf-8', body: css },
    '/sw.js': { type: JS, body: sw.replace('%VERSION%', version).replace('%FILES%', JSON.stringify(keep)) },
    '/manifest.webmanifest': { type: 'application/manifest+json', body: JSON.stringify(manifest) },
    '/fonts/LICENSES.txt': { type: 'text/plain; charset=utf-8', body: licenses },
  };
  for (const n in scripts) made[`/${n}.js`] = { type: JS, body: scripts[n] };
  for (const n in fonts) made[`/fonts/${n}.woff2`] = { type: 'font/woff2', body: fonts[n] };
  return made;
}

export function login(version, body) {
  files(version);
  return fill(loginHtml).replace('%BODY%', () => body);
}
