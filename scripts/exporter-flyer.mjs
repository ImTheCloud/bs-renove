/**
 * Fabrique les supports de BS Renove à partir des textes et des photos du site : flyer A5 recto verso et panneau de chantier (120 × 80 cm).
 * PNG pour les aperçus, PDF avec 3 mm de fonds perdus pour l'imprimeur. La maison en coupe (design/flyer/maison-en-coupe.png) est celle du site.
 * À relancer si le logo, les métiers ou les infos changent : node scripts/exporter-flyer.mjs (Google Chrome requis).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url = (p) => pathToFileURL(path.resolve(p)).href;
const police = (nom) => url(`design/polices/${nom}.ttf`);
const telephone = fs.readFileSync('src/data/entreprise.ts', 'utf8').match(/telephoneAffiche: '([^']+)'/)[1];
const NUIT = '#0F1626', BLEU = '#0066B4', BLEU_CLAIR = '#7CBCFF', JAUNE = '#FFD447', PAPIER = '#F5F2EC';
// Les onze métiers, avec les noms courts du site.
const metiers = ['Rénovation complète', 'Salles de bain', 'Cuisines', 'Carrelage', 'Terrasses et jardins', 'Escaliers', 'Toiture', 'Maçonnerie et extensions', 'Plomberie', 'Électricité', 'Peinture et finitions'];
const svg = fs.readFileSync('design/logo/bs-renove-icone.svg', 'utf8').replace(/^<svg[^>]*>\n?/, '').replace(/<\/svg>\s*$/, '');
const logo = (fonce, h) => `<div style="display:flex;align-items:flex-end;gap:calc(${h} * .12);white-space:nowrap"><svg style="height:${h};display:block" viewBox="0 0 1116 756" fill="none">${fonce ? svg.replaceAll('#0066B4', BLEU_CLAIR).replaceAll('#3A3A3D', '#fff') : svg.replaceAll('#3A3A3D', NUIT)}</svg><span style="font:800 calc(${h} * .72)/.8 Bricolage;letter-spacing:-.05em;padding-bottom:calc(${h} * .1);color:${fonce ? '#fff' : NUIT}">BS <i style="font:italic 400 calc(${h} * .78)/.8 Instrument;letter-spacing:0;color:${fonce ? BLEU_CLAIR : BLEU}">Renove</i></span></div>`;
const qr = (c) => `<img src="${url('docs/qr-code/qr-bsrenovesrl.svg')}" style="width:${c};height:${c};display:block">`;
const maison = (style) => `<img src="${url('design/flyer/maison-en-coupe.png')}" style="position:absolute;${style}">`;
const css = `@font-face{font-family:'Bricolage';src:url(${police('bricolage-800')});font-weight:800}@font-face{font-family:'Figtree';src:url(${police('figtree-600')});font-weight:100 649}@font-face{font-family:'Figtree';src:url(${police('figtree-700')});font-weight:650 900}@font-face{font-family:'Instrument';src:url(${police('instrument-serif-italique')});font-style:italic}
*{box-sizing:border-box;margin:0;padding:0}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Figtree;color:${NUIT}}
.page{position:relative;overflow:hidden;background:${PAPIER}}.couvre{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.grille{position:absolute;inset:0;background-image:linear-gradient(rgb(15 22 38/.045) .2mm,transparent .2mm),linear-gradient(90deg,rgb(15 22 38/.045) .2mm,transparent .2mm);background-size:9mm 9mm}`;
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-flyer-'));
// l et h : le format fini en mm. Le dessin déborde de 3 mm de chaque côté.
function rendre(dossier, nom, corps, l, h, echelle = 1) {
  fs.mkdirSync(dossier, { recursive: true });
  const L = l + 6, H = h + 6, f = path.join(temp, 'p.html');
  const html = (bord) => `<!doctype html><meta charset="utf-8"><style>${css}@page{size:${L}mm ${H}mm;margin:0}.page{width:${L}mm;height:${H}mm;${bord}}</style><div class="page">${corps}</div>`;
  fs.writeFileSync(f, html(''));
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=5000', `--print-to-pdf=${path.resolve(dossier, `${nom}.pdf`)}`, `file://${f}`], { stdio: 'ignore' });
  fs.writeFileSync(f, html('margin:-3mm'));
  const px = (mm) => Math.round(mm * 96 / 25.4);
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--force-device-scale-factor=${echelle}`, `--window-size=${px(l)},${px(h)}`, '--virtual-time-budget=5000', `--screenshot=${path.resolve(dossier, `${nom}.png`)}`, `file://${f}`], { stdio: 'ignore' });
}
const titre = (t, c = NUIT) => `font:800 ${t}/.94 Bricolage;letter-spacing:-.045em;color:${c}`;
const serif = (t, c) => `font:italic 400 ${t}/.94 Instrument;letter-spacing:-.01em;color:${c}`;

rendre('design/flyer', 'flyer-recto', `
  <div class="grille"></div>
  <div style="position:absolute;left:13mm;top:14mm">${logo(false, '12mm')}</div>
  <div style="position:absolute;left:13mm;top:34mm"><p style="${titre('16.4mm')}">Votre maison,<br><span style="${serif('18mm', BLEU)}">refaite</span><br><span style="padding:0 2mm;margin-left:-2mm;background:linear-gradient(${JAUNE},${JAUNE}) 0 88%/100% 5mm no-repeat">de A à Z.</span></p></div>
  ${maison('right:8mm;width:118mm;bottom:40mm')}
  <div style="position:absolute;left:0;right:0;bottom:0;height:37mm;background:${NUIT}"></div>
  <div style="position:absolute;left:0;right:0;bottom:37mm;height:5mm;background:repeating-linear-gradient(115deg,${JAUNE} 0 9mm,${NUIT} 9mm 11.5mm)"></div>
  <div style="position:absolute;left:13mm;right:13mm;bottom:11.5mm;display:flex;align-items:center;justify-content:space-between;color:#fff"><div><p style="font-weight:600;font-size:3.7mm;color:${BLEU_CLAIR}">Entreprise générale, de Welle à toute la Belgique</p><p style="margin-top:1.6mm;font-weight:700;font-size:9.6mm;letter-spacing:-.01em;line-height:1">${telephone}</p></div><div style="padding:1.4mm;border-radius:2mm;background:#fff">${qr('18mm')}</div></div>`, 148, 210, 2.2);

rendre('design/flyer', 'flyer-verso', `
  <div class="grille"></div>
  <div style="position:absolute;left:13mm;right:13mm;top:14mm">
    <p style="${titre('10.6mm')}">Tout ce qu’une<br>maison <span style="${serif('11.6mm', BLEU)}">demande.</span></p>
    <ul style="columns:2;column-gap:7mm;margin-top:6mm;list-style:none">${metiers.map((m) => `<li style="break-inside:avoid;display:flex;gap:2.2mm;align-items:center;padding:1.75mm 0;border-bottom:.25mm solid rgb(15 22 38/.14);font-weight:600;font-size:3.75mm"><span style="flex:none;width:2.6mm;height:2.6mm;border-radius:50%;background:${JAUNE};box-shadow:inset 0 0 0 .7mm ${NUIT}"></span>${m}</li>`).join('')}</ul>
  </div>
  <div style="position:absolute;left:13mm;right:13mm;top:95mm;display:grid;grid-template-columns:1fr 1fr;gap:2mm;height:70mm">
    ${[['avant-1', 'Avant'], ['apres-1', 'Après']].map(([p, t]) => `<figure style="position:relative;overflow:hidden;border-radius:2.6mm"><img class="couvre" src="${url(`src/assets/projets/cuisine-ilot/${p}.jpg`)}"><figcaption style="position:absolute;left:2.4mm;top:2.4mm;padding:1mm 2.6mm;border-radius:4mm;background:${t === 'Après' ? JAUNE : '#fff'};font-weight:700;font-size:2.9mm;letter-spacing:.04em">${t}</figcaption></figure>`).join('')}
  </div>
  <div style="position:absolute;left:0;right:0;bottom:0;height:42mm;background:${NUIT}"></div>
  <div style="position:absolute;left:13mm;right:13mm;bottom:12mm;display:flex;align-items:center;justify-content:space-between;color:#fff"><div>${logo(true, '10mm')}<p style="margin-top:3mm;font-weight:600;font-size:3.6mm;color:${BLEU_CLAIR}">Devis gratuit et détaillé</p></div><div style="text-align:right;font-weight:600;font-size:3.5mm;line-height:1.5"><b style="font-weight:700;font-size:6.2mm">${telephone}</b><br>www.bsrenovesrl.com</div></div>`, 148, 210, 2.2);

rendre('design/panneau', 'panneau-chantier', `
  <div style="position:absolute;inset:0;background:${NUIT}"></div>
  <div style="position:absolute;left:0;right:0;bottom:0;height:62mm;background:repeating-linear-gradient(115deg,${JAUNE} 0 92mm,${NUIT} 92mm 122mm)"></div>
  <div style="position:absolute;left:78mm;top:104mm">${logo(true, '158mm')}</div>
  <p style="position:absolute;left:80mm;top:326mm;color:#fff;font-weight:600;font-size:42mm;letter-spacing:.16em;text-transform:uppercase">Entreprise générale</p>
  <div style="position:absolute;left:78mm;right:78mm;top:414mm;height:6mm;background:${JAUNE}"></div>
  <p style="position:absolute;left:76mm;top:452mm;color:#fff;font-weight:700;font-size:160mm;letter-spacing:-.02em;line-height:1;white-space:nowrap">${telephone}</p>
  <p style="position:absolute;left:80mm;top:632mm;color:${BLEU_CLAIR};font-weight:600;font-size:54mm">www.bsrenovesrl.com</p>
  <div style="position:absolute;right:78mm;top:78mm;padding:11mm;border-radius:14mm;background:#fff">${qr('178mm')}</div>`, 1200, 800, 0.42);
