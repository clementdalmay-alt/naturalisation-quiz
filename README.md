# naturalisation-quiz

Appli de quiz sur téléphone pour préparer l'examen civique (QCM de 40 questions, 45 min, réussite à 32/40) et l'entretien de naturalisation française.

- Source de vérité des questions : Livret du citoyen (édition mai 2026) et liste officielle des questions de connaissance du ministère de l'Intérieur. Chaque question cite sa source.
- Règles du projet : Méthode, Applis — bonnes pratiques et la bible du projet (liens dans les instructions du projet).
- Branches : `main` (Chantier, seul à y écrire) ; `contenus-vN` (Contenus, textes et questions).
- Aucune donnée personnelle dans ce dépôt.
- Appli : https://clementdalmay-alt.github.io/naturalisation-quiz/ (GitHub Pages, branche `main`).
- Tests : `npm install` puis `npm test` (Chrome requis ; variable `CHROME` pour son chemin).

## Organisation

| Fichier | Rôle | Rédacteur |
| --- | --- | --- |
| `CHANGELOG.md` | Versions publiées de l'appli | Chantier |
| `a-traiter.md` | Boîte aux lettres Chantier → Contenus (clés créées avec un texte provisoire) | Chantier écrit, Contenus vide |
| `contenus/fr.json`, `contenus/questions.json` | Textes et vraies questions | Contenus |
| `donnees/questions-test.json` | 12 questions TEST de la bible | Chantier |
| `handover/PASSATION.md` | État pour la conversation Chantier suivante | Chantier |
