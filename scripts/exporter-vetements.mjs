/**
 * Fabrique les visuels à broder ou imprimer (design/logo/impression et design/vetements) : le logo horizontal, l'icône seule et le dos
 * des vêtements (logo, métier, téléphone, site), pour un vêtement foncé ou clair. PNG à fond transparent.
 * À relancer si le logo ou les infos changent : node scripts/exporter-vetements.mjs (Google Chrome requis).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const police = (nom) => pathToFileURL(path.resolve(`design/polices/${nom}.ttf`)).href;
const donnees = fs.readFileSync('src/data/entreprise.ts', 'utf8');
const champ = (nom) => donnees.match(new RegExp(`${nom}: '([^']+)'`))[1];
const site = new URL(fs.readFileSync('astro.config.mjs', 'utf8').match(/const SITE = '([^']+)'/)[1]);
const svg = fs.readFileSync('design/logo/bs-renove-icone.svg', 'utf8').replace(/^<svg[^>]*>\n?/, '').replace(/<\/svg>\s*$/, '');
const tons = {
  // Vêtement foncé : bleu clair et blanc, comme le mode nuit du site. Vêtement clair : bleu du logo et bleu nuit.
  fonce: { bleu: '#7CBCFF', texte: '#FFFFFF', trait: '#FFD447' },
  clair: { bleu: '#0066B4', texte: '#0F1626', trait: '#FFD447' },
};
const icone = (t, h) => `<svg height="${h}" viewBox="0 0 1116 756" fill="none" style="display:block">${svg.replaceAll('#0066B4', t.bleu).replaceAll('#3A3A3D', t.texte)}</svg>`;
const css = `@font-face{font-family:'Bricolage';src:url(${police('bricolage-800')});font-weight:800}
@font-face{font-family:'Figtree';src:url(${police('figtree-600')});font-weight:600}
@font-face{font-family:'Figtree';src:url(${police('figtree-700')});font-weight:700}
@font-face{font-family:'Instrument';src:url(${police('instrument-serif-italique')});font-style:italic}
*{box-sizing:border-box;margin:0;padding:0}html,body{background:transparent}
body{display:grid;place-items:center}
.logo{display:flex;align-items:flex-end;gap:38px;white-space:nowrap}
.nom{font:800 250px/0.8 Bricolage;letter-spacing:-0.05em;padding-bottom:36px}
.nom i{font:italic 400 270px/0.8 Instrument;letter-spacing:0;margin-left:0.06em}
.dos{display:grid;justify-items:center;width:1520px}
.metier{margin-top:62px;font:600 60px/1 Figtree;letter-spacing:0.24em;text-indent:0.24em;text-transform:uppercase}
.trait{width:100%;height:12px;margin:46px 0 40px}
.tel{font:700 250px/0.9 Figtree;letter-spacing:-0.01em;white-space:nowrap}
.bas{margin-top:36px;font:600 82px/1 Figtree}`;
const logo = (t, h = 330) => `<div class="logo">${icone(t, h)}<span class="nom" style="color:${t.texte}">BS <i style="color:${t.bleu}">Renove</i></span></div>`;
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-vet-'));
// Rendu large, puis rogné au plus près du dessin.
async function rendre(sortie, corps, l, h) {
  const f = path.join(temp, 'p.html');
  fs.writeFileSync(f, `<!doctype html><meta charset="utf-8"><style>${css}body{width:${l}px;height:${h}px}</style>${corps}`);
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', '--force-device-scale-factor=2', `--window-size=${l},${h}`, '--virtual-time-budget=4000', `--screenshot=${path.join(temp, 'p.png')}`, `file://${f}`], { stdio: 'ignore' });
  await sharp(path.join(temp, 'p.png')).trim().png({ compressionLevel: 9 }).toFile(sortie);
}
for (const [nom, t] of Object.entries(tons)) {
  await rendre(`design/logo/impression/bs-renove-logo-${nom}.png`, logo(t), 2200, 480);
  await rendre(`design/logo/impression/bs-renove-icone-${nom}.png`, icone(t, 640), 1100, 760);
  await rendre(`design/vetements/dos-${nom}.png`, `<div class="dos" style="color:${t.texte}">${logo(t, 330)}<p class="metier">Entreprise générale</p><div class="trait" style="background:${t.trait}"></div><p class="tel">${champ('telephoneAffiche')}</p><p class="bas">${`www.${site.hostname}`}</p></div>`, 2200, 1200);
}
