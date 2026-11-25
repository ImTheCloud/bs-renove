# Supports imprimés

- **Couleurs** : bleu nuit `#0F1626`, bleu clair `#7CBCFF`, jaune marqueur `#FFD447`, blanc.
- **Polices** : Bricolage Grotesque, Figtree et Instrument Serif, en versions statiques (`polices/`), parce que les imprimeurs refusent les polices variables.

| Dossier | Contenu |
|---|---|
| `logo/` | Icône du logo en vectoriel (SVG) |
| `carte-visite/` | Carte de visite au gabarit Vistaprint (88 × 58 mm avec fonds perdus) : PDF vectoriels et PNG à 600 dpi, un fichier par face |
| `logo/impression/` | Logo horizontal et icône, PNG à fond transparent, pour vêtement foncé ou clair |
| `vetements/` | Dos des vêtements (logo, métier, téléphone, site), pour vêtement foncé ou clair |
| `flyer/` | Flyer A5 recto verso, PDF avec fonds perdus et aperçus |
| `panneau/` | Panneau de chantier 120 × 80 cm, PDF et aperçu |
| `presentation/` | Tous les supports présentés sur un même fond |

Refaire les fichiers : `node scripts/exporter-carte-visite.mjs`, `node scripts/exporter-vetements.mjs`, `node scripts/exporter-flyer.mjs` (Google Chrome requis).
