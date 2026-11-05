/**
 * Fabrique la carte de visite de Sergiu Bivol (design/carte-visite) : PDF recto et verso au gabarit Vistaprint
 * (88 × 58 mm, carte finie 85 × 55 mm, fonds perdus 1,5 mm), polices incorporées ; PNG à 600 dpi et image de présentation.
 * Le QR code mène au site. À relancer si le logo ou les infos changent : node scripts/exporter-carte-visite.mjs (Google Chrome requis).
 */
import QRCode from 'qrcode';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const sortie = 'design/carte-visite';
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// Polices statiques, tirées des versions variables du site : les imprimeurs refusent les PDF à polices variables.
const police = (nom) => pathToFileURL(path.resolve(`design/polices/${nom}.ttf`)).href;
const donnees = fs.readFileSync('src/data/entreprise.ts', 'utf8');
const champ = (nom) => donnees.match(new RegExp(`${nom}: '([^']+)'`))[1];
const telephone = champ('telephoneAffiche'), email = champ('email'), nom = champ('gerant');
const site = new URL(fs.readFileSync('astro.config.mjs', 'utf8').match(/const SITE = '([^']+)'/)[1]);

const NUIT = '#0F1626', BLEU = '#7CBCFF', JAUNE = '#FFD447';
const slogan = 'Entreprise générale · Algemene aannemer';

// Icône du logo sur fond sombre : bleu clair et blanc, comme le mode nuit du site.
const icone = fs.readFileSync('design/logo/bs-renove-icone.svg', 'utf8').replace(/^<svg[^>]*>\n?/, '').replace(/<\/svg>\s*$/, '')
  .replaceAll('#0066B4', BLEU).replaceAll('#3A3A3D', '#fff');
const RATIO = 1116 / 756, BASE_TOIT = 580 / 756;

// QR code : modules carrés, fond blanc, marge de 2 modules.
const qr = QRCode.create(site.href, { errorCorrectionLevel: 'M' });
const n = qr.modules.size, marge = 2;
let cases = '';
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(x, y)) cases += `M${x + marge} ${y + marge}h1v1h-1z`;
const qrSvg = `<svg viewBox="0 0 ${n + 2 * marge} ${n + 2 * marge}" style="display:block;width:100%;height:100%"><rect width="100%" height="100%" fill="#fff"/><path d="${cases}" fill="${NUIT}"/></svg>`;

const css = `@font-face{font-family:'Bricolage';src:url(${police('bricolage-800')});font-weight:800}
@font-face{font-family:'Figtree';src:url(${police('figtree-600')});font-weight:100 649}
@font-face{font-family:'Figtree';src:url(${police('figtree-700')});font-weight:650 900}
@font-face{font-family:'Instrument';src:url(${police('instrument-serif-italique')});font-style:italic}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Figtree';-webkit-print-color-adjust:exact;print-color-adjust:exact}
.carte{position:relative;width:91mm;height:61mm;overflow:hidden}
.sur{position:absolute;inset:3mm}`;

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-carte-'));
const page = (corps, extra = '') => `<!doctype html><html><head><meta charset="utf-8"><style>${css}${extra}</style></head><body>${corps}</body></html>`;
function rendre(nomFichier, html, args) {
  const f = path.join(temp, `${nomFichier}.html`);
  fs.writeFileSync(f, html);
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', ...args, `file://${f}`], { stdio: 'ignore' });
}

/** Mesure des textes dans Chrome, polices chargées, pour un corps de 1 mm : encre (décalage à gauche, largeur, hauteur au-dessus
 *  et en dessous de la ligne de base), avance, et position de la ligne de base dans une ligne de hauteur 1. */
function mesurer(textes) {
  const f = path.join(temp, 'mesure.html');
  fs.writeFileSync(f, page(`<script>
const textes = ${JSON.stringify(textes)};
Promise.all(textes.map(([, police]) => document.fonts.load(police.replace('$', '100px')))).then(() => {
  const ctx = document.createElement('canvas').getContext('2d');
  document.title = JSON.stringify(textes.map(([texte, police, espacement = 0]) => {
    ctx.font = police.replace('$', '100px');
    ctx.letterSpacing = espacement * 100 + 'px';
    const m = ctx.measureText(texte), hauteur = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
    return { gauche: -m.actualBoundingBoxLeft / 100, largeur: (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 100, avance: m.width / 100,
      haut: m.actualBoundingBoxAscent / 100, bas: m.actualBoundingBoxDescent / 100, base: ((100 - hauteur) / 2 + m.fontBoundingBoxAscent) / 100 };
  }));
});
</script>`));
  const dom = execFileSync(chrome, ['--headless=new', '--disable-gpu', '--virtual-time-budget=5000', '--dump-dom', `file://${f}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return JSON.parse(dom.match(/<title>(.*?)<\/title>/)[1].replaceAll('&quot;', '"'));
}

const SEMI = '600 $ Figtree', GRAS = '800 $ Bricolage', SERIF = 'italic 400 $ Instrument';
const lien = `www.${site.hostname}`;
const [mLien, mNom, mH, mBS, mRenove] = mesurer([[lien, SEMI], [nom, GRAS, -0.02], ['H', SEMI], ['BS', GRAS, -0.05], ['Renove', SERIF]]);

const mm = (v) => `${v.toFixed(3)}mm`;
const place = (x, y, style, contenu) => `<div style="position:absolute;left:${mm(x)};top:${mm(y)};${style}">${contenu}</div>`;
const texte = (taille, poids, style = '') => `font-size:${mm(taille)};font-weight:${poids};line-height:1;white-space:nowrap;${style}`;

// Logo horizontal, comme sur le site : l'icône, « BS » en gras, « Renove » en italique bleu, posés sur la ligne du toit.
const CORPS = 0.74, ECART = 0.14, ESPACE = 0.2;
const largeurMot = (mBS.avance + ESPACE + mRenove.avance) * CORPS;
const hauteurLogo = (largeur) => largeur / (RATIO + ECART + largeurMot);
function logo(largeur) {
  const h = hauteurLogo(largeur), corps = h * CORPS, x = h * (RATIO + ECART), base = h * BASE_TOIT;
  return `<div style="position:relative;width:${mm(largeur)};height:${mm(h)}">
<svg viewBox="0 0 1116 756" fill="none" style="position:absolute;left:0;top:0;width:${mm(h * RATIO)};height:${mm(h)}">${icone}</svg>
${place(x, base - mBS.base * corps, `font-family:Bricolage;${texte(corps, 800, 'letter-spacing:-.05em')}`, 'BS')}
${place(x + (mBS.avance + ESPACE) * corps, base - mRenove.base * corps, `font-family:Instrument;font-style:italic;color:${BLEU};${texte(corps, 400)}`, 'Renove')}</div>`;
}

/** Maisons du logo répétées sur toute la carte (une seule en jaune). Unités : mm. */
function maisons(teinte, { jaune, masque }) {
  const l = 12.25, h = 8.6, toit = 3.4, pasX = 13.8, pasY = 8.4;
  const forme = (x, y, fill) => `<path d="M${x.toFixed(2)} ${(y + toit).toFixed(2)}l${l / 2} ${-toit}l${l / 2} ${toit}v${h - toit}h${-l}z" fill="${fill}"/>`;
  let r = '', j1 = '';
  for (let y = -3, j = 0; y < 61; y += pasY, j++) for (let x = (j % 2 ? -pasX / 2 : 0), i = 0; x < 91; x += pasX, i++) {
    if (j === jaune[1] && i === jaune[0]) j1 = forme(x, y, JAUNE);
    else r += forme(x, y, teinte);
  }
  const svg = (contenu, style = '') => `<svg viewBox="0 0 91 61" style="position:absolute;inset:0;width:91mm;height:61mm;${style}">${contenu}</svg>`;
  return svg(r, masque) + svg(j1);
}

const carte = (contenu) => `<div class="carte" style="background:${NUIT};color:#fff">${contenu}</div>`;
const sur = (style, contenu) => `<div class="sur" style="${style}">${contenu}</div>`;

// Recto : mur de maisons et logo centré. 91 × 61 mm : 3 mm de fonds perdus de chaque côté.
const recto = carte(`${maisons('#182136', { jaune: [5, 6], masque: '-webkit-mask-image:radial-gradient(ellipse 62% 70% at 50% 50%,transparent 38%,#000 92%)' })}
${sur('display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5mm', `${logo(58)}
<div style="width:9mm;height:.5mm;background:${JAUNE}"></div>
<div style="font-size:2.1mm;font-weight:600;letter-spacing:.2em;text-transform:uppercase">${slogan}</div>`)}`);

// Verso : grille à deux colonnes, en mm sur la carte de 91 × 61 (contenu entre x 8 et 83, y 8 et 53, soit 5 mm du bord fini).
// En haut, le logo à gauche et le nom à droite, posés sur la même ligne de base ; le trait jaune passe sous les jambages du nom.
// En bas, le QR code et le lien du site, exactement aussi large que lui ; les infos commencent au haut du QR code et finissent
// sur la ligne de base du lien, écrites dans le même corps que lui.
const gauche = 8, droite = 83, haut = 8, bas = 53, gouttiere = 7;
const colonne = (droite - gauche - gouttiere) / 2, droiteX = gauche + colonne + gouttiere;
const hLogo = hauteurLogo(colonne), baseLogo = haut + hLogo * BASE_TOIT, logoBas = haut + hLogo;
const corpsNom = colonne / mNom.largeur, corpsEtiquette = 1.5;
const tailleQr = (bas - logoBas - 6 - 1.8) / (1 + (mLien.haut + mLien.bas) / mLien.largeur), corps = tailleQr / mLien.largeur;
const baseLien = bas - mLien.bas * corps;
const qrHaut = baseLien - mLien.haut * corps - 1.8 - tailleQr;
const filet = '<div style="height:.25mm;background:rgba(255,255,255,.2)"></div>';
const info = (etiquette, valeur) => `<div><div style="${texte(corpsEtiquette, 600, 'letter-spacing:.2em;text-transform:uppercase;opacity:.6;margin-bottom:1.2mm')}">${etiquette}</div><div style="${texte(corps, 600, 'line-height:1.2')}">${valeur}</div></div>`;
const infosHaut = qrHaut - (mH.base - mH.haut) * corpsEtiquette, infosBas = baseLien + (1.1 - mH.base) * corps;

const verso = carte(`
${place(gauche, haut, '', logo(colonne))}
${place(droiteX - mNom.gauche * corpsNom, baseLogo - mNom.base * corpsNom, `font-family:Bricolage;${texte(corpsNom, 800, 'letter-spacing:-.02em')}`, nom)}
${place(droiteX, baseLogo + mNom.bas * corpsNom + 0.8, `width:7mm;height:.45mm;background:${JAUNE}`, '')}
${place(gauche, qrHaut, `width:${mm(tailleQr)};height:${mm(tailleQr)};border-radius:1.2mm;overflow:hidden`, qrSvg)}
${place(gauche - mLien.gauche * corps, baseLien - mLien.base * corps, texte(corps, 600), lien)}
${place(droiteX, infosHaut, `width:${mm(droite - droiteX)};height:${mm(infosBas - infosHaut)};display:flex;flex-direction:column;justify-content:space-between`,
  `${info('Tel.', telephone)}${filet}${info('Email', email)}${filet}${info('Siège · Zetel', 'Welle (Denderleeuw)<br>Belgique · België')}`)}`);

fs.rmSync(sortie, { recursive: true, force: true });
fs.mkdirSync(sortie, { recursive: true });
const px = (v) => Math.round(v * 3.7795);

// Gabarit Vistaprint : 88 × 58 mm (carte finie 85 × 55 mm, 1,5 mm de fonds perdus). On rogne 1,5 mm de la mise en page de 91 × 61 mm.
const feuille = (face) => `<div style="position:relative;width:88mm;height:58mm;overflow:hidden"><div style="position:absolute;left:-1.5mm;top:-1.5mm">${face}</div></div>`;
// Un fichier par face (Vistaprint importe mieux une page à la fois) : PDF vectoriel et PNG à 600 dpi, au gabarit exact.
for (const [face, html] of [['recto', recto], ['verso', verso]]) {
  rendre(`${face}-pdf`, page(feuille(html), '@page{size:88mm 58mm;margin:0}'),
    ['--no-pdf-header-footer', `--print-to-pdf=${path.resolve(sortie, `carte-visite-${face}.pdf`)}`]);
  rendre(`${face}-impression`, page(`<div style="width:${px(88)}px;height:${px(58)}px">${feuille(html)}</div>`, 'html,body{margin:0}'),
    [`--screenshot=${path.resolve(sortie, `carte-visite-${face}-600dpi.png`)}`, `--window-size=${px(88)},${px(58)}`, '--force-device-scale-factor=6.25']);
}

// PNG de chaque face pour la présentation (91 × 61 mm).
for (const [face, html] of [['recto', recto], ['verso', verso]]) {
  rendre(face, page(`<div style="width:${px(91)}px;height:${px(61)}px;overflow:hidden">${html}</div>`, 'html,body{margin:0}'),
    [`--screenshot=${path.resolve(sortie, `carte-visite-${face}.png`)}`, `--window-size=${px(91)},${px(61)}`, '--force-device-scale-factor=3.125']);
}

// Présentation : les deux faces posées sur une table, légèrement décalées.
const ombre = 'box-shadow:0 .3mm .6mm rgba(15,22,38,.18),0 4mm 9mm rgba(15,22,38,.22),0 9mm 22mm rgba(15,22,38,.14)';
const vignette = (face, style) => `<div style="position:absolute;width:85mm;height:55mm;border-radius:1.2mm;overflow:hidden;${ombre};${style}"><img src="${pathToFileURL(path.resolve(sortie, `carte-visite-${face}.png`)).href}" style="position:absolute;left:-3mm;top:-3mm;width:91mm;height:61mm"></div>`;
rendre('presentation', page(`<div style="position:relative;width:210mm;height:140mm;background:radial-gradient(120% 120% at 30% 20%,#F5F2EC,#E3DDD1)">
${vignette('verso', 'left:106mm;top:66mm;transform:rotate(5deg)')}${vignette('recto', 'left:14mm;top:20mm;transform:rotate(-4deg)')}</div>`, 'html,body{margin:0}'),
  [`--screenshot=${path.resolve(sortie, 'carte-visite-presentation.png')}`, `--window-size=${px(210)},${px(140)}`, '--force-device-scale-factor=2']);

fs.rmSync(temp, { recursive: true });
