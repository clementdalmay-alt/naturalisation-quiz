# Passation — Chantier

Mis à jour : 2026-12-19

## État
- v1.4 publiée sur `main` le 19/12/2026 : contenus-v2 intégrés (277 QCM + 15 entretien, liste officielle couverte 259/259 ; 5 questions hors livret à source « liste »). D1 (tests) fait, D2 sans objet. Tests au vert (5000 vérifications). Sauvegarde d'avant intégration : branche `sauvegarde-v1.3`.
- v1.3 publiée sur `main` (GitHub Pages) le 14/12/2026 : contenus-v1 intégrés (175 vraies questions), demandes D1 à D4 faites. Tests au vert (`npm test`, 3465 vérifications). Sauvegarde d'avant intégration : branche `sauvegarde-v1.2`.
- Tests : les parcours détaillés tournent en mode TEST (route Playwright qui sert une liste de vraies questions vide) ; un bloc « vraies questions » vérifie l'appli réelle.
- Textes : `contenus/fr.json` et `contenus/questions.json` = Contenus (contenus-v2 ; fr.json inchangé depuis la v1) ; `contenus/provisoire.json` vide (Chantier) ; `contenus/CHANGELOG.md` = Contenus.
- Sauvegarde : fichier JSON {appli, format:1, version, date, progression} ; clés locales `natq.derniereSauvegarde`, `natq.progression.avant`.
- Codes de test : constante CODES dans app.js ; double tap sur la version ou `?code=` ; progression de test en sessionStorage (`natq.test.progression`).
- Structure : `index.html`, `styles.css`, `app.js` (aucun texte en dur), `sw.js` (cache, nom = natq-VERSION), `manifest.webmanifest`, `icones/`, `contenus/` (Contenus), `donnees/questions-test.json`, `tests/run.mjs`.
- Progression : `localStorage` clé `natq.progression` (v:1, ratees, series, parties). `?graine=N` fixe les tirages.
- Écart corrigé en 1.2 : en 1.1, le Chantier avait ajouté des clés dans fr.json (fichier de Contenus) ; déplacées dans provisoire.json.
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
- Aucun lot en cours. a-traiter.md vide.
- Écarts du lot 1 validés par Clément le 14 déc. (score de série en bleu, compteur « 2 / 10 ») ; le 3e était caduc.
- Dépôt public et Pages activés par Clément le 13 déc. (le proxy de la session bloque github.io : tester en local).

## Commit publié
- v1.0 : 982ce2c ; v1.1 : 56c1488 ; v1.2 : f6f32c9 ; v1.3 : 7c2a862 ; v1.4 : voir le commit « Intégration contenus-v2 » (passation dans le même commit)
