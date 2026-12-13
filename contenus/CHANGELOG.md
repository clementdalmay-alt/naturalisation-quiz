# CHANGELOG des contenus

Versions des textes et des questions, rédigées par la conversation Contenus. La plus récente en haut.

## contenus-v1 · 13/12/2026

Partie de `main` au commit f6f32c9 (appli 1.2).

**Questions (`contenus/questions.json`)** : 175 vraies questions, à la place des 12 questions TEST.
- 160 QCM à 4 choix, chacun avec une explication et la page du livret (édition mai 2026) : partie 1 · 28, partie 2 · 34, partie 3 · 28, partie 4 · 45, partie 5 · 25.
- 21 mises en situation (champ `situation: true`), surtout en parties 1 et 3.
- 142 QCM reprennent une question de la liste officielle des questions de connaissance (12 décembre 2025) ; champ `liste` = rang de la question dans le PDF (la liste n'est pas numérotée ; 259 questions). La bonne réponse vient toujours du livret.
- 15 questions d'entretien au vouvoiement, avec un conseil au tutoiement et la page du livret.
- `livret` = « mai 2026 », `liste` = « 12 décembre 2025 ».

**Textes (`contenus/fr.json`)** : 114 clés.
- Les 58 clés de `contenus/provisoire.json` (v1.1 et v1.2) sont reprises dans `fr.json`.
- `accueil.bientot` retirée (plus utilisée depuis la 1.2).
- 5 textes changés :
  - `accueil.entretien.detail` : « L'oral en préfecture, au vouvoiement » → « Entraîne-toi pour l'oral en préfecture »
  - `resultat.seuilEchoue` : « … Continue, tu progresses. » → « … Continue, tu vas y arriver. »
  - `verif.bouton` : « Vérifier la base » → « Vérifier ma progression »
  - `accueil.alerteSauvegarde` : point final ajouté
  - `source.liste` : « Liste officielle, question n° {numero} » → « Liste officielle des questions, n° {numero} »

**Demandes au Chantier**
- D1 · Tests : `npm test` suppose le mode TEST (12 questions). Avec de vraies questions, le bandeau TEST disparaît et le parcours échoue dès la 1re question. Adapter les tests (par exemple, forcer les questions TEST dans les tests du parcours) et ajouter un contrôle des vraies questions.
- D2 · Retirer de `contenus/provisoire.json` les 58 clés désormais dans `fr.json`.
- D3 (facultatif, à valider par Clément) · Examen blanc : tirer 12 mises en situation et 28 autres questions, comme le vrai examen.
- D4 · Vérifier à 390 px les libellés les plus longs (question la plus longue : 149 caractères ; choix le plus long : 99 caractères).

**Reste pour une v2** : environ 117 questions de la liste officielle pas encore couvertes (surtout histoire, culture, vie familiale).
