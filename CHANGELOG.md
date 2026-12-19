# CHANGELOG

Versions publiées de l'appli, la plus récente en haut.

## 1.4 · 19/12/2026

- Contenus v2 intégrés : 277 QCM et 15 questions d'entretien ; les 259 questions de la liste officielle sont couvertes. 5 réponses hors livret (P2-57, P3-47, P3-48, P4-81, P5-48) citent la liste officielle (n°) et leur source (vie-publique.fr ou service-public.fr).
- D1 : les tests acceptent une source « liste » avec un numéro de 1 à 259 et exigent alors que l'explication nomme la source officielle.
- D2 : aucun contrôle de longueur en plus (libellés les plus longs déjà vérifiés).
- Nouveau contrôle : la correction d'une question hors livret affiche « Liste officielle des questions, n° … » sans défilement à 390 × 664.
- Tests : 5000 vérifications au vert. Sauvegarde d'avant intégration : branche `sauvegarde-v1.3`.

## 1.3 · 14/12/2026

- Contenus v1 intégrés : 160 QCM et 15 questions d'entretien tirés du livret (mai 2026) et de la liste officielle (12 décembre 2025) ; textes relus par Contenus. Le bandeau « Questions de test » disparaît.
- D2 : `contenus/provisoire.json` vidé (les 58 clés sont dans `fr.json`).
- D3 : l'examen blanc tire 12 mises en situation et 28 autres questions, comme le vrai examen.
- D1 : les tests du parcours tournent sur les 12 questions TEST (liste de vraies questions vide dans le navigateur de test) ; nouveaux contrôles des vraies questions (pages du livret, mises en situation, entretien, examen 40/12/32).
- D4 : libellés les plus longs (P1-07 : choix de 99 caractères, P3-03 : question de 149 caractères) vérifiés à 390 × 664 sans défilement, et à 360 px sans texte coupé.
- Libellés : un mot avec trait d'union (« qu'est-ce ») n'est plus coupé en fin de ligne.
- Tests : 3465 vérifications au vert.

## 1.2 · 13/12/2026

- Lot 4 : questions d'entretien (vouvoiement, conseil à ouvrir) ; écran Sauvegarde (bouton en haut de l'accueil) : Sauvegarder (fichier complet, partage sur téléphone), Restaurer tout ou rien (fichier étranger, plus récent ou abîmé refusé sans rien changer), « Revenir à avant », date de dernière sauvegarde, rappel sur l'accueil au-delà de 30 jours, « Vérifier la base » (liste les anomalies sans rien modifier).
- Textes : les clés ajoutées depuis la 1.0 passent dans `contenus/provisoire.json` (Chantier) ; `contenus/fr.json` revient à son état de la 1.0 et appartient à Contenus.
- Codes de test : T-ENTRETIEN-EX-001, T-SAUVEGARDE-VIEILLE-031, T-SAUVEGARDE-ANOMALIE-001.
- Tests : 1150 vérifications au vert.

## 1.1 · 13/12/2026

- Lot 3 : examen blanc (40 questions, ou toutes les questions TEST en mode test ; 45 min ; réussi à 32/40, seuil proportionnel), minuteur orange sous 5 min, fin automatique, ⏩ Passer (la question revient à la fin), sortie confirmée dans l'appli, résultat vert ou rouge avec icône et mot, score par partie, « Mes erreurs », erreurs ajoutées à « À revoir ».
- L'Examen blanc redevient le bouton bleu de l'accueil (comme sur la planche).
- Codes de test : T-EXAMEN-SEUIL-032, T-EXAMEN-ECHEC-031, T-EXAMEN-TEMPS-045, T-EXAMEN-ORANGE-005.
- Tests : 979 vérifications au vert.

## 1.0 · 13/12/2026

- Lot 2 : entraînement par partie (5 parties, dernier score par partie), « Tout mélanger », retour vers la liste des parties.
- Codes de test : double tap sur le numéro de version (liste + saisie tolérante), ou `?code=` dans l'adresse ; progression de test séparée de la vraie.
- Tests : 716 vérifications au vert.

## Non publié (historique)

- 2026-12-13 · lot 1 (branche lot-1, v0.1) : page unique installable (manifeste, cache hors ligne), accueil, entraînement de 10 questions avec correction et source, « À revoir », progression anonyme sur le téléphone, 12 questions TEST, tests automatiques (512 vérifications).

- 2026-12-13 : création du dépôt (README, CHANGELOG, a-traiter, passation). Aucune version publiée.
