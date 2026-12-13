/* Naturalisation — quiz de révision. Page unique, sans dépendance.
   Aucun texte en dur : tous les textes viennent de contenus/fr.json (clé → texte). */
'use strict';

const VERSION = '1.0';
const DATE_VERSION = '13/12/2026';
const CLE_PROGRESSION = 'natq.progression';
const TAILLE_SERIE = 10;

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
      carte({ id: 'carte-entrainement', principale: true, titre: t('accueil.entrainement.titre'), detail: t('accueil.entrainement.detail'), action: () => aller('parties') }),
      carte({ id: 'carte-entretien', titre: t('accueil.entretien.titre'), detail: t('accueil.entretien.detail'), desactive: true, pastille: t('accueil.bientot'), neutre: true }),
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
function aller(ecran) { etat = { ecran, serie: null }; afficher(); }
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
  const ecrans = { question: ecranQuestion, fin: ecranFin, parties: ecranParties, accueil: ecranAccueil };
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
  'T-FIN-ZERO-002': { graine: 2, progression: () => progressionVide(), ouvrir: () => {
    etat = { ecran: 'fin', serie: { mode: 'partie', partie: 2, items: QUESTIONS.filter(q => q.partie === 2).map(q => ({ q, ordre: [0, 1, 2, 3] })), i: 2, choisi: null, valide: true, bonnes: 0, ratees: ['T04', 'T05', 'T06'] } };
    afficher();
  } }
};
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
  sessionStorage.setItem('natq.test.progression', JSON.stringify(def.progression()));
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
    const [textes, vraies, test] = await Promise.all([
      lireJson('contenus/fr.json'), lireJson('contenus/questions.json'), lireJson('donnees/questions-test.json')
    ]);
    T = textes;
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
