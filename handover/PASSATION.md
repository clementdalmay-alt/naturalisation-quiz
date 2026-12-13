# Passation — Chantier

Mis à jour : 2026-12-13

## État
- Lot 1 fait sur la branche `lot-1` (v0.1), tests au vert (`npm test`, 512 vérifications). Pas encore fusionné dans `main` : publication de la v1 après le lot 2 et le « Vas-y ».
- Structure : `index.html`, `styles.css`, `app.js` (aucun texte en dur), `sw.js` (cache, nom = natq-VERSION), `manifest.webmanifest`, `icones/`, `contenus/` (Contenus), `donnees/questions-test.json`, `tests/run.mjs`.
- Progression : `localStorage` clé `natq.progression` (v:1, ratees, series, parties). `?graine=N` fixe les tirages.
- Écart connu : message de secours « Erreur de chargement. / Pas de réseau. » en dur dans app.js (affiché seulement quand les textes ne se chargent pas).

## Décisions de Clément (13 déc. 2026)
- Première version construite sur les 12 questions TEST fictives de la bible ; les vraies questions viennent de Contenus (`contenus-v1`).
- v1 publiée après les lots 1 et 2 (pour les tests de Clément) ; le lien n'est donné à l'utilisatrice qu'après le lot 4 et les vraies questions.
- Hébergement (13 déc., 4 h 00) : GitHub Pages sur dépôt public, appli installable et utilisable hors ligne (cache) ; progression gardée sur le téléphone (stockage local), plus d'artifact privé pour l'appli. Écart à la règle « réglages dans la base, pas dans le stockage du navigateur » : il n'y a pas de base sur Pages.

## Plan en lots
1. Socle : page unique (HTML + JS + CSS) servie par GitHub Pages, installable (manifeste + cache hors ligne), fichier de contenus, accueil, progression anonyme en stockage local, tests automatiques, 12 questions TEST.
2. Entraînement par partie : 5 parties du livret, correction avec explication et source, questions ratées à revoir.
3. Examen blanc : 40 questions, 45 min, 32/40.
4. Entretien (vouvoiement), Sauvegarder / Restaurer, codes de test.

## Prochain travail
- Planche : https://claude.ai/artifact/DwSgKGmyHnbLiVznb2LUkU.
- Lot 2 (entraînement par partie) après « Vas-y ».
- Dépôt public et Pages activés par Clément le 13 déc. (le proxy de la session bloque github.io : tester en local).

## Commit publié
- aucun
