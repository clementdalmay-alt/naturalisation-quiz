# À traiter — Chantier → Contenus

Clés créées par le Chantier avec un texte provisoire. La conversation Contenus lit cette boîte au début de chaque séance, verse les textes dans le fichier de contenus et vide la boîte.

## v1.1 et v1.2 (13 déc. 2026) — nouvelles clés dans `contenus/provisoire.json`

À verser dans `contenus/fr.json` (le Chantier retire ensuite chaque clé de provisoire.json) :

| Clé | Écran | Contexte | Version |
| --- | --- | --- | --- |
| `accueil.examen.detailTest` | accueil | provisoire.json | 1.1–1.2 |
| `examen.entete` | examen | provisoire.json | 1.1–1.2 |
| `examen.aide` | examen | provisoire.json | 1.1–1.2 |
| `examen.quitter.question` | examen | provisoire.json | 1.1–1.2 |
| `bouton.quitter` | bouton | provisoire.json | 1.1–1.2 |
| `bouton.continuer` | bouton | provisoire.json | 1.1–1.2 |
| `bouton.passer` | bouton | provisoire.json | 1.1–1.2 |
| `bouton.revoirErreurs` | bouton | provisoire.json | 1.1–1.2 |
| `resultat.reussi` | resultat | provisoire.json | 1.1–1.2 |
| `resultat.echoue` | resultat | provisoire.json | 1.1–1.2 |
| `resultat.seuilReussi` | resultat | provisoire.json | 1.1–1.2 |
| `resultat.seuilEchoue` | resultat | provisoire.json | 1.1–1.2 |
| `resultat.duree` | resultat | provisoire.json | 1.1–1.2 |
| `resultat.sansReponse.une` | resultat | provisoire.json | 1.1–1.2 |
| `resultat.sansReponse.plusieurs` | resultat | provisoire.json | 1.1–1.2 |
| `resultat.parPartie` | resultat | provisoire.json | 1.1–1.2 |
| `erreurs.titre` | erreurs | provisoire.json | 1.1–1.2 |
| `erreurs.taReponse` | erreurs | provisoire.json | 1.1–1.2 |
| `erreurs.sansReponse` | erreurs | provisoire.json | 1.1–1.2 |
| `erreurs.bonne` | erreurs | provisoire.json | 1.1–1.2 |
| `codes.desc.T-EXAMEN-SEUIL-032` | codes | provisoire.json | 1.1–1.2 |
| `codes.desc.T-EXAMEN-ECHEC-031` | codes | provisoire.json | 1.1–1.2 |
| `codes.desc.T-EXAMEN-TEMPS-045` | codes | provisoire.json | 1.1–1.2 |
| `codes.desc.T-EXAMEN-ORANGE-005` | codes | provisoire.json | 1.1–1.2 |
| `accueil.sauvegarde` | accueil | provisoire.json | 1.1–1.2 |
| `accueil.alerteSauvegarde` | accueil | provisoire.json | 1.1–1.2 |
| `entretien.titre` | entretien | provisoire.json | 1.1–1.2 |
| `entretien.aide` | entretien | provisoire.json | 1.1–1.2 |
| `entretien.conseil` | entretien | provisoire.json | 1.1–1.2 |
| `bouton.voirConseil` | bouton | provisoire.json | 1.1–1.2 |
| `bouton.terminer` | bouton | provisoire.json | 1.1–1.2 |
| `sauvegarde.titre` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.aide` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.derniere` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.jamais` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.sauvegarder` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.sauvegarder.detail` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.restaurer` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.restaurer.detail` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.faite` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.echec` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.restauree` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.annuler` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.annulee` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.etranger` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.recent` | sauvegarde | provisoire.json | 1.1–1.2 |
| `sauvegarde.abime` | sauvegarde | provisoire.json | 1.1–1.2 |
| `verif.bouton` | verif | provisoire.json | 1.1–1.2 |
| `verif.ok` | verif | provisoire.json | 1.1–1.2 |
| `verif.anomalies` | verif | provisoire.json | 1.1–1.2 |
| `verif.orpheline` | verif | provisoire.json | 1.1–1.2 |
| `verif.doublon` | verif | provisoire.json | 1.1–1.2 |
| `verif.partie` | verif | provisoire.json | 1.1–1.2 |
| `verif.serie` | verif | provisoire.json | 1.1–1.2 |
| `codes.desc.T-ENTRETIEN-EX-001` | codes | provisoire.json | 1.1–1.2 |
| `codes.desc.T-SAUVEGARDE-VIEILLE-031` | codes | provisoire.json | 1.1–1.2 |
| `codes.desc.T-SAUVEGARDE-ANOMALIE-001` | codes | provisoire.json | 1.1–1.2 |

Retrait demandé : `accueil.bientot` n'est plus utilisée par le code (depuis la 1.2) ; Contenus peut la retirer de `fr.json`.

## v1.0 (13 déc. 2026) — premier fichier de contenus

Le Chantier a créé `contenus/fr.json` (textes de l'appli) et `contenus/questions.json` (vide : les vraies questions, avec `livret` et `liste`). Contenus en devient seule rédactrice depuis la publication de la v1.0 sur `main`. Les nouvelles clés du Chantier iront ensuite dans `contenus/provisoire.json`.

À faire par Contenus :
- relire toutes les clés ci-dessous (les clés `codes.*` servent aux outils de test : à garder courtes) (ton : tutoiement, chaleureux) ;
- remplir `contenus/questions.json` (format : voir `donnees/questions-test.json`, avec `source` = `{"type":"livret","page":N}` ou `{"type":"liste","numero":N}`) et la date de la liste officielle (`liste`).

| Clé | Écran | Contexte | Version |
| --- | --- | --- | --- |
| `appli.titre` | appli | texte provisoire du Chantier | 1.0 |
| `accueil.titre` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.sousTitre` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.examen.titre` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.examen.detail` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.entrainement.titre` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.entrainement.detail` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.entretien.titre` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.entretien.detail` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.revoir.titre` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.revoir.detail` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.revoir.vide` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.bientot` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.sources` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.version` | accueil | texte provisoire du Chantier | 1.0 |
| `accueil.modeTest` | accueil | texte provisoire du Chantier | 1.0 |
| `question.progression` | question | texte provisoire du Chantier | 1.0 |
| `question.partie` | question | texte provisoire du Chantier | 1.0 |
| `bouton.retour` | bouton | texte provisoire du Chantier | 1.0 |
| `bouton.valider` | bouton | texte provisoire du Chantier | 1.0 |
| `bouton.suivante` | bouton | texte provisoire du Chantier | 1.0 |
| `bouton.voirResultat` | bouton | texte provisoire du Chantier | 1.0 |
| `bouton.accueil` | bouton | texte provisoire du Chantier | 1.0 |
| `bouton.recommencer` | bouton | texte provisoire du Chantier | 1.0 |
| `correction.bonne` | correction | texte provisoire du Chantier | 1.0 |
| `correction.tonChoix` | correction | texte provisoire du Chantier | 1.0 |
| `correction.bravo` | correction | texte provisoire du Chantier | 1.0 |
| `correction.rate` | correction | texte provisoire du Chantier | 1.0 |
| `correction.source` | correction | texte provisoire du Chantier | 1.0 |
| `source.livret` | source | texte provisoire du Chantier | 1.0 |
| `source.liste` | source | texte provisoire du Chantier | 1.0 |
| `source.test` | source | texte provisoire du Chantier | 1.0 |
| `fin.titre` | fin | texte provisoire du Chantier | 1.0 |
| `fin.score` | fin | texte provisoire du Chantier | 1.0 |
| `fin.aucuneRatee` | fin | texte provisoire du Chantier | 1.0 |
| `partie.1` | partie | texte provisoire du Chantier | 1.0 |
| `partie.2` | partie | texte provisoire du Chantier | 1.0 |
| `partie.3` | partie | texte provisoire du Chantier | 1.0 |
| `partie.4` | partie | texte provisoire du Chantier | 1.0 |
| `partie.5` | partie | texte provisoire du Chantier | 1.0 |
| `fin.ratees.une` | fin | texte provisoire du Chantier | 1.0 |
| `fin.ratees.plusieurs` | fin | texte provisoire du Chantier | 1.0 |
| `parties.titre` | parties | texte provisoire du Chantier | 1.0 |
| `parties.jamais` | parties | texte provisoire du Chantier | 1.0 |
| `parties.derniere` | parties | texte provisoire du Chantier | 1.0 |
| `parties.vide` | parties | texte provisoire du Chantier | 1.0 |
| `bouton.melanger` | bouton | texte provisoire du Chantier | 1.0 |
| `bouton.fermer` | bouton | texte provisoire du Chantier | 1.0 |
| `codes.titre` | codes | texte provisoire du Chantier | 1.0 |
| `codes.saisie` | codes | texte provisoire du Chantier | 1.0 |
| `codes.ouvrir` | codes | texte provisoire du Chantier | 1.0 |
| `codes.inconnu` | codes | texte provisoire du Chantier | 1.0 |
| `codes.actif` | codes | texte provisoire du Chantier | 1.0 |
| `codes.desc.T-ACCUEIL-VIDE-001` | codes | texte provisoire du Chantier | 1.0 |
| `codes.desc.T-PARTIE-P2-003` | codes | texte provisoire du Chantier | 1.0 |
| `codes.desc.T-REVOIR-P2-003` | codes | texte provisoire du Chantier | 1.0 |
| `codes.desc.T-CORRECTION-LONG-001` | codes | texte provisoire du Chantier | 1.0 |
| `codes.desc.T-FIN-ZERO-002` | codes | texte provisoire du Chantier | 1.0 |
