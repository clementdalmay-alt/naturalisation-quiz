/* Naturalisation — quiz de révision. Page unique, sans dépendance.
   Aucun texte en dur : tous les textes viennent de contenus/fr.json (clé → texte). */
'use strict';

const VERSION = '1.4';
const DATE_VERSION = '19/12/2026';
const CLE_PROGRESSION = 'natq.progression';
const TAILLE_SERIE = 10;
const TAILLE_EXAMEN = 40;
const SEUIL_EXAMEN = 32;               // sur 40
const SITUATIONS_EXAMEN = 12;          // mises en situation par examen, comme le vrai (le reste : questions de connaissance)
const DUREE_EXAMEN = 45 * 60 * 1000;   // 45 min
const ALERTE_TEMPS = 5 * 60 * 1000;    // minuteur en orange sous 5 min
const ALERTE_SAUVEGARDE_JOURS = 30;     // rappel si la dernière sauvegarde a plus de 30 jours (bible)
const FORMAT_SAUVEGARDE = 1;
const CLE_SAUVEGARDE = 'natq.derniereSauvegarde';
const CLE_AVANT = 'natq.progression.avant';

let T = {};             // textes
let SOURCES = {};       // édition du livret, date de la liste
let QUESTIONS = [];     // questions utilisées (vraies, ou TEST tant qu'il n'y en a pas)
let MODE_TEST = false;  // vrai quand l'appli tourne sur les questions TEST
let rng = Math.random;
let etat = { ecran: 'accueil', serie: null };
let QUESTIONS_TEST = [];  // les 12 questions TEST de la bible (utilisées par les codes de test)
let codeActif = null;     // code de test en cours : la progression va alors dans un espace de test séparé
let outilsVisibles = false; // liste et saisie des codes (double tap sur le numéro de version)

/* ---------- outils ---------- */
function t(cle, vars) {
  let s = Object.prototype.hasOwnProperty.call(T, cle) ? T[cle] : '[' + cle + ']';
  if (vars) for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(String(vars[k]));
  return s;
}
function el(tag, attrs, enfants) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'onclick') n.addEventListener('click', v);
    else if (k === 'class') n.className = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(enfants || [])) {
    if (c === null || c === undefined || c === false) continue;
    n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return n;
}
const SVG_NS = 'http://www.w3.org/2000/svg';
function icone(chemins, couleur, taille) {
  const s = document.createElementNS(SVG_NS, 'svg');
  s.setAttribute('width', taille || 20); s.setAttribute('height', taille || 20);
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none');
  s.setAttribute('stroke', couleur); s.setAttribute('stroke-width', '2.5');
  s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'chevron');
  for (const d of chemins) { const p = document.createElementNS(SVG_NS, 'path'); p.setAttribute('d', d); s.appendChild(p); }
  return s;
}
// Trait d'union insécable dans les libellés : un mot comme « qu'est-ce » n'est jamais coupé au trait d'union.
function insecable(texte) { return String(texte).replace(/(\p{L})-(\p{L})/gu, '$1\u2011$2'); }
const ICONE_CHEVRON = ['M9 6l6 6-6 6'];
const ICONE_JUSTE = ['M5 12l5 5 9-10'];
const ICONE_FAUX = ['M6 6l12 12', 'M18 6L6 18'];

// Générateur pseudo-aléatoire à graine (mêmes tirages pour une même graine : tests reproductibles)
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let x = Math.imul(a ^ a >>> 15, 1 | a);
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
}
function melanger(liste) {
  const l = liste.slice();
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

/* ---------- progression (téléphone uniquement, anonyme) ---------- */
function progressionVide() { return { v: 1, ratees: [], series: [], parties: {} }; }
function stockage() { return codeActif ? sessionStorage : localStorage; }
function cleProgression() { return codeActif ? 'natq.test.progression' : CLE_PROGRESSION; }
function cle(nom) { return codeActif ? nom.replace('natq.', 'natq.test.') : nom; }
function lireValeur(nom) { try { return stockage().getItem(cle(nom)); } catch (e) { return null; } }
function ecrireValeur(nom, v) { try { if (v === null) stockage().removeItem(cle(nom)); else stockage().setItem(cle(nom), v); } catch (e) { /* stockage indisponible */ } }
function lireProgression() {
  try {
    const p = JSON.parse(stockage().getItem(cleProgression()));
    if (p && p.v === 1 && Array.isArray(p.ratees)) return p;
  } catch (e) { /* progression illisible : on repart de zéro */ }
  return progressionVide();
}
function ecrireProgression(p) {
  try { stockage().setItem(cleProgression(), JSON.stringify(p)); } catch (e) { /* stockage plein ou interdit */ }
}
function ratéesExistantes(p) {
  const ids = new Set(QUESTIONS.map(q => q.id));
  return p.ratees.filter(id => ids.has(id));
}

/* ---------- séries ---------- */
function questionsQcm() { return QUESTIONS.filter(q => q.type === 'qcm'); }
function questionsPartie(n) { return questionsQcm().filter(q => q.partie === n); }
function nouvelleSerie(mode, partie) {
  let base;
  if (mode === 'partie') {
    base = melanger(questionsPartie(partie)).slice(0, TAILLE_SERIE);
  } else if (mode === 'revoir') {
    const ids = new Set(ratéesExistantes(lireProgression()));
    base = melanger(questionsQcm().filter(q => ids.has(q.id)));
  } else {
    base = melanger(questionsQcm()).slice(0, TAILLE_SERIE);
  }
  return {
    mode, partie: partie || null,
    items: base.map(q => ({ q, ordre: melanger(q.choix.map((_, i) => i)) })),
    i: 0, choisi: null, valide: false, bonnes: 0, ratees: []
  };
}
function demarrer(mode, partie) {
  etat = { ecran: 'question', serie: nouvelleSerie(mode, partie) };
  afficher();
}
function valider() {
  const s = etat.serie; const item = s.items[s.i];
  if (s.choisi === null || s.valide) return;
  s.valide = true;
  const juste = item.ordre[s.choisi] === item.q.bonne;
  const p = lireProgression();
  const n = String(item.q.partie);
  p.parties[n] = p.parties[n] || { bonnes: 0, total: 0 };
  p.parties[n].total++;
  if (juste) {
    s.bonnes++; p.parties[n].bonnes++;
    if (s.mode === 'revoir') p.ratees = p.ratees.filter(id => id !== item.q.id);
  } else {
    s.ratees.push(item.q.id);
    if (!p.ratees.includes(item.q.id)) p.ratees.push(item.q.id);
  }
  ecrireProgression(p);
  afficher();
}
function suivante() {
  const s = etat.serie;
  if (s.i + 1 < s.items.length) { s.i++; s.choisi = null; s.valide = false; afficher(); return; }
  const p = lireProgression();
  p.series.push({ date: new Date().toISOString(), mode: s.mode, bonnes: s.bonnes, total: s.items.length });
  p.series = p.series.slice(-50);
  if (s.mode === 'partie') {
    const n = String(s.partie);
    p.parties[n] = p.parties[n] || { bonnes: 0, total: 0 };
    p.parties[n].derniere = { bonnes: s.bonnes, total: s.items.length };
  }
  ecrireProgression(p);
  etat.ecran = 'fin'; afficher();
}

/* ---------- examen blanc ---------- */
let minuteur = null;
function tailleExamen() { return Math.min(TAILLE_EXAMEN, questionsQcm().length); }
// Tirage comme le vrai examen : 12 mises en situation et 28 autres questions (complété si l'une des deux listes manque).
function tirageExamen() {
  const total = tailleExamen();
  const situations = melanger(questionsQcm().filter(q => q.situation));
  const autres = melanger(questionsQcm().filter(q => !q.situation));
  const nbSituations = Math.min(situations.length, SITUATIONS_EXAMEN, total);
  const nbAutres = Math.min(autres.length, total - nbSituations);
  const tirage = situations.slice(0, nbSituations).concat(autres.slice(0, nbAutres));
  tirage.push(...situations.slice(nbSituations, nbSituations + total - tirage.length));
  return melanger(tirage);
}
function seuil(total) { return Math.ceil(total * SEUIL_EXAMEN / TAILLE_EXAMEN); }
function estReussi(bonnes, total) { return total > 0 && bonnes >= seuil(total); }
function formatDuree(ms) {
  const min = Math.max(0, Math.round(ms / 60000));
  if (min < 60) return min + ' min';
  return Math.floor(min / 60) + ' h ' + String(min % 60).padStart(2, '0');
}
function formatMinuteur(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function demarrerExamen(debut, fin) {
  const items = tirageExamen().map(q => ({ q, ordre: melanger(q.choix.map((_, i) => i)), reponse: null }));
  const d = typeof debut === 'number' ? debut : Date.now();
  etat = { ecran: 'examen', examen: { items, file: items.map((_, i) => i), pos: 0, choisi: null, debut: d, fin: typeof fin === 'number' ? fin : d + DUREE_EXAMEN, quitter: false } };
  lancerMinuteur();
  afficher();
}
function lancerMinuteur() {
  arreterMinuteur();
  minuteur = setInterval(() => {
    if (etat.ecran !== 'examen') { arreterMinuteur(); return; }
    const reste = etat.examen.fin - Date.now();
    if (reste <= 0) { terminerExamen(); return; }
    const m = document.getElementById('minuteur');
    if (m) { m.lastChild.textContent = formatMinuteur(reste); m.classList.toggle('alerte', reste <= ALERTE_TEMPS); }
  }, 250);
}
function arreterMinuteur() { if (minuteur) clearInterval(minuteur); minuteur = null; }
function repondreExamen(passer) {
  const ex = etat.examen; const idx = ex.file[ex.pos];
  if (passer) ex.file.push(idx);
  else { if (ex.choisi === null) return; ex.items[idx].reponse = ex.choisi; }
  ex.pos++; ex.choisi = null;
  if (ex.items.every(it => it.reponse !== null)) { terminerExamen(); return; }
  while (ex.pos < ex.file.length && ex.items[ex.file[ex.pos]].reponse !== null) ex.pos++;
  afficher();
}
function terminerExamen() {
  arreterMinuteur();
  const ex = etat.examen;
  const maintenant = Math.min(Date.now(), ex.fin);
  const parParties = {}; const erreurs = []; let bonnes = 0;
  for (const it of ex.items) {
    const n = String(it.q.partie);
    parParties[n] = parParties[n] || { bonnes: 0, total: 0 };
    parParties[n].total++;
    const juste = it.reponse !== null && it.ordre[it.reponse] === it.q.bonne;
    if (juste) { bonnes++; parParties[n].bonnes++; }
    else erreurs.push({ id: it.q.id, reponse: it.reponse === null ? null : it.ordre[it.reponse] });
  }
  const resultat = { bonnes, total: ex.items.length, seuil: seuil(ex.items.length), parParties, duree: maintenant - ex.debut,
    sansReponse: ex.items.filter(it => it.reponse === null).length, erreurs };
  const p = lireProgression();
  for (const [n, v] of Object.entries(parParties)) {
    p.parties[n] = p.parties[n] || { bonnes: 0, total: 0 };
    p.parties[n].bonnes += v.bonnes; p.parties[n].total += v.total;
  }
  for (const e of erreurs) if (!p.ratees.includes(e.id)) p.ratees.push(e.id);
  p.series.push({ date: new Date().toISOString(), mode: 'examen', bonnes, total: resultat.total, duree: resultat.duree });
  p.series = p.series.slice(-50);
  ecrireProgression(p);
  etat = { ecran: 'resultat', resultat };
  afficher();
}
function ecranExamen() {
  const ex = etat.examen; const idx = ex.file[ex.pos]; const item = ex.items[idx]; const q = item.q;
  const repondues = ex.items.filter(it => it.reponse !== null).length;
  const reste = ex.fin - Date.now();
  const choix = item.ordre.map((iChoix, pos) => el('button', {
    class: 'choix', 'data-pos': String(pos), 'aria-pressed': pos === ex.choisi ? 'true' : 'false',
    onclick: () => { ex.choisi = pos; afficher(); }
  }, [el('span', {}, insecable(q.choix[iChoix]))]));
  const barre = ex.quitter
    ? el('div', { class: 'barre confirmation' }, [
        el('span', { class: 'aide' }, t('examen.quitter.question')),
        el('button', { class: 'bouton secondaire', id: 'bouton-continuer', onclick: () => { ex.quitter = false; afficher(); } }, t('bouton.continuer')),
        el('button', { class: 'bouton principal', id: 'bouton-confirmer-quitter', onclick: () => { arreterMinuteur(); aller('accueil'); } }, t('bouton.quitter'))
      ])
    : el('div', { class: 'barre' }, [
        el('button', { class: 'bouton secondaire', id: 'bouton-quitter', onclick: () => { ex.quitter = true; afficher(); } }, t('bouton.quitter')),
        el('span', { class: 'groupe' }, [
          el('button', { class: 'bouton secondaire carre', id: 'bouton-passer', 'aria-label': t('bouton.passer'), onclick: () => repondreExamen(true) }, icone(['M5 6l6 6-6 6', 'M13 6l6 6-6 6'], '#000091', 22)),
          el('button', { class: 'bouton principal', id: 'bouton-valider', disabled: ex.choisi === null, onclick: () => repondreExamen(false) }, t('bouton.valider'))
        ])
      ]);
  return el('div', { class: 'ecran', id: 'ecran-examen' }, [
    el('main', { class: 'contenu' }, [
      el('div', { class: 'entete' }, [
        el('div', { class: 'ligne' }, [
          el('span', { id: 'compteur' }, t('examen.entete', { n: Math.min(repondues + 1, ex.items.length), total: ex.items.length })),
          el('span', { class: 'minuteur' + (reste <= ALERTE_TEMPS ? ' alerte' : ''), id: 'minuteur' }, [icone(['M12 9v4l2 2', 'M9 2h6', 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z'], 'currentColor', 16), formatMinuteur(reste)])
        ]),
        el('div', { class: 'jauge', 'aria-hidden': 'true' }, el('div', { style: 'width:' + Math.round(100 * repondues / ex.items.length) + '%' }))
      ]),
      el('p', { class: 'question', id: 'question', 'data-id': q.id }, insecable(q.question)),
      ...choix,
      el('p', { class: 'aide' }, t('examen.aide'))
    ]),
    barre
  ]);
}
function ecranResultat() {
  const r = etat.resultat; const ok = estReussi(r.bonnes, r.total);
  const lignes = [1, 2, 3, 4, 5].filter(n => r.parParties[String(n)]).map(n => {
    const v = r.parParties[String(n)];
    return el('div', { class: 'ligne-score' }, [el('span', {}, t('partie.' + n)), el('span', { class: 'valeur' }, t('fin.score', { bonnes: v.bonnes, total: v.total }))]);
  });
  const nbErreurs = r.erreurs.length;
  return el('div', { class: 'ecran', id: 'ecran-resultat' }, [
    el('main', { class: 'contenu' }, [
      el('div', { class: 'resultat ' + (ok ? 'reussi' : 'echoue'), id: 'verdict' }, [
        icone(ok ? ['M7 12l3.5 3.5L17 9'] : ['M8 8l8 8', 'M16 8l-8 8'], ok ? '#18753C' : '#C9000D', 36),
        el('span', { class: 'texte' }, [
          el('span', { class: 'score', id: 'score' }, ok ? t('resultat.reussi', { bonnes: r.bonnes, total: r.total }) : t('resultat.echoue', { bonnes: r.bonnes, total: r.total })),
          el('span', { class: 'detail' }, (ok ? t('resultat.seuilReussi', { seuil: r.seuil }) : t('resultat.seuilEchoue', { seuil: r.seuil })) + ' ' + t('resultat.duree', { duree: formatDuree(r.duree) }))
        ])
      ]),
      r.sansReponse ? el('p', { class: 'aide', id: 'temps-ecoule' }, r.sansReponse === 1 ? t('resultat.sansReponse.une') : t('resultat.sansReponse.plusieurs', { n: r.sansReponse })) : null,
      el('div', { class: 'box' }, [el('span', { class: 'titre-box' }, t('resultat.parPartie')), ...lignes]),
      el('p', { class: 'aide', id: 'message-ratees' }, nbErreurs === 0 ? t('fin.aucuneRatee') : nbErreurs === 1 ? t('fin.ratees.une') : t('fin.ratees.plusieurs', { n: nbErreurs }))
    ]),
    el('div', { class: 'barre' }, [
      el('button', { class: 'bouton secondaire', id: 'bouton-erreurs', disabled: nbErreurs === 0, onclick: () => { etat.ecran = 'erreurs'; afficher(); } }, t('bouton.revoirErreurs')),
      el('button', { class: 'bouton principal', id: 'bouton-accueil', onclick: () => aller('accueil') }, t('bouton.accueil'))
    ])
  ]);
}
function ecranErreurs() {
  const r = etat.resultat;
  const parIdQ = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
  const fiches = r.erreurs.map(e => {
    const q = parIdQ[e.id]; if (!q) return null;
    return el('div', { class: 'explication fiche-erreur' }, [
      el('p', { class: 'question-courte' }, q.question),
      el('p', { class: 'marque faux' }, [icone(ICONE_FAUX, '#C9000D', 16), e.reponse === null ? t('erreurs.sansReponse') : t('erreurs.taReponse', { reponse: q.choix[e.reponse] })]),
      el('p', { class: 'marque juste' }, [icone(ICONE_JUSTE, '#18753C', 16), t('erreurs.bonne', { reponse: q.choix[q.bonne] })]),
      el('p', { class: 'aide' }, t('correction.source', { source: texteSource(q.source) }))
    ]);
  });
  return el('div', { class: 'ecran', id: 'ecran-erreurs' }, [
    el('main', { class: 'contenu' }, [el('h1', {}, t('erreurs.titre')), ...fiches]),
    el('div', { class: 'barre' }, [
      el('button', { class: 'bouton secondaire', id: 'bouton-retour', onclick: () => { etat.ecran = 'resultat'; afficher(); } }, t('bouton.retour')),
      el('span')
    ])
  ]);
}

/* ---------- questions d'entretien ---------- */
function questionsEntretien() { return QUESTIONS.filter(q => q.type === 'entretien'); }
function demarrerEntretien() {
  etat = { ecran: 'entretien', entretien: { items: melanger(questionsEntretien()), i: 0, conseil: false } };
  afficher();
}
function ecranEntretien() {
  const e = etat.entretien; const q = e.items[e.i]; const derniere = e.i + 1 >= e.items.length;
  return el('div', { class: 'ecran', id: 'ecran-entretien' }, [
    el('main', { class: 'contenu' }, [
      el('div', { class: 'entete' }, [
        el('div', { class: 'ligne' }, [el('span', {}, t('entretien.titre')), el('span', { class: 'compteur', id: 'compteur' }, t('question.progression', { n: e.i + 1, total: e.items.length }))]),
        el('div', { class: 'jauge', 'aria-hidden': 'true' }, el('div', { style: 'width:' + Math.round(100 * (e.i + 1) / e.items.length) + '%' }))
      ]),
      el('p', { class: 'question', id: 'question', 'data-id': q.id }, insecable(q.question)),
      el('p', { class: 'aide' }, t('entretien.aide')),
      e.conseil
        ? el('div', { class: 'explication', id: 'conseil' }, [el('span', { class: 'verdict' }, t('entretien.conseil')), el('p', {}, q.conseil), el('p', { class: 'aide' }, t('correction.source', { source: texteSource(q.source) }))])
        : el('button', { class: 'bouton secondaire large', id: 'bouton-conseil', onclick: () => { e.conseil = true; afficher(); } }, t('bouton.voirConseil'))
    ]),
    el('div', { class: 'barre' }, [
      el('button', { class: 'bouton secondaire', id: 'bouton-retour', onclick: () => aller('accueil') }, t('bouton.retour')),
      el('button', { class: 'bouton principal', id: 'bouton-suivante', onclick: () => { if (derniere) aller('accueil'); else { e.i++; e.conseil = false; afficher(); } } }, derniere ? t('bouton.terminer') : t('bouton.suivante'))
    ])
  ]);
}

/* ---------- sauvegarde, restauration, vérification ---------- */
function progressionNonVide(p) { return p.ratees.length > 0 || p.series.length > 0 || Object.keys(p.parties).length > 0; }
function dateDerniereSauvegarde() { const v = lireValeur(CLE_SAUVEGARDE); const d = v ? new Date(v) : null; return d && !isNaN(d) ? d : null; }
function sauvegardeAncienne() {
  if (!progressionNonVide(lireProgression())) return false;
  const d = dateDerniereSauvegarde();
  return !d || (Date.now() - d.getTime()) > ALERTE_SAUVEGARDE_JOURS * 86400000;
}
function formatDate(d) { return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); }
function contenuSauvegarde() {
  return JSON.stringify({ appli: 'naturalisation-quiz', format: FORMAT_SAUVEGARDE, version: VERSION, date: new Date().toISOString(), progression: lireProgression() }, null, 2);
}
async function sauvegarder() {
  const texte = contenuSauvegarde();
  const nom = 'naturalisation-sauvegarde-' + new Date().toISOString().slice(0, 10) + '.json';
  const fichier = new File([texte], nom, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [fichier] })) await navigator.share({ files: [fichier] });
    else {
      const url = URL.createObjectURL(fichier);
      const a = el('a', { href: url, download: nom }); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return; // partage annulé : rien n'est enregistré
    etat.message = { type: 'erreur', texte: t('sauvegarde.echec') }; afficher(); return;
  }
  ecrireValeur(CLE_SAUVEGARDE, new Date().toISOString());
  etat.message = { type: 'ok', texte: t('sauvegarde.faite') };
  afficher();
}
// Restauration tout ou rien : un fichier étranger, plus récent ou abîmé est refusé sans rien changer.
function lireFichierSauvegarde(texte) {
  let d;
  try { d = JSON.parse(texte); } catch (e) { return { erreur: 'sauvegarde.abime' }; }
  if (!d || d.appli !== 'naturalisation-quiz') return { erreur: 'sauvegarde.etranger' };
  if (typeof d.format !== 'number' || d.format > FORMAT_SAUVEGARDE) return { erreur: 'sauvegarde.recent' };
  const p = d.progression;
  const ok = p && p.v === 1 && Array.isArray(p.ratees) && p.ratees.every(x => typeof x === 'string')
    && Array.isArray(p.series) && p.series.every(x => x && Number.isInteger(x.bonnes) && Number.isInteger(x.total))
    && p.parties && typeof p.parties === 'object' && !Array.isArray(p.parties)
    && Object.values(p.parties).every(x => x && Number.isInteger(x.bonnes) && Number.isInteger(x.total));
  if (!ok) return { erreur: 'sauvegarde.abime' };
  return { progression: p };
}
function restaurer(texte) {
  const r = lireFichierSauvegarde(texte);
  if (r.erreur) { etat.message = { type: 'erreur', texte: t(r.erreur) }; afficher(); return; }
  ecrireValeur(CLE_AVANT, JSON.stringify(lireProgression()));
  ecrireProgression(r.progression);
  etat.message = { type: 'ok', texte: t('sauvegarde.restauree') };
  afficher();
}
function annulerRestauration() {
  const avant = lireValeur(CLE_AVANT);
  if (!avant) return;
  ecrireProgression(JSON.parse(avant));
  ecrireValeur(CLE_AVANT, null);
  etat.message = { type: 'ok', texte: t('sauvegarde.annulee') };
  afficher();
}
function verifierBase() {
  const p = lireProgression(); const anomalies = [];
  const ids = new Set(QUESTIONS.map(q => q.id));
  for (const id of p.ratees) if (!ids.has(id)) anomalies.push(t('verif.orpheline', { id }));
  if (new Set(p.ratees).size !== p.ratees.length) anomalies.push(t('verif.doublon'));
  for (const [n, v] of Object.entries(p.parties)) {
    if (!(v.bonnes >= 0 && v.bonnes <= v.total)) anomalies.push(t('verif.partie', { n }));
    if (v.derniere && !(v.derniere.bonnes >= 0 && v.derniere.bonnes <= v.derniere.total)) anomalies.push(t('verif.partie', { n }));
  }
  p.series.forEach((x, i) => { if (!(x.bonnes >= 0 && x.bonnes <= x.total)) anomalies.push(t('verif.serie', { n: i + 1 })); });
  etat.verification = anomalies;
  afficher();
}
function ecranSauvegarde() {
  const d = dateDerniereSauvegarde();
  const entree = el('input', { type: 'file', accept: 'application/json,.json', id: 'fichier-restauration', class: 'cache' });
  entree.addEventListener('change', () => {
    const f = entree.files && entree.files[0]; if (!f) return;
    f.text().then(restaurer, () => { etat.message = { type: 'erreur', texte: t('sauvegarde.abime') }; afficher(); });
  });
  const m = etat.message;
  const verif = etat.verification;
  return el('div', { class: 'ecran', id: 'ecran-sauvegarde' }, [
    el('main', { class: 'contenu' }, [
      el('div', {}, [el('h1', {}, t('sauvegarde.titre')), el('p', { class: 'aide' }, t('sauvegarde.aide'))]),
      el('p', { class: 'ligne-score', id: 'derniere-sauvegarde' }, [el('span', {}, t('sauvegarde.derniere')), el('span', { class: 'valeur' + (sauvegardeAncienne() ? ' alerte' : '') }, d ? formatDate(d) : t('sauvegarde.jamais'))]),
      el('button', { class: 'carte principale', id: 'bouton-sauvegarder', onclick: sauvegarder }, [
        el('span', { class: 'texte' }, [el('span', { class: 'titre' }, t('sauvegarde.sauvegarder')), el('span', { class: 'detail' }, t('sauvegarde.sauvegarder.detail'))])]),
      el('button', { class: 'carte', id: 'bouton-restaurer', onclick: () => entree.click() }, [
        el('span', { class: 'texte' }, [el('span', { class: 'titre' }, t('sauvegarde.restaurer')), el('span', { class: 'detail' }, t('sauvegarde.restaurer.detail'))])]),
      m ? el('p', { class: 'message ' + m.type, id: 'message-sauvegarde', role: 'status' }, m.texte) : null,
      m && m.texte === t('sauvegarde.restauree') && lireValeur(CLE_AVANT) ? el('button', { class: 'bouton secondaire large', id: 'bouton-annuler-restauration', onclick: annulerRestauration }, t('sauvegarde.annuler')) : null,
      el('button', { class: 'bouton secondaire large', id: 'bouton-verifier', onclick: verifierBase }, t('verif.bouton')),
      verif ? el('div', { class: 'explication', id: 'resultat-verification' }, verif.length === 0
        ? [el('span', { class: 'verdict' }, t('verif.ok'))]
        : [el('span', { class: 'verdict' }, t('verif.anomalies', { n: verif.length })), ...verif.map(a => el('p', {}, a))]) : null
    ]),
    entree,
    el('div', { class: 'barre' }, [el('button', { class: 'bouton secondaire', id: 'bouton-retour', onclick: () => aller('accueil') }, t('bouton.retour')), el('span')])
  ]);
}

/* ---------- écrans ---------- */
function carte(opts) {
  const droite = opts.pastille
    ? el('span', { class: 'pastille' + (opts.neutre ? ' neutre' : '') }, opts.pastille)
    : icone(ICONE_CHEVRON, opts.principale ? '#FFFFFF' : '#000091', 24);
  return el('button', { class: 'carte' + (opts.principale ? ' principale' : ''), id: opts.id, disabled: !!opts.desactive, onclick: opts.action }, [
    el('span', {}, [el('span', { class: 'titre' }, opts.titre), el('span', { class: 'detail' }, opts.detail)]),
    droite
  ]);
}
function ecranAccueil() {
  const nbRatees = ratéesExistantes(lireProgression()).length;
  return el('div', { class: 'ecran', id: 'ecran-accueil' }, [
    el('main', { class: 'contenu' }, [
      el('div', { class: 'titre-accueil' }, [
        el('div', {}, [el('h1', {}, t('accueil.titre')), el('p', { class: 'aide' }, t('accueil.sousTitre'))]),
        el('button', { class: 'bouton-icone', id: 'lien-sauvegarde', 'aria-label': t('accueil.sauvegarde'), title: t('accueil.sauvegarde'), onclick: () => aller('sauvegarde') },
          icone(['M12 3v12', 'M7 10l5 5 5-5', 'M5 21h14'], '#000091', 24))
      ]),
      sauvegardeAncienne() ? el('button', { class: 'bandeau alerte-sauvegarde', id: 'alerte-sauvegarde', onclick: () => aller('sauvegarde') }, t('accueil.alerteSauvegarde'))
        : MODE_TEST ? el('p', { class: 'bandeau', id: 'bandeau-test' }, t('accueil.modeTest')) : null,
      carte({ id: 'carte-examen', principale: true, titre: t('accueil.examen.titre'),
        detail: MODE_TEST ? t('accueil.examen.detailTest', { n: tailleExamen() }) : t('accueil.examen.detail'), desactive: tailleExamen() === 0, action: demarrerExamen }),
      carte({ id: 'carte-entrainement', titre: t('accueil.entrainement.titre'), detail: t('accueil.entrainement.detail'), action: () => aller('parties') }),
      carte({ id: 'carte-entretien', titre: t('accueil.entretien.titre'), detail: t('accueil.entretien.detail'), desactive: questionsEntretien().length === 0, action: demarrerEntretien }),
      carte({ id: 'carte-revoir', titre: t('accueil.revoir.titre'), detail: nbRatees ? t('accueil.revoir.detail') : t('accueil.revoir.vide'),
        desactive: nbRatees === 0, pastille: nbRatees ? String(nbRatees) : null, action: () => demarrer('revoir') }),
      el('p', { class: 'aide pied' }, [
        t('accueil.sources', { livret: SOURCES.livret, liste: SOURCES.liste }), el('br'),
        el('span', { id: 'version', class: 'version', onclick: tapVersion }, t('accueil.version', { version: VERSION, date: DATE_VERSION })),
        codeActif ? el('span', { class: 'version', id: 'code-actif' }, t('codes.actif', { code: codeActif })) : null
      ])
    ])
  ]);
}
function aller(ecran) { arreterMinuteur(); etat = { ecran, serie: null }; afficher(); }
function ecranParties() {
  const p = lireProgression();
  const cartes = [1, 2, 3, 4, 5].map(n => {
    const nb = questionsPartie(n).length;
    const d = p.parties[String(n)] && p.parties[String(n)].derniere;
    const detail = nb === 0 ? t('parties.vide') : d ? t('parties.derniere', { bonnes: d.bonnes, total: d.total }) : t('parties.jamais');
    return el('button', { class: 'carte', id: 'partie-' + n, disabled: nb === 0, onclick: () => demarrer('partie', n) }, [
      el('span', { class: 'numero', 'aria-hidden': 'true' }, String(n)),
      el('span', { class: 'texte' }, [el('span', { class: 'titre' }, t('partie.' + n)), el('span', { class: 'detail' }, detail)]),
      icone(ICONE_CHEVRON, '#000091', 24)
    ]);
  });
  return el('div', { class: 'ecran', id: 'ecran-parties' }, [
    el('main', { class: 'contenu' }, [el('h1', {}, t('parties.titre')), ...cartes]),
    el('div', { class: 'barre' }, [
      el('button', { class: 'bouton secondaire', id: 'bouton-retour', onclick: () => aller('accueil') }, t('bouton.retour')),
      el('button', { class: 'bouton principal', id: 'bouton-melanger', disabled: questionsQcm().length === 0, onclick: () => demarrer('entrainement') }, t('bouton.melanger'))
    ])
  ]);
}
function retourDepuisSerie() { aller(etat.serie && etat.serie.mode !== 'revoir' ? 'parties' : 'accueil'); }
function texteSource(src) {
  if (!src || src.type === 'test') return t('source.test');
  if (src.type === 'livret') return t('source.livret', { page: src.page });
  if (src.type === 'liste') return t('source.liste', { numero: src.numero });
  return t('source.test');
}
function ecranQuestion() {
  const s = etat.serie; const item = s.items[s.i]; const q = item.q;
  const juste = s.valide && item.ordre[s.choisi] === q.bonne;
  const boutons = item.ordre.map((iChoix, pos) => {
    let classe = 'choix'; let marque = null;
    if (s.valide) {
      if (iChoix === q.bonne) { classe += ' juste'; marque = el('span', { class: 'marque juste' }, [icone(ICONE_JUSTE, '#18753C', 18), t('correction.bonne')]); }
      else if (pos === s.choisi) { classe += ' faux'; marque = el('span', { class: 'marque faux' }, [icone(ICONE_FAUX, '#C9000D', 18), t('correction.tonChoix')]); }
    }
    return el('button', {
      class: classe, 'data-pos': String(pos), 'aria-pressed': !s.valide && pos === s.choisi ? 'true' : 'false', disabled: s.valide,
      onclick: () => { s.choisi = pos; afficher(); }
    }, [el('span', {}, insecable(q.choix[iChoix])), marque]);
  });
  const correction = s.valide ? el('div', { class: 'explication', id: 'explication' }, [
    el('span', { class: 'verdict' }, juste ? t('correction.bravo') : t('correction.rate')),
    el('p', {}, q.explication),
    el('p', { class: 'aide' }, t('correction.source', { source: texteSource(q.source) }))
  ]) : null;
  const derniere = s.i + 1 >= s.items.length;
  const action = !s.valide
    ? el('button', { class: 'bouton principal', id: 'bouton-valider', disabled: s.choisi === null, onclick: valider }, t('bouton.valider'))
    : el('button', { class: 'bouton principal', id: 'bouton-suivante', onclick: suivante }, derniere ? t('bouton.voirResultat') : t('bouton.suivante'));
  return el('div', { class: 'ecran', id: 'ecran-question' }, [
    el('main', { class: 'contenu' }, [
      el('div', { class: 'entete' }, [
        el('div', { class: 'ligne' }, [
          el('span', {}, t('question.partie', { n: q.partie }) + ' · ' + t('partie.' + q.partie)),
          el('span', { id: 'compteur', class: 'compteur' }, t('question.progression', { n: s.i + 1, total: s.items.length }))
        ]),
        el('div', { class: 'jauge', 'aria-hidden': 'true' }, el('div', { style: 'width:' + Math.round(100 * (s.i + (s.valide ? 1 : 0)) / s.items.length) + '%' }))
      ]),
      el('p', { class: 'question', id: 'question', 'data-id': q.id }, insecable(q.question)),
      ...boutons,
      correction
    ]),
    el('div', { class: 'barre' }, [
      el('button', { class: 'bouton secondaire', id: 'bouton-retour', onclick: retourDepuisSerie }, t('bouton.retour')),
      action
    ])
  ]);
}
function ecranFin() {
  const s = etat.serie; const nb = s.ratees.length;
  return el('div', { class: 'ecran', id: 'ecran-fin' }, [
    el('main', { class: 'contenu' }, [
      el('h1', {}, t('fin.titre')),
      el('div', { class: 'resultat' }, [
        el('span', { class: 'score', id: 'score' }, t('fin.score', { bonnes: s.bonnes, total: s.items.length }))
      ]),
      el('p', { class: 'aide', id: 'message-ratees' }, nb === 0 ? t('fin.aucuneRatee') : nb === 1 ? t('fin.ratees.une') : t('fin.ratees.plusieurs', { n: nb }))
    ]),
    el('div', { class: 'barre' }, [
      el('button', { class: 'bouton secondaire', id: 'bouton-accueil', onclick: () => { etat = { ecran: 'accueil', serie: null }; afficher(); } }, t('bouton.accueil')),
      el('button', { class: 'bouton principal', id: 'bouton-recommencer', disabled: s.mode === 'revoir' && ratéesExistantes(lireProgression()).length === 0,
        onclick: () => demarrer(s.mode, s.partie) }, t('bouton.recommencer'))
    ])
  ]);
}
function ecranMessage(texte) {
  return el('div', { class: 'ecran', id: 'ecran-message' }, [el('main', { class: 'contenu' }, [el('p', {}, texte)])]);
}
function afficher() {
  const app = document.getElementById('app');
  const ecrans = { question: ecranQuestion, fin: ecranFin, parties: ecranParties, accueil: ecranAccueil, examen: ecranExamen, resultat: ecranResultat, erreurs: ecranErreurs, entretien: ecranEntretien, sauvegarde: ecranSauvegarde };
  const vue = (ecrans[etat.ecran] || ecranAccueil)();
  app.replaceChildren(vue);
  if (codeActif) app.setAttribute('data-code', codeActif);
  if (outilsVisibles) app.appendChild(panneauCodes());
  document.title = t('appli.titre');
}

/* ---------- codes de test (format T-MOMENT-VARIANTE-GRAINE) ---------- */
// Chaque code ouvre un moment précis avec un état préparé et une graine fixe ; il ne touche jamais à la vraie progression.
function progressionTest(ratees, parties) { return { v: 1, ratees, series: [], parties: parties || {} }; }
const CODES = {
  'T-ACCUEIL-VIDE-001': { graine: 1, progression: () => progressionVide(), ouvrir: () => aller('accueil') },
  'T-PARTIE-P2-003': { graine: 3, progression: () => progressionTest(['T04', 'T05', 'T06'], { '2': { bonnes: 0, total: 3, derniere: { bonnes: 0, total: 3 } } }), ouvrir: () => aller('parties') },
  'T-REVOIR-P2-003': { graine: 3, progression: () => progressionTest(['T04', 'T05', 'T06'], { '2': { bonnes: 0, total: 3, derniere: { bonnes: 0, total: 3 } } }), ouvrir: () => demarrer('revoir') },
  'T-CORRECTION-LONG-001': { graine: 1, progression: () => progressionVide(), ouvrir: () => {
    const q = QUESTIONS.find(x => x.id === 'T03');
    etat = { ecran: 'question', serie: { mode: 'partie', partie: 1, items: [{ q, ordre: [1, 0, 2, 3] }], i: 0, choisi: 0, valide: false, bonnes: 0, ratees: [] } };
    valider();
  } },
  'T-EXAMEN-SEUIL-032': { graine: 32, progression: () => progressionVide(), ouvrir: () => resultatTest(32, 40) },
  'T-EXAMEN-ECHEC-031': { graine: 31, progression: () => progressionVide(), ouvrir: () => resultatTest(31, 40) },
  'T-EXAMEN-TEMPS-045': { graine: 45, progression: () => progressionVide(), ouvrir: () => { const d = Date.now() - DUREE_EXAMEN; demarrerExamen(d, d + DUREE_EXAMEN); terminerExamen(); } },
  'T-EXAMEN-ORANGE-005': { graine: 5, progression: () => progressionVide(), ouvrir: () => { const fin = Date.now() + ALERTE_TEMPS - 1000; demarrerExamen(fin - DUREE_EXAMEN, fin); } },
  'T-ENTRETIEN-EX-001': { graine: 1, progression: () => progressionVide(), ouvrir: demarrerEntretien },
  'T-SAUVEGARDE-VIEILLE-031': { graine: 31, progression: () => progressionTest(['T04'], { '2': { bonnes: 2, total: 3 } }),
    avant: () => ecrireValeur(CLE_SAUVEGARDE, new Date(Date.now() - 31 * 86400000).toISOString()), ouvrir: () => aller('accueil') },
  'T-SAUVEGARDE-ANOMALIE-001': { graine: 1, progression: () => progressionTest(['T04', 'X99'], { '2': { bonnes: 5, total: 3 } }),
    ouvrir: () => { aller('sauvegarde'); verifierBase(); } },
  'T-FIN-ZERO-002': { graine: 2, progression: () => progressionVide(), ouvrir: () => {
    etat = { ecran: 'fin', serie: { mode: 'partie', partie: 2, items: QUESTIONS.filter(q => q.partie === 2).map(q => ({ q, ordre: [0, 1, 2, 3] })), i: 2, choisi: null, valide: true, bonnes: 0, ratees: ['T04', 'T05', 'T06'] } };
    afficher();
  } }
};
// Résultat d'examen fictif sur 40 (les 12 questions TEST ne suffisent pas à un vrai examen de 40)
function resultatTest(bonnes, total) {
  const qcm = QUESTIONS.filter(q => q.type === 'qcm');
  const parParties = { '1': { bonnes: 0, total: 8 }, '2': { bonnes: 0, total: 8 }, '3': { bonnes: 0, total: 8 }, '4': { bonnes: 0, total: 8 }, '5': { bonnes: 0, total: 8 } };
  let reste = bonnes;
  for (const n of ['1', '2', '3', '4', '5']) { const b = Math.min(8, reste); parParties[n].bonnes = b; reste -= b; }
  const erreurs = qcm.slice(0, Math.min(total - bonnes, qcm.length)).map(q => ({ id: q.id, reponse: (q.bonne + 1) % 4 }));
  etat = { ecran: 'resultat', resultat: { bonnes, total, seuil: seuil(total), parParties, duree: 38 * 60000, sansReponse: 0, erreurs } };
  afficher();
}
function normaliserCode(c) {
  return String(c || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '')
    .split('-').map(m => m.length > 3 && m.endsWith('S') ? m.slice(0, -1) : m).join('-').replace(/^(?!T-)/, 'T-');
}
function trouverCode(saisie) {
  const n = normaliserCode(saisie);
  return Object.keys(CODES).find(c => normaliserCode(c) === n) || null;
}
function ouvrirCode(saisie) {
  const code = trouverCode(saisie);
  if (!code) return false;
  const def = CODES[code];
  codeActif = code;
  QUESTIONS = QUESTIONS_TEST;
  rng = mulberry32(def.graine);
  for (const k of Object.keys(sessionStorage)) if (k.startsWith('natq.test.')) sessionStorage.removeItem(k);
  sessionStorage.setItem('natq.test.progression', JSON.stringify(def.progression()));
  if (def.avant) def.avant();
  outilsVisibles = false;
  def.ouvrir();
  return true;
}
let dernierTap = 0;
function tapVersion() {
  const maintenant = Date.now();
  if (maintenant - dernierTap < 400) { outilsVisibles = !outilsVisibles; dernierTap = 0; afficher(); }
  else dernierTap = maintenant;
}
function panneauCodes() {
  const champ = el('input', { id: 'saisie-code', type: 'text', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': t('codes.saisie'), placeholder: t('codes.saisie') });
  const message = el('p', { class: 'aide', id: 'message-code' }, '');
  const lancer = () => { if (!ouvrirCode(champ.value)) message.textContent = t('codes.inconnu'); };
  champ.addEventListener('keydown', e => { if (e.key === 'Enter') lancer(); });
  return el('div', { class: 'panneau', id: 'panneau-codes', role: 'dialog', 'aria-label': t('codes.titre') }, [
    el('div', { class: 'panneau-contenu' }, [
      el('h2', {}, t('codes.titre')),
      ...Object.keys(CODES).map(c => el('button', { class: 'ligne-code', 'data-code': c, onclick: () => ouvrirCode(c) }, [
        el('span', { class: 'code' }, c), el('span', { class: 'aide' }, t('codes.desc.' + c))
      ])),
      el('div', { class: 'saisie' }, [champ, el('button', { class: 'bouton principal', id: 'bouton-ouvrir-code', onclick: lancer }, t('codes.ouvrir'))]),
      message
    ]),
    el('div', { class: 'barre' }, [el('span'), el('button', { class: 'bouton secondaire', id: 'bouton-fermer-codes', onclick: () => { outilsVisibles = false; afficher(); } }, t('bouton.fermer'))])
  ]);
}

/* ---------- démarrage ---------- */
async function lireJson(chemin) {
  const r = await fetch(chemin, { cache: 'no-cache' });
  if (!r.ok) throw new Error(chemin + ' : ' + r.status);
  return r.json();
}
async function demarrage() {
  const params = new URLSearchParams(location.search);
  const graine = parseInt(params.get('graine'), 10);
  if (!isNaN(graine)) rng = mulberry32(graine);
  try {
    const [textes, provisoires, vraies, test] = await Promise.all([
      lireJson('contenus/fr.json'), lireJson('contenus/provisoire.json'), lireJson('contenus/questions.json'), lireJson('donnees/questions-test.json')
    ]);
    T = Object.assign({}, provisoires, textes); // le fichier de contenus l'emporte dès que la clé y existe
    SOURCES = { livret: vraies.livret, liste: vraies.liste };
    MODE_TEST = !(vraies.questions && vraies.questions.length);
    QUESTIONS_TEST = test.questions;
    QUESTIONS = MODE_TEST ? test.questions : vraies.questions;
  } catch (e) {
    // Textes indisponibles : seul message possible sans fichier de contenus.
    const app = document.getElementById('app');
    app.replaceChildren(ecranMessage(navigator.onLine === false ? 'Pas de réseau.' : 'Erreur de chargement.'));
    return;
  }
  const code = params.get('code');
  if (code && ouvrirCode(code)) return;
  afficher();
}
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
demarrage();
