/* Naturalisation — quiz de révision. Page unique, sans dépendance.
   Aucun texte en dur : tous les textes viennent de contenus/fr.json (clé → texte). */
'use strict';

const VERSION = '0.1';
const DATE_VERSION = '13/12/2026';
const CLE_PROGRESSION = 'natq.progression';
const TAILLE_SERIE = 10;

let T = {};             // textes
let SOURCES = {};       // édition du livret, date de la liste
let QUESTIONS = [];     // questions utilisées (vraies, ou TEST tant qu'il n'y en a pas)
let MODE_TEST = false;  // vrai quand l'appli tourne sur les questions TEST
let rng = Math.random;
let etat = { ecran: 'accueil', serie: null };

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
function lireProgression() {
  try {
    const p = JSON.parse(localStorage.getItem(CLE_PROGRESSION));
    if (p && p.v === 1 && Array.isArray(p.ratees)) return p;
  } catch (e) { /* progression illisible : on repart de zéro */ }
  return progressionVide();
}
function ecrireProgression(p) {
  try { localStorage.setItem(CLE_PROGRESSION, JSON.stringify(p)); } catch (e) { /* stockage plein ou interdit */ }
}
function ratéesExistantes(p) {
  const ids = new Set(QUESTIONS.map(q => q.id));
  return p.ratees.filter(id => ids.has(id));
}

/* ---------- séries ---------- */
function questionsQcm() { return QUESTIONS.filter(q => q.type === 'qcm'); }
function nouvelleSerie(mode) {
  let base;
  if (mode === 'revoir') {
    const ids = new Set(ratéesExistantes(lireProgression()));
    base = melanger(questionsQcm().filter(q => ids.has(q.id)));
  } else {
    base = melanger(questionsQcm()).slice(0, TAILLE_SERIE);
  }
  return {
    mode,
    items: base.map(q => ({ q, ordre: melanger(q.choix.map((_, i) => i)) })),
    i: 0, choisi: null, valide: false, bonnes: 0, ratees: []
  };
}
function demarrer(mode) {
  etat = { ecran: 'question', serie: nouvelleSerie(mode) };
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
  ecrireProgression(p);
  etat.ecran = 'fin'; afficher();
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
      el('div', {}, [el('h1', {}, t('accueil.titre')), el('p', { class: 'aide' }, t('accueil.sousTitre'))]),
      MODE_TEST ? el('p', { class: 'bandeau', id: 'bandeau-test' }, t('accueil.modeTest')) : null,
      carte({ id: 'carte-examen', titre: t('accueil.examen.titre'), detail: t('accueil.examen.detail'), desactive: true, pastille: t('accueil.bientot'), neutre: true }),
      carte({ id: 'carte-entrainement', principale: true, titre: t('accueil.entrainement.titre'), detail: t('accueil.entrainement.detail'), action: () => demarrer('entrainement') }),
      carte({ id: 'carte-entretien', titre: t('accueil.entretien.titre'), detail: t('accueil.entretien.detail'), desactive: true, pastille: t('accueil.bientot'), neutre: true }),
      carte({ id: 'carte-revoir', titre: t('accueil.revoir.titre'), detail: nbRatees ? t('accueil.revoir.detail') : t('accueil.revoir.vide'),
        desactive: nbRatees === 0, pastille: nbRatees ? String(nbRatees) : null, action: () => demarrer('revoir') }),
      el('p', { class: 'aide pied' }, [
        t('accueil.sources', { livret: SOURCES.livret, liste: SOURCES.liste }), el('br'),
        el('span', { id: 'version' }, t('accueil.version', { version: VERSION, date: DATE_VERSION }))
      ])
    ])
  ]);
}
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
    }, [el('span', {}, q.choix[iChoix]), marque]);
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
      el('p', { class: 'question', id: 'question', 'data-id': q.id }, q.question),
      ...boutons,
      correction
    ]),
    el('div', { class: 'barre' }, [
      el('button', { class: 'bouton secondaire', id: 'bouton-retour', onclick: () => { etat = { ecran: 'accueil', serie: null }; afficher(); } }, t('bouton.retour')),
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
        onclick: () => demarrer(s.mode) }, t('bouton.recommencer'))
    ])
  ]);
}
function ecranMessage(texte) {
  return el('div', { class: 'ecran', id: 'ecran-message' }, [el('main', { class: 'contenu' }, [el('p', {}, texte)])]);
}
function afficher() {
  const app = document.getElementById('app');
  const vue = etat.ecran === 'question' ? ecranQuestion() : etat.ecran === 'fin' ? ecranFin() : ecranAccueil();
  app.replaceChildren(vue);
  document.title = t('appli.titre');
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
    const [textes, vraies, test] = await Promise.all([
      lireJson('contenus/fr.json'), lireJson('contenus/questions.json'), lireJson('donnees/questions-test.json')
    ]);
    T = textes;
    SOURCES = { livret: vraies.livret, liste: vraies.liste };
    MODE_TEST = !(vraies.questions && vraies.questions.length);
    QUESTIONS = MODE_TEST ? test.questions : vraies.questions;
  } catch (e) {
    // Textes indisponibles : seul message possible sans fichier de contenus.
    const app = document.getElementById('app');
    app.replaceChildren(ecranMessage(navigator.onLine === false ? 'Pas de réseau.' : 'Erreur de chargement.'));
    return;
  }
  afficher();
}
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
demarrage();
