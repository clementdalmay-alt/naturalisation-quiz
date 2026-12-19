# CHANGELOG des contenus

Versions des textes et des questions, rédigées par la conversation Contenus. La plus récente en haut.

## contenus-v2 · 19/12/2026

Partie de `main` au commit a01a055 (appli 1.3).

**Questions (`contenus/questions.json`)** : 292 questions (277 QCM et 15 questions d'entretien), soit 117 QCM de plus. Les 175 questions de la v1 ne changent pas, et leurs identifiants restent les mêmes, ce qui garde la progression.
- **Toute la liste officielle est couverte** : chacune des 259 questions de la liste du 12 décembre 2025 a au moins un QCM. Il y en avait 142 dans la v1.
- Nouveaux QCM par partie : partie 1 · 15 (P1-29 à P1-43) ; partie 2 · 23 (P2-35 à P2-57) ; partie 3 · 20 (P3-29 à P3-48) ; partie 4 · 36 (P4-46 à P4-81) ; partie 5 · 23 (P5-26 à P5-48).
- 112 nouveaux QCM tirent leur réponse du livret, avec la page citée.
- 5 questions de la liste ne sont pas traitées par le livret : P2-57 (élection du maire), P3-47 (droit de grève), P3-48 (carte d'identité), P4-81 (élection du Président au suffrage direct) et P5-48 (travail non déclaré). Leur source est `{"type":"liste","numero":N}`, et leur explication nomme la source officielle (vie-publique.fr ou service-public.fr). Choix de Clément le 19/12/2026 à 18:38 UTC.
- Total par partie (QCM) : 43 · 57 · 48 · 81 · 48.

**Textes (`contenus/fr.json`)** : pas de changement.

**Demandes au Chantier**
- D1 · Tests : `tests/run.mjs` (ligne 72) exige une page du livret pour toutes les vraies questions. Il faut accepter aussi la source `liste` (avec `numero`), que l'appli sait déjà afficher (`source.liste`). Sans cela, il y a 5 échecs (P2-57, P3-47, P3-48, P4-81, P5-48). Les 4 981 autres vérifications passent.
- D2 · Affichage : rien de plus long qu’en v1 (question la plus longue : 149 caractères ; choix le plus long : 99 caractères). Pas de nouvelle vérification à 390 px nécessaire.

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
