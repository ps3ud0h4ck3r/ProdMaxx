// The app's own files travel inside the Worker, which writes the version and the icon into them.
import html from '../app/index.html';
import loginHtml from '../app/login.html';
import css from '../app/style.css';
import walkCss from '../app/walk.css';
import diaryCss from '../app/diary.css';
import mapCss from '../app/leaflet.css';
import fourCss from '../app/four.css';
import coverCss from '../app/cover.css';
import app from '../app/app.js';
import four from '../app/four.js';
import fourRules from '../app/four-rules.js';
import cover from '../app/cover.js';
import objects from '../app/objects.js';
import book from '../app/book.js';
import device from '../app/device.js';
import logic from '../app/logic.js';
import motion from '../app/motion.js';
import stage from '../app/stage.js';
import scene from '../app/scene.js';
import opening from '../app/opening.js';
import store from '../app/store.js';
import ear from '../app/ear.js';
import talk from '../app/talk.js';
import walk from '../app/walk.js';
import diary from '../app/diary.js';
import leaflet from '../app/leaflet.js';
import carry from '../app/carry.js';
import reels from '../app/reels.js';
import nudge from '../app/nudge.js';
import pace from '../app/pace.js';
import water from '../app/water.js';
import sw from '../app/sw.js';
import licenses from '../app/fonts/LICENSES.txt';
import icon from '../app/icon.png';
import badge from '../app/badge.png';
import big from '../app/fonts/big-shoulders-display-latin.woff2';
import bigExt from '../app/fonts/big-shoulders-display-latin-ext.woff2';
import mono from '../app/fonts/jetbrains-mono-latin.woff2';
import monoExt from '../app/fonts/jetbrains-mono-latin-ext.woff2';
import text from '../app/fonts/schibsted-grotesk-latin.woff2';
import textExt from '../app/fonts/schibsted-grotesk-latin-ext.woff2';

// Tells Android that the ProdMaxx app may open this site full screen. The fingerprint is of the key that signs the app.
const APP = [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: 'dev.workers.superakash.prodmaxx', sha256_cert_fingerprints: ['12:A0:32:17:22:BF:7A:F2:1A:FE:9E:14:46:2E:49:C9:1D:5B:1A:DB:1E:FE:E9:5B:E1:8C:65:CC:86:58:66:51'] } }];

const JS = 'text/javascript; charset=utf-8';
let made, fill;

export function files(version) {
  if (made) return made;
  let bin = ''; for (const b of new Uint8Array(icon)) bin += String.fromCharCode(b);
  const iconUrl = 'data:image/png;base64,' + btoa(bin);
  fill = page => page.replaceAll('%VERSION%', version).replaceAll('%ICON%', iconUrl);
  const scripts = { stage, scene, opening, app, book, cover, objects, device, ear, four, 'four-rules': fourRules.replace(/^export /gm, ''), logic, motion, nudge, pace: pace.replace(/^export /gm, ''), reels, store, talk, water, walk, diary, leaflet, carry };
  const styles = { style: css, cover: coverCss, four: fourCss, walk: walkCss, diary: diaryCss, leaflet: mapCss };
  const fonts = { 'big-shoulders-display-latin': big, 'big-shoulders-display-latin-ext': bigExt, 'jetbrains-mono-latin': mono, 'jetbrains-mono-latin-ext': monoExt, 'schibsted-grotesk-latin': text, 'schibsted-grotesk-latin-ext': textExt };
  const manifest = {
    id: '/', name: 'ProdMaxx', short_name: 'ProdMaxx', start_url: '/', scope: '/', display: 'standalone', background_color: '#060403', theme_color: '#060403',
    icons: ['any', 'maskable'].map(purpose => ({ src: iconUrl, sizes: '512x512', type: 'image/png', purpose })),
  };
  const keep = ['/', ...Object.keys(styles).map(n => `/${n}.css?v=${version}`), ...Object.keys(scripts).map(n => `/${n}.js?v=${version}`), ...Object.keys(fonts).map(n => `/fonts/${n}.woff2`)];
  made = {
    '/': { type: 'text/html; charset=utf-8', body: fill(html) },
    '/sw.js': { type: JS, body: sw.replace('%VERSION%', version).replace('%FILES%', JSON.stringify(keep)) },
    '/manifest.webmanifest': { type: 'application/manifest+json', body: JSON.stringify(manifest) },
    '/.well-known/assetlinks.json': { type: 'application/json', body: JSON.stringify(APP) },
    '/icon.png': { type: 'image/png', body: icon },
    '/badge.png': { type: 'image/png', body: badge },
    '/fonts/LICENSES.txt': { type: 'text/plain; charset=utf-8', body: licenses },
  };
  for (const n in scripts) made[`/${n}.js`] = { type: JS, body: scripts[n] };
  for (const n in styles) made[`/${n}.css`] = { type: 'text/css; charset=utf-8', body: styles[n] };
  for (const n in fonts) made[`/fonts/${n}.woff2`] = { type: 'font/woff2', body: fonts[n] };
  return made;
}

export function login(version, body) {
  files(version);
  return fill(loginHtml).replace('%BODY%', () => body);
}
