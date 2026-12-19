// Tests automatiques : données, textes, parcours complet, mesures d'affichage, hors ligne.
// Lancer : npm test   (Chrome : variable CHROME, sinon /usr/bin/google-chrome)
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const CAPTURES = join(RACINE, 'tests', 'captures');
mkdirSync(CAPTURES, { recursive: true });
let echecs = 0, reussis = 0;
function verifier(cond, message) {
  if (cond) { reussis++; } else { echecs++; console.log('ÉCHEC  ' + message); }
}
const json = p => JSON.parse(readFileSync(join(RACINE, p), 'utf8'));

/* ---------- 1. Données et textes ---------- */
const textesContenus = json('contenus/fr.json');
const provisoires = json('contenus/provisoire.json');
const textes = { ...provisoires, ...textesContenus };
const avertissements = [];
for (const cle of Object.keys(provisoires)) if (!cle.startsWith('_') && cle in textesContenus) avertissements.push(`clé déjà dans fr.json, à retirer de provisoire.json : ${cle}`);
const vraies = json('contenus/questions.json');
const test = json('donnees/questions-test.json');
const code = readFileSync(join(RACINE, 'app.js'), 'utf8');
const clesUtilisees = new Set([...code.matchAll(/\bt\('([^']+)'\s*[,)]/g)].map(m => m[1]));
for (const n of [1, 2, 3, 4, 5]) clesUtilisees.add('partie.' + n);
for (const m of code.matchAll(/'(T-[A-Z0-9]+-[A-Z0-9]+-\d{3})'/g)) clesUtilisees.add('codes.desc.' + m[1]);
for (const m of code.matchAll(/erreur: '([^']+)'/g)) clesUtilisees.add(m[1]);
for (const cle of clesUtilisees) verifier(cle in textes, `clé de texte absente de contenus/fr.json : ${cle}`);
for (const cle of Object.keys(provisoires)) if (!cle.startsWith('_')) verifier(clesUtilisees.has(cle), `clé inutilisée dans contenus/provisoire.json : ${cle}`);
// Une clé inutilisée de fr.json n'est pas une erreur du Chantier : son retrait se demande à Contenus (a-traiter.md).
for (const cle of Object.keys(textesContenus)) if (!cle.startsWith('_') && !clesUtilisees.has(cle)) avertissements.push(`clé de fr.json plus utilisée par le code (retrait à demander à Contenus) : ${cle}`);
// Aucun texte français en dur dans le code affiché (hors message d'erreur de secours, faute de textes)
const enDur = [...code.matchAll(/el\([^)]*?,\s*'[A-Za-zÀ-ÿ]{3,}[^']*'\)/g)].map(m => m[0]);
verifier(enDur.length === 0, `texte en dur dans app.js : ${enDur.join(' | ')}`);

function verifierQuestions(liste, nom, exigeSource) {
  const ids = new Set();
  for (const q of liste) {
    verifier(!ids.has(q.id), `${nom} : identifiant en double ${q.id}`); ids.add(q.id);
    verifier([1, 2, 3, 4, 5].includes(q.partie), `${nom} ${q.id} : partie invalide`);
    verifier(typeof q.question === 'string' && q.question.length > 5, `${nom} ${q.id} : libellé manquant`);
    if (q.type === 'qcm') {
      verifier(Array.isArray(q.choix) && q.choix.length === 4, `${nom} ${q.id} : il faut 4 choix`);
      verifier(Number.isInteger(q.bonne) && q.bonne >= 0 && q.bonne < 4, `${nom} ${q.id} : bonne réponse invalide`);
      verifier(new Set(q.choix).size === q.choix.length, `${nom} ${q.id} : choix en double`);
      verifier(typeof q.explication === 'string' && q.explication.length > 0, `${nom} ${q.id} : explication manquante`);
    } else verifier(q.type === 'entretien', `${nom} ${q.id} : type inconnu`);
    verifier(q.source && ['livret', 'liste', 'test'].includes(q.source.type), `${nom} ${q.id} : source manquante`);
    if (exigeSource) {
      verifier(q.source && q.source.type !== 'test', `${nom} ${q.id} : une vraie question doit citer le livret ou la liste`);
      if (q.source && q.source.type === 'livret') verifier(Number.isInteger(q.source.page), `${nom} ${q.id} : page du livret manquante`);
      if (q.source && q.source.type === 'liste') verifier(Number.isInteger(q.source.numero), `${nom} ${q.id} : numéro de la liste manquant`);
      verifier(!q.test, `${nom} ${q.id} : question marquée TEST parmi les vraies`);
    } else verifier(q.test === true && q.question.startsWith('TEST'), `${nom} ${q.id} : question de test non marquée TEST`);
  }
}
verifierQuestions(test.questions, 'questions-test', false);
verifierQuestions(vraies.questions, 'questions', true);
verifier(test.questions.length === 12, 'il faut 12 questions TEST (bible)');
if (vraies.questions.length) {
  const qcmVraies = vraies.questions.filter(q => q.type === 'qcm');
  for (const n of [1, 2, 3, 4, 5]) verifier(qcmVraies.some(q => q.partie === n), `vraies questions : partie ${n} non vide`);
  verifier(qcmVraies.filter(q => q.situation).length >= 12, 'au moins 12 mises en situation pour l\'examen');
  verifier(qcmVraies.filter(q => !q.situation).length >= 28, 'au moins 28 questions de connaissance pour l\'examen');
  for (const q of vraies.questions) {
    if ('situation' in q) verifier(typeof q.situation === 'boolean', `questions ${q.id} : « situation » doit valoir true ou false`);
    if ('liste' in q) verifier(Number.isInteger(q.liste) && q.liste >= 1, `questions ${q.id} : rang « liste » invalide`);
    if (q.type === 'entretien') verifier(typeof q.conseil === 'string' && q.conseil.length > 0, `questions ${q.id} : conseil manquant`);
    if (q.source && q.source.type === 'livret') verifier(q.source.page >= 1 && q.source.page <= 83, `questions ${q.id} : page du livret hors des 83 pages`);
    else verifier(q.source && q.source.type === 'liste' && q.source.numero >= 1 && q.source.numero <= 259, `questions ${q.id} : source « liste » sans numéro valide (1 à 259)`);
    // Une réponse qui ne vient pas du livret nomme sa source officielle dans l'explication
    if (q.type === 'qcm' && q.source && q.source.type === 'liste') verifier(/vie-publique\.fr|service-public\.fr/.test(q.explication), `questions ${q.id} : explication sans source officielle nommée`);
  }
  verifier(typeof vraies.liste === 'string' && !vraies.liste.includes('['), 'date de la liste officielle renseignée');
}
verifier(Object.keys(provisoires).filter(k => !k.startsWith('_')).every(k => !(k in textesContenus)), 'provisoire.json ne garde aucune clé déjà dans fr.json');
verifier(new Set(test.questions.map(q => q.partie)).size === 5, 'les questions TEST couvrent les 5 parties');
verifier(test.questions.some(q => q.type === 'entretien'), 'une question TEST d\'entretien');
verifier(test.questions.some(q => q.question.length > 200), 'une question TEST au libellé très long');
const sw = readFileSync(join(RACINE, 'sw.js'), 'utf8');
for (const f of [...sw.matchAll(/'([^']+\.(?:html|css|js|json|svg|png|webmanifest))'/g)].map(m => m[1]))
  verifier(existsSync(join(RACINE, f)), `fichier mis en cache absent : ${f}`);
verifier(sw.includes(`natq-${code.match(/VERSION = '([^']+)'/)[1]}`), 'le nom du cache suit le numéro de version');

/* ---------- 2. Serveur local ---------- */
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const serveur = createServer((req, res) => {
  let chemin = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[\/\\])+/, '');
  if (chemin.endsWith('/')) chemin += 'index.html';
  const fichier = join(RACINE, chemin);
  if (!fichier.startsWith(RACINE) || !existsSync(fichier) || statSync(fichier).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(fichier)] || 'application/octet-stream' });
  res.end(readFileSync(fichier));
});
await new Promise(r => serveur.listen(0, '127.0.0.1', r));
const ADRESSE = `http://localhost:${serveur.address().port}/`;
const navigateur = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });

/* ---------- 3. Mesures d'affichage ---------- */
async function audit(page, nom, { defilementPermis = false } = {}) {
  const m = await page.evaluate(() => {
    const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const fond = e => { while (e) { const c = getComputedStyle(e).backgroundColor; const a = c.match(/[\d.]+/g); if (a && (a.length < 4 || +a[3] > 0.5)) return c; e = e.parentElement; } return 'rgb(255,255,255)'; };
    const contrastes = [], cibles = [], tailles = new Set(), debordements = [];
    for (const e of document.querySelectorAll('#app *')) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const aTexte = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (aTexte) {
        const cs = getComputedStyle(e);
        const a = lum(cs.color), b = lum(fond(e));
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        if (ratio < 4.5) contrastes.push(`${e.textContent.trim().slice(0, 30)} (${ratio.toFixed(2)})`);
        tailles.add(cs.fontSize);
        if (e.scrollWidth > e.clientWidth + 1 && cs.overflowX !== 'auto') debordements.push(e.textContent.trim().slice(0, 30));
      }
      if (e.matches('button, a') && (r.height < 44 || r.width < 44)) cibles.push(`${e.textContent.trim().slice(0, 20)} ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    const racine = document.querySelector('#panneau-codes') || document;
    const contenu = racine.querySelector('.contenu, .panneau-contenu'), barre = racine.querySelector('.barre');
    const chevauchements = [];
    if (contenu) {
      const enfants = [...contenu.children].map(e => [e, e.getBoundingClientRect()]);
      for (let i = 1; i < enfants.length; i++) if (enfants[i][1].top < enfants[i - 1][1].bottom - 1) chevauchements.push(enfants[i][0].textContent.trim().slice(0, 30));
      for (const e of contenu.querySelectorAll('*')) if (e.scrollHeight > e.clientHeight + 1 && getComputedStyle(e).overflowY === 'visible' && e.children.length) chevauchements.push('déborde : ' + e.textContent.trim().slice(0, 30));
    }
    return { chevauchements,
      contrastes, cibles, tailles: [...tailles], debordements,
      defile: contenu ? contenu.scrollHeight > contenu.clientHeight + 1 : false,
      largeur: document.documentElement.scrollWidth > window.innerWidth,
      pageDefile: document.documentElement.scrollHeight > window.innerHeight + 1,
      barreVisible: barre ? barre.getBoundingClientRect().bottom <= window.innerHeight + 1 && barre.getBoundingClientRect().top >= contenu.getBoundingClientRect().bottom - 1 : true
    };
  });
  verifier(m.contrastes.length === 0, `${nom} : contraste < 4,5 : ${m.contrastes.join(', ')}`);
  verifier(m.cibles.length === 0, `${nom} : zone tactile < 44 px : ${m.cibles.join(', ')}`);
  verifier(m.tailles.every(t => ['14px', '16px', '18px', '24px'].includes(t)), `${nom} : taille de texte hors gamme : ${m.tailles.join(', ')}`);
  verifier(m.debordements.length === 0, `${nom} : texte coupé : ${m.debordements.join(', ')}`);
  verifier(m.chevauchements.length === 0, `${nom} : éléments qui se chevauchent : ${m.chevauchements.join(', ')}`);
  verifier(!m.largeur, `${nom} : défilement horizontal`);
  verifier(!m.pageDefile, `${nom} : la page entière défile`);
  verifier(m.barreVisible, `${nom} : boutons du bas recouverts ou hors écran`);
  if (!defilementPermis) verifier(!m.defile, `${nom} : l'écran défile`);
}

// Mode TEST : l'appli reçoit une liste de vraies questions vide, donc utilise les 12 questions TEST de la bible.
async function contexteTest(options) {
  const ctx = await navigateur.newContext(options);
  await ctx.route('**/contenus/questions.json', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...vraies, questions: [] }) }));
  return ctx;
}
async function contexteQuestions(options, questions) {
  const ctx = await navigateur.newContext(options);
  await ctx.route('**/contenus/questions.json', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...vraies, questions }) }));
  return ctx;
}
async function ouvrir(contexte, graine = 42) {
  const page = await contexte.newPage();
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') erreurs.push(m.text()); });
  await page.goto(ADRESSE + '?graine=' + graine);
  await page.waitForSelector('#ecran-accueil');
  return { page, erreurs };
}
const parId = Object.fromEntries(test.questions.map(q => [q.id, q]));

/* ---------- 4. Parcours complet (390 × 664) ---------- */
const contexte = await contexteTest({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const { page, erreurs } = await ouvrir(contexte);
verifier(await page.isVisible('#bandeau-test'), 'bandeau « questions de test » affiché');
verifier(await page.isDisabled('#carte-revoir'), 'À revoir désactivé sans question ratée');
await audit(page, 'accueil');
await page.screenshot({ path: join(CAPTURES, '1-accueil.png') });

await page.tap('#carte-entrainement');
await page.waitForSelector('#ecran-parties');
await audit(page, 'parties');
await page.screenshot({ path: join(CAPTURES, '1b-parties.png') });
await page.tap('#bouton-melanger');
let attenduBonnes = 0, attenduRatees = [], ordre = [];
for (let i = 0; i < 10; i++) {
  await page.waitForSelector('#question');
  const id = await page.getAttribute('#question', 'data-id'); ordre.push(id);
  const q = parId[id];
  verifier(q && q.type === 'qcm', `question ${i + 1} : QCM attendu (${id})`);
  verifier((await page.textContent('#compteur')).trim() === `${i + 1} / 10`, `compteur à la question ${i + 1}`);
  verifier(await page.isDisabled('#bouton-valider'), 'Valider désactivé tant que rien n\'est choisi');
  const long = q.question.length > 200;
  await audit(page, `question ${id}`, { defilementPermis: long });
  if (i === 0) await page.screenshot({ path: join(CAPTURES, '2-question.png') });
  // Réponse juste aux questions paires, fausse aux impaires
  const textesChoix = await page.$$eval('.choix > span:first-child', l => l.map(e => e.textContent.replace(/\u2011/g, '-')));
  const posJuste = textesChoix.indexOf(q.choix[q.bonne]);
  const pos = i % 2 === 0 ? posJuste : (posJuste + 1) % 4;
  await page.tap(`.choix[data-pos="${pos}"]`);
  await page.tap('#bouton-valider');
  await page.waitForSelector('#explication');
  if (i % 2 === 0) attenduBonnes++; else attenduRatees.push(id);
  verifier(await page.isVisible('.choix.juste .marque.juste'), `question ${id} : bonne réponse marquée (icône + mot)`);
  verifier((await page.$$('.choix.faux')).length === (i % 2 === 0 ? 0 : 1), `question ${id} : mauvais choix marqué seulement s'il est faux`);
  await audit(page, `correction ${id}`, { defilementPermis: true });
  if (i === 1) await page.screenshot({ path: join(CAPTURES, '3-correction.png') });
  if (long) await page.screenshot({ path: join(CAPTURES, '3b-libelle-long.png') });
  await page.tap('#bouton-suivante');
}
await page.waitForSelector('#ecran-fin');
verifier((await page.textContent('#score')).trim() === `${attenduBonnes} / 10`, `score de fin = ${attenduBonnes} / 10`);
await audit(page, 'fin de série');
await page.screenshot({ path: join(CAPTURES, '4-fin.png') });
const prog = await page.evaluate(() => JSON.parse(localStorage.getItem('natq.progression')));
verifier(prog.ratees.length === attenduRatees.length && attenduRatees.every(id => prog.ratees.includes(id)), 'questions ratées gardées');
verifier(prog.series.length === 1 && prog.series[0].bonnes === attenduBonnes, 'série enregistrée');
const totalParties = Object.values(prog.parties).reduce((s, p) => s + p.total, 0);
verifier(totalParties === 10, 'progression par partie = 10 réponses');
verifier(!JSON.stringify(prog).match(/nom|naissance|dossier|mail/i), 'aucune donnée personnelle dans la progression');

// Rechargement : la progression reste
await page.reload(); await page.waitForSelector('#ecran-accueil');
verifier((await page.textContent('#carte-revoir .pastille')).trim() === String(attenduRatees.length), 'À revoir affiche le nombre de ratées après rechargement');

// À revoir : tout juste → la liste se vide
await page.tap('#carte-revoir');
for (let i = 0; i < attenduRatees.length; i++) {
  await page.waitForSelector('#question');
  const q = parId[await page.getAttribute('#question', 'data-id')];
  verifier(attenduRatees.includes(q.id), `À revoir ne propose que des ratées (${q.id})`);
  const textesChoix = await page.$$eval('.choix > span:first-child', l => l.map(e => e.textContent.replace(/\u2011/g, '-')));
  await page.tap(`.choix[data-pos="${textesChoix.indexOf(q.choix[q.bonne])}"]`);
  await page.tap('#bouton-valider'); await page.tap('#bouton-suivante');
}
await page.waitForSelector('#ecran-fin');
verifier(await page.isDisabled('#bouton-recommencer'), 'Recommencer désactivé quand il ne reste rien à revoir');
await page.tap('#bouton-accueil');
verifier(await page.isDisabled('#carte-revoir'), 'À revoir vide après avoir tout corrigé (état « Rien à revoir »)');
// Entraînement par partie : partie 2, tout faux
await page.tap('#carte-entrainement');
const partie2 = test.questions.filter(q => q.partie === 2 && q.type === 'qcm').map(q => q.id);
verifier((await page.textContent('#partie-2 .detail')).trim() === textes['parties.jamais'], 'partie 2 : « Pas encore commencée »');
await page.tap('#partie-2');
for (let i = 0; i < partie2.length; i++) {
  await page.waitForSelector('#question');
  const q = parId[await page.getAttribute('#question', 'data-id')];
  verifier(q.partie === 2, `série de la partie 2 : question ${q.id} de la partie 2`);
  const textesChoix = await page.$$eval('.choix > span:first-child', l => l.map(e => e.textContent.replace(/\u2011/g, '-')));
  await page.tap(`.choix[data-pos="${(textesChoix.indexOf(q.choix[q.bonne]) + 1) % 4}"]`);
  await page.tap('#bouton-valider'); await page.tap('#bouton-suivante');
}
await page.waitForSelector('#ecran-fin');
verifier((await page.textContent('#score')).trim() === `0 / ${partie2.length}`, 'partie 2 : toutes ratées, score 0');
verifier((await page.textContent('#message-ratees')).includes(String(partie2.length)), 'partie 2 : nombre de ratées annoncé');
await page.tap('#bouton-accueil'); await page.tap('#carte-entrainement');
verifier((await page.textContent('#partie-2 .detail')).trim() === textes['parties.derniere'].replace('{bonnes}', 0).replace('{total}', partie2.length), 'partie 2 : dernier score affiché');
await page.tap('#bouton-retour');
verifier(await page.isVisible('#ecran-accueil'), 'Retour des parties vers l\'accueil');
verifier(erreurs.length === 0, `erreurs dans la console : ${erreurs.join(' | ')}`);

// Même graine → même tirage (reproductible)
const { page: page2 } = await ouvrir(contexte);
await page2.tap('#carte-entrainement'); await page2.tap('#bouton-melanger');
const ordre2 = [];
for (let i = 0; i < 10; i++) {
  await page2.waitForSelector('#question'); ordre2.push(await page2.getAttribute('#question', 'data-id'));
  await page2.tap('.choix[data-pos="0"]'); await page2.tap('#bouton-valider'); await page2.tap('#bouton-suivante');
}
verifier(ordre.join() === ordre2.join(), 'même graine, même ordre de questions');
await page2.close();

/* ---------- 5. Hors ligne ---------- */
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload(); await page.waitForSelector('#ecran-accueil');
await contexte.setOffline(true);
await page.reload();
verifier(await page.waitForSelector('#ecran-accueil', { timeout: 5000 }).then(() => true, () => false), 'l\'appli s\'ouvre sans réseau');
await page.tap('#carte-entrainement'); await page.tap('#bouton-melanger');
verifier(await page.isVisible('#question'), 'entraînement possible sans réseau');
await contexte.setOffline(false);
await contexte.close();

/* ---------- 5b. Examen blanc ---------- */
{
  const ctx = await contexteTest({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await ctx.clock.install({ time: new Date('2026-12-13T10:00:00') });
  const { page: p, erreurs: errs } = await ouvrir(ctx, 11);
  // Calculs du seuil et des durées
  const calc = await p.evaluate(() => [seuil(40), estReussi(31, 40), estReussi(32, 40), seuil(11), formatDuree(65 * 60000), formatDuree(12 * 60000), formatMinuteur(45 * 60000)]);
  verifier(calc[0] === 32, 'seuil sur 40 = 32');
  verifier(calc[1] === false && calc[2] === true, '31/40 échoue, 32/40 réussit');
  verifier(calc[3] === 9, "seuil réduit à l'examen de 11 questions TEST = 9");
  verifier(calc[4] === '1 h 05' && calc[5] === '12 min', 'durées au format « 12 min » / « 1 h 05 »');
  verifier(calc[6] === '45:00', 'minuteur de départ 45:00');
  const qcmTest = test.questions.filter(q => q.type === 'qcm');
  async function passerExamen(nbJustes, { passerPremiere = false } = {}) {
    await p.tap('#carte-examen');
    await p.waitForSelector('#ecran-examen');
    verifier((await p.textContent('#compteur')).trim() === textes['examen.entete'].replace('{n}', 1).replace('{total}', qcmTest.length), "compteur d'examen au départ");
    let premiere = null; const vues = []; let justes = 0; const ratees = [];
    if (passerPremiere) { premiere = await p.getAttribute('#question', 'data-id'); await p.tap('#bouton-passer'); }
    for (let i = 0; i < qcmTest.length; i++) {
      await p.waitForSelector('#question');
      const q = parId[await p.getAttribute('#question', 'data-id')];
      vues.push(q.id);
      if (i === 0) { await audit(p, "question d'examen"); await p.screenshot({ path: join(CAPTURES, '6-examen.png') }); }
      const textesChoix = await p.$$eval('.choix > span:first-child', l => l.map(e => e.textContent.replace(/\u2011/g, '-')));
      const posJuste = textesChoix.indexOf(q.choix[q.bonne]);
      const juste = justes < nbJustes;
      await p.tap(`.choix[data-pos="${juste ? posJuste : (posJuste + 1) % 4}"]`);
      verifier((await p.$$('.choix.juste, .choix.faux, #explication')).length === 0, "aucune correction pendant l'examen");
      await p.tap('#bouton-valider');
      if (juste) justes++; else ratees.push(q.id);
    }
    await p.waitForSelector('#ecran-resultat');
    if (passerPremiere) verifier(vues[vues.length - 1] === premiere, 'une question passée revient à la fin');
    verifier(new Set(vues).size === qcmTest.length, "chaque question d'examen posée une fois");
    return ratees;
  }
  const ratees1 = await passerExamen(9, { passerPremiere: true });
  verifier((await p.textContent('#score')).trim() === textes['resultat.reussi'].replace('{bonnes}', 9).replace('{total}', 11), 'examen réussi à 9 / 11 (seuil 9)');
  verifier(await p.isVisible('#verdict.reussi'), 'verdict réussi en vert');
  const sommeParties = await p.$$eval('.ligne-score .valeur', l => l.map(e => +e.textContent.split('/')[1]).reduce((a, b) => a + b, 0));
  verifier(sommeParties === 11, 'les scores par partie totalisent 11 questions');
  await audit(p, "résultat d'examen réussi");
  await p.screenshot({ path: join(CAPTURES, '7-resultat-reussi.png') });
  await p.tap('#bouton-erreurs');
  verifier((await p.$$('.fiche-erreur')).length === 2, 'Mes erreurs : 2 fiches');
  await audit(p, 'mes erreurs', { defilementPermis: true });
  await p.screenshot({ path: join(CAPTURES, '8-erreurs.png') });
  await p.tap('#bouton-retour'); await p.tap('#bouton-accueil');
  const prog = await p.evaluate(() => JSON.parse(localStorage.getItem('natq.progression')));
  verifier(ratees1.every(id => prog.ratees.includes(id)), "erreurs d'examen ajoutées à « À revoir »");
  verifier(prog.series.some(x => x.mode === 'examen' && x.bonnes === 9 && x.total === 11), 'examen enregistré dans la progression');
  await passerExamen(8);
  verifier((await p.textContent('#score')).trim() === textes['resultat.echoue'].replace('{bonnes}', 8).replace('{total}', 11), 'examen échoué à 8 / 11');
  verifier(await p.isVisible('#verdict.echoue'), 'verdict échoué en rouge, avec icône et mot');
  await audit(p, "résultat d'examen échoué");
  await p.tap('#bouton-accueil');
  // Quitter : confirmation propre à l'appli
  await p.tap('#carte-examen'); await p.tap('#bouton-quitter');
  verifier(await p.isVisible('#bouton-continuer'), 'Quitter demande confirmation');
  await audit(p, "confirmation de sortie d'examen");
  await p.tap('#bouton-continuer');
  verifier(await p.isVisible('#ecran-examen'), "Continuer garde l'examen");
  await p.tap('#bouton-quitter'); await p.tap('#bouton-confirmer-quitter');
  verifier(await p.isVisible('#ecran-accueil'), "Quitter revient à l'accueil");
  // Minuteur : orange sous 5 min, fin automatique à 45 min
  await p.tap('#carte-examen');
  await ctx.clock.runFor('40:01');
  verifier(await p.isVisible('#minuteur.alerte'), 'minuteur orange sous 5 min');
  verifier((await p.textContent('#minuteur')).trim() === '4:59', 'minuteur à 4:59');
  await audit(p, 'examen, minuteur orange');
  await ctx.clock.runFor('05:00');
  await p.waitForSelector('#ecran-resultat');
  verifier((await p.textContent('#temps-ecoule')).includes('11'), 'temps écoulé : 11 questions sans réponse');
  verifier((await p.textContent('#score')).includes('0 / 11'), 'temps écoulé sans réponse : 0 / 11');
  await audit(p, 'résultat temps écoulé');
  verifier(errs.length === 0, `examen : erreurs ${errs.join(' | ')}`);
  await ctx.close();
}

/* ---------- 5c. Entretien, sauvegarde, restauration, vérification ---------- */
{
  const ctx = await contexteTest({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, acceptDownloads: true });
  const { page: p, erreurs: errs } = await ouvrir(ctx, 4);
  // Entretien
  verifier(!(await p.isDisabled('#carte-entretien')), "Questions d'entretien actives");
  await p.tap('#carte-entretien');
  await p.waitForSelector('#ecran-entretien');
  const qe = test.questions.find(q => q.type === 'entretien');
  verifier((await p.getAttribute('#question', 'data-id')) === qe.id, "la question d'entretien est posée");
  verifier(/vous/i.test(await p.textContent('#question')), "question d'entretien au vouvoiement");
  verifier(!(await p.isVisible('#conseil')), 'conseil caché au départ');
  await audit(p, 'entretien');
  await p.tap('#bouton-conseil');
  verifier((await p.textContent('#conseil')).includes(qe.conseil), 'conseil affiché');
  await audit(p, 'entretien, conseil ouvert');
  await p.screenshot({ path: join(CAPTURES, '9-entretien.png') });
  await p.tap('#bouton-suivante');
  verifier(await p.isVisible('#ecran-accueil'), "fin de l'entretien : retour à l'accueil");

  // Pas d'alerte sans progression
  verifier(!(await p.isVisible('#alerte-sauvegarde')), 'pas de rappel de sauvegarde sans progression');
  // Une série pour créer une progression
  await p.tap('#carte-entrainement'); await p.tap('#partie-1');
  for (let i = 0; i < 3; i++) { await p.waitForSelector('#question'); await p.tap('.choix[data-pos="0"]'); await p.tap('#bouton-valider'); await p.tap('#bouton-suivante'); }
  await p.tap('#bouton-accueil');
  verifier(await p.isVisible('#alerte-sauvegarde'), 'rappel de sauvegarde : progression jamais sauvegardée');
  await audit(p, 'accueil avec rappel de sauvegarde');
  await p.tap('#alerte-sauvegarde');
  await p.waitForSelector('#ecran-sauvegarde');
  verifier((await p.textContent('#derniere-sauvegarde')).includes(textes['sauvegarde.jamais']), 'dernière sauvegarde : Jamais');
  await audit(p, 'écran de sauvegarde');
  await p.screenshot({ path: join(CAPTURES, '10-sauvegarde.png') });

  // Sauvegarder : un fichier complet
  const [telechargement] = await Promise.all([p.waitForEvent('download'), p.tap('#bouton-sauvegarder')]);
  const chemin = await telechargement.path();
  const fichier = JSON.parse(readFileSync(chemin, 'utf8'));
  const progAvant = await p.evaluate(() => JSON.parse(localStorage.getItem('natq.progression')));
  verifier(fichier.appli === 'naturalisation-quiz' && fichier.format === 1, 'fichier de sauvegarde identifié');
  verifier(JSON.stringify(fichier.progression) === JSON.stringify(progAvant), 'la sauvegarde contient toute la progression');
  verifier(/^naturalisation-sauvegarde-\d{4}-\d{2}-\d{2}\.json$/.test(telechargement.suggestedFilename()), 'nom du fichier de sauvegarde');
  verifier((await p.textContent('#message-sauvegarde')).trim() === textes['sauvegarde.faite'], 'message « Sauvegarde faite »');
  verifier(!(await p.textContent('#derniere-sauvegarde')).includes(textes['sauvegarde.jamais']), 'date de dernière sauvegarde affichée');
  await p.tap('#bouton-retour');
  verifier(!(await p.isVisible('#alerte-sauvegarde')), 'plus de rappel juste après une sauvegarde');
  await p.tap('#lien-sauvegarde');

  // Restaurer : refus sans rien changer
  async function restaurerTexte(texte) {
    await p.setInputFiles('#fichier-restauration', { name: 'f.json', mimeType: 'application/json', buffer: Buffer.from(texte) });
    await p.waitForSelector('#message-sauvegarde');
    await p.waitForTimeout(50);
    return (await p.textContent('#message-sauvegarde')).trim();
  }
  const progJson = () => p.evaluate(() => localStorage.getItem('natq.progression'));
  const etatInitial = await progJson();
  verifier(await restaurerTexte('{pas du json') === textes['sauvegarde.abime'], 'fichier abîmé refusé');
  verifier(await restaurerTexte(JSON.stringify({ appli: 'autre-appli', format: 1, progression: progAvant })) === textes['sauvegarde.etranger'], 'fichier étranger refusé');
  verifier(await restaurerTexte(JSON.stringify({ ...fichier, format: 2 })) === textes['sauvegarde.recent'], 'fichier plus récent refusé');
  verifier(await restaurerTexte(JSON.stringify({ ...fichier, progression: { v: 1, ratees: 'x', series: [], parties: {} } })) === textes['sauvegarde.abime'], 'progression mal formée refusée');
  verifier((await progJson()) === etatInitial, 'après 4 refus, la progression est inchangée');
  await audit(p, 'sauvegarde, message de refus');
  // Restaurer un fichier valide, puis revenir à avant
  const autre = { ...fichier, progression: { v: 1, ratees: ['T09'], series: [{ date: '2026-12-01T10:00:00Z', mode: 'partie', bonnes: 1, total: 2 }], parties: { '4': { bonnes: 1, total: 2 } } } };
  verifier(await restaurerTexte(JSON.stringify(autre)) === textes['sauvegarde.restauree'], 'restauration réussie');
  verifier(JSON.stringify(JSON.parse(await progJson())) === JSON.stringify(autre.progression), 'progression remplacée en entier');
  await audit(p, 'sauvegarde après restauration', { defilementPermis: false });
  await p.tap('#bouton-annuler-restauration');
  verifier((await progJson()) === etatInitial, 'Revenir à avant rend la progression d\'avant');
  // Vérifier la base
  await p.tap('#bouton-verifier');
  verifier((await p.textContent('#resultat-verification')).includes(textes['verif.ok']), 'Vérifier la base : aucune anomalie');
  const avantVerif = await progJson();
  await p.evaluate(() => { const x = JSON.parse(localStorage.getItem('natq.progression')); x.ratees.push('X99'); x.parties['3'] = { bonnes: 4, total: 2 }; localStorage.setItem('natq.progression', JSON.stringify(x)); });
  const modifiee = await progJson();
  await p.tap('#bouton-verifier');
  const texteVerif = await p.textContent('#resultat-verification');
  verifier(texteVerif.includes('X99') && texteVerif.includes(textes['verif.partie'].replace('{n}', 3)), 'Vérifier la base liste les 2 anomalies');
  verifier((await progJson()) === modifiee, 'Vérifier la base ne modifie rien');
  await audit(p, 'vérification avec anomalies', { defilementPermis: true });
  await p.evaluate(v => localStorage.setItem('natq.progression', v), avantVerif);
  verifier(errs.length === 0, `sauvegarde : erreurs ${errs.join(' | ')}`);
  await ctx.close();
}
{
  // Rappel au-delà de 30 jours
  const ctx = await contexteTest({ viewport: { width: 390, height: 664 } });
  await ctx.clock.install({ time: new Date('2026-12-13T10:00:00') });
  const { page: p } = await ouvrir(ctx, 4);
  await p.evaluate(() => {
    localStorage.setItem('natq.progression', JSON.stringify({ v: 1, ratees: ['T01'], series: [], parties: {} }));
    localStorage.setItem('natq.derniereSauvegarde', new Date(Date.now() - 29 * 86400000).toISOString());
  });
  await p.reload(); await p.waitForSelector('#ecran-accueil');
  verifier(!(await p.isVisible('#alerte-sauvegarde')), 'pas de rappel à 29 jours');
  await p.evaluate(() => localStorage.setItem('natq.derniereSauvegarde', new Date(Date.now() - 31 * 86400000).toISOString()));
  await p.reload(); await p.waitForSelector('#ecran-accueil');
  verifier(await p.isVisible('#alerte-sauvegarde'), 'rappel à 31 jours');
  await ctx.close();
}

/* ---------- 5d. Vraies questions ---------- */
if (vraies.questions.length) {
  const qcmVraies = vraies.questions.filter(q => q.type === 'qcm');
  const ctx = await navigateur.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const { page: p, erreurs: errs } = await ouvrir(ctx, 8);
  verifier(!(await p.isVisible('#bandeau-test')), 'vraies questions : pas de bandeau TEST');
  verifier((await p.textContent('#carte-examen .detail')).trim() === textes['accueil.examen.detail'], 'vraies questions : examen de 40 questions annoncé');
  verifier((await p.textContent('.pied')).includes(vraies.liste), 'date de la liste officielle affichée');
  await audit(p, 'accueil, vraies questions');
  await p.screenshot({ path: join(CAPTURES, '11-accueil-vraies.png') });
  // Examen tiré comme le vrai : 40 questions, 12 mises en situation, sans doublon (plusieurs graines)
  for (const graine of [1, 2, 3, 4, 5]) {
    await p.goto(ADRESSE + '?graine=' + graine); await p.waitForSelector('#ecran-accueil');
    await p.tap('#carte-examen'); await p.waitForSelector('#ecran-examen');
    const tirage = await p.evaluate(() => etat.examen.items.map(it => ({ id: it.q.id, situation: !!it.q.situation })));
    verifier(tirage.length === 40, `graine ${graine} : examen de 40 questions`);
    verifier(tirage.filter(x => x.situation).length === 12, `graine ${graine} : 12 mises en situation`);
    verifier(new Set(tirage.map(x => x.id)).size === 40, `graine ${graine} : aucune question en double`);
    if (graine === 1) { verifier((await p.textContent('#compteur')).trim() === textes['examen.entete'].replace('{n}', 1).replace('{total}', 40), 'compteur « 1 / 40 »'); await audit(p, 'examen, vraies questions', { defilementPermis: false }); }
    await p.tap('#bouton-quitter'); await p.tap('#bouton-confirmer-quitter');
  }
  verifier(await p.evaluate(() => seuil(tailleExamen())) === 32, 'vraies questions : seuil de 32 sur 40');
  // Entraînement par partie
  await p.tap('#carte-entrainement');
  for (const n of [1, 2, 3, 4, 5]) verifier(!(await p.isDisabled('#partie-' + n)), `partie ${n} disponible`);
  await p.tap('#partie-3');
  const vues = [];
  for (let i = 0; i < 10; i++) {
    await p.waitForSelector('#question');
    vues.push(await p.getAttribute('#question', 'data-id'));
    await p.tap('.choix[data-pos="0"]'); await p.tap('#bouton-valider');
    if (i === 0) { await audit(p, 'correction, vraie question', { defilementPermis: true }); verifier((await p.textContent('#explication')).includes('Livret du citoyen, p.'), 'source : page du livret affichée'); }
    await p.tap('#bouton-suivante');
  }
  const parIdV = Object.fromEntries(vraies.questions.map(q => [q.id, q]));
  verifier(vues.every(id => parIdV[id].partie === 3) && new Set(vues).size === 10, 'série de la partie 3 : 10 questions différentes de la partie 3');
  await p.tap('#bouton-accueil');
  // Entretien : 15 questions
  await p.tap('#carte-entretien');
  const nbEntretien = vraies.questions.filter(q => q.type === 'entretien').length;
  verifier((await p.textContent('#compteur')).trim() === `1 / ${nbEntretien}`, `entretien : ${nbEntretien} questions`);
  await audit(p, 'entretien, vraie question');
  verifier(errs.length === 0, `vraies questions : erreurs ${errs.join(' | ')}`);
  await ctx.close();
  // Question hors livret : la correction cite la liste officielle
  const horsLivret = vraies.questions.find(q => q.type === 'qcm' && q.source.type === 'liste');
  if (horsLivret) {
    const c = await contexteQuestions({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }, [horsLivret]);
    const { page: pl } = await ouvrir(c, 1);
    await pl.tap('#carte-entrainement'); await pl.tap('#bouton-melanger');
    await pl.waitForSelector('#question'); await pl.tap('.choix[data-pos="0"]'); await pl.tap('#bouton-valider');
    const attendu = textes['correction.source'].replace('{source}', textes['source.liste'].replace('{numero}', horsLivret.source.numero));
    verifier((await pl.textContent('#explication')).includes(attendu), `question hors livret ${horsLivret.id} : source « liste officielle » affichée`);
    await audit(pl, `correction hors livret ${horsLivret.id}`, { defilementPermis: true });
    await pl.screenshot({ path: join(CAPTURES, `13-hors-livret-${horsLivret.id}.png`) });
    await c.close();
  }
  // D4 : libellés les plus longs, à 390 × 664 et à 360 × 640
  const plusLongue = qcmVraies.reduce((a, q) => q.question.length > a.question.length ? q : a);
  const choixLong = qcmVraies.reduce((a, q) => Math.max(...q.choix.map(c => c.length)) > Math.max(...a.choix.map(c => c.length)) ? q : a);
  for (const [l, h] of [[390, 664], [360, 640]]) {
    for (const q of [plusLongue, choixLong]) {
      const c = await contexteQuestions({ viewport: { width: l, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, [q]);
      const { page: pl } = await ouvrir(c, 1);
      await pl.tap('#carte-entrainement'); await pl.tap('#bouton-melanger');
      await pl.waitForSelector('#question');
      await audit(pl, `libellé long ${q.id} ${l}×${h}`, { defilementPermis: l < 390 });
      if (l === 390) await pl.screenshot({ path: join(CAPTURES, `12-libelle-long-${q.id}.png`) });
      await pl.tap('.choix[data-pos="0"]'); await pl.tap('#bouton-valider');
      await audit(pl, `correction libellé long ${q.id} ${l}×${h}`, { defilementPermis: true });
      await c.close();
    }
  }
}

/* ---------- 6. Codes de test ---------- */
const codesApp = [...code.matchAll(/'(T-[A-Z0-9]+-[A-Z0-9]+-\d{3})'/g)].map(m => m[1]).filter((c, i, l) => l.indexOf(c) === i);
verifier(codesApp.length >= 5, 'au moins 5 codes de test');
for (const c of codesApp) verifier(/^T-[A-Z0-9]+-[A-Z0-9]+-\d{3}$/.test(c), `format du code ${c}`);
for (const c of codesApp) {
  const rendus = [];
  for (let essai = 0; essai < 2; essai++) {
    const ctx = await navigateur.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(ADRESSE);
    await p.waitForSelector('#ecran-accueil');
    await p.evaluate(() => localStorage.setItem('natq.progression', JSON.stringify({ v: 1, ratees: ['VRAIE'], series: [], parties: {} })));
    await p.goto(ADRESSE + '?code=' + c);
    await p.waitForSelector('#app[data-code]');
    await p.waitForTimeout(100);
    rendus.push(await p.innerText('#app'));
    verifier(errs.length === 0, `${c} : erreurs ${errs.join(' | ')}`);
    verifier((await p.evaluate(() => localStorage.getItem('natq.progression'))).includes('VRAIE'), `${c} : la vraie progression n'est pas touchée`);
    await audit(p, `code ${c}`, { defilementPermis: c.includes('LONG') });
    if (essai === 0) await p.screenshot({ path: join(CAPTURES, `code-${c}.png`) });
    await ctx.close();
  }
  verifier(rendus[0] === rendus[1], `${c} : deux lancements, même résultat`);
}
{
  const ctx = await navigateur.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  await p.goto(ADRESSE); await p.waitForSelector('#ecran-accueil');
  verifier(!(await p.isVisible('#panneau-codes')), 'codes cachés par défaut');
  await p.tap('#version'); await p.tap('#version');
  verifier(await p.isVisible('#panneau-codes'), 'double tap sur la version : codes visibles');
  await audit(p, 'panneau des codes', { defilementPermis: true });
  await p.fill('#saisie-code', 'code inexistant'); await p.tap('#bouton-ouvrir-code');
  verifier((await p.textContent('#message-code')).trim() === textes['codes.inconnu'], 'code inconnu signalé');
  await p.fill('#saisie-code', ' t accueils vidé 001 '); await p.tap('#bouton-ouvrir-code');
  verifier((await p.getAttribute('#app', 'data-code')) === 'T-ACCUEIL-VIDE-001', 'code tolérant (espaces, accents, pluriel, minuscules)');
  await ctx.close();
}

/* ---------- 7. Autres tailles d'écran ---------- */
for (const [l, h] of [[360, 640], [411, 731], [390, 500]]) {
  const ctx = await navigateur.newContext({ viewport: { width: l, height: h }, hasTouch: true, isMobile: true });
  const { page: p } = await ouvrir(ctx, 7);
  const court = h < 664 || l < 390; // la règle « sans défilement » vaut pour 390 × 664 et plus
  await audit(p, `accueil ${l}×${h}`, { defilementPermis: court });
  await p.tap('#carte-entrainement'); await audit(p, `parties ${l}×${h}`, { defilementPermis: court }); await p.tap('#bouton-melanger');
  await p.waitForSelector('#question');
  await p.tap('.choix[data-pos="0"]'); await p.tap('#bouton-valider');
  await audit(p, `correction ${l}×${h}`, { defilementPermis: true });
  if (court) await p.screenshot({ path: join(CAPTURES, `5-ecran-court-${l}x${h}.png`) });
  await ctx.close();
}

await navigateur.close();
serveur.close();
for (const a of avertissements) console.log('AVERTISSEMENT  ' + a);
console.log(`\n${reussis} vérifications réussies, ${echecs} échec(s).`);
process.exit(echecs ? 1 : 0);
