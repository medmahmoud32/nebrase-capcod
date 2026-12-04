/**
 * Site « Le fil de la nuit » : index.html à la racine du dépôt (servi tel quel par GitHub Pages).
 *   npm run site
 * Toutes les vidéos de la série, la courbe du moral, les statistiques et le fonctionnement de
 * l'automatisation. Régénéré après chaque rendu (crochet post-commit). Lien à mettre dans la bio TikTok.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { C, chemin, heure, jour, points } from "../modeles/reel.mjs";
import { legende, lireJournal, statistiques } from "./rendre-reels.mjs";

const racine = join(import.meta.dirname, "..");
const journal = lireJournal();
const stats = statistiques(journal);
const reseaux = JSON.parse(readFileSync(join(racine, "journal/reseaux.json"), "utf8"));
const caps = journal.filter((e) => e.verdict === "cap").length;

const ech = (s) =>
  String(s)
    .replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
    .replace(/« /g, "« ")
    .replace(/ ([»?!:;])/g, " $1");

/* Courbe du moral, statique, avec une pastille par moment (lien vers sa vidéo) */
const pts = points(journal);
const graduations = [18, 20, 22, 24, 26, 28]
  .map((h) => {
    const x = ((Date.parse("2026-12-03T00:00:00+01:00") + h * 3600e3 - Date.parse("2026-12-03T17:30:00+01:00")) / (11.5 * 3600e3)) * 960;
    return `<line x1="${x}" y1="0" x2="${x}" y2="300" class="g"/><text x="${x}" y="340" class="h">${String(h % 24).padStart(2, "0")} h</text>`;
  })
  .join("");
const marques = pts
  .slice(1)
  .map(
    (p) =>
      `<a href="#${p.e.id}"><circle cx="${p.x}" cy="${p.y}" r="12" class="${p.e.verdict}"><title>${heure(p.e.date)} · ${p.e.verdict === "cap" ? "CAP" : "PAS CAP"} de ${ech(p.e.defi)}</title></circle></a>`,
  )
  .join("");
const courbe = `<svg viewBox="-30 -30 1020 390" role="img" aria-label="Courbe du moral de l'équipe de 17 h 30 à 5 h : ${caps} moments réussis, ${journal.length - caps} ratés">
  ${graduations}<line x1="0" y1="150" x2="960" y2="150" class="z"/>
  <path d="${chemin(pts)}" class="t"/>${marques}</svg>`;

const video = (id, titre) =>
  existsSync(join(racine, "sorties/reels", `${id}.mp4`))
    ? `<video src="sorties/reels/${id}.mp4" poster="sorties/couvertures/${id}.jpg" controls playsinline preload="none" aria-label="${ech(titre)}"></video>`
    : `<div class="absente">Vidéo en cours de rendu</div>`;

const cartes = journal
  .map((e) => {
    const cap = e.verdict === "cap";
    return `<article class="carte" id="${e.id}">
      ${video(e.id, `Cap ou pas cap de ${e.defi}`)}
      <div class="corps">
        <p class="meta"><time datetime="${e.date}">${jour(e.date)} · ${heure(e.date)}</time>
          <span class="verdict ${e.verdict}">${cap ? "CAP" : "PAS CAP"}</span></p>
        <h3>de ${ech(e.defi)}</h3>
        <p>${ech(e.detail)}</p>
        ${e.source?.sha ? `<p class="source">commit <code>${e.source.sha}</code> · ${e.source.depot}</p>` : `<p class="source">noté pendant la nuit</p>`}
        <details><summary>Légende TikTok</summary><pre>${ech(legende(e))}</pre></details>
      </div>
    </article>`;
  })
  .join("\n");

const lienTiktok = reseaux.tiktok
  ? `<a class="bouton" href="${reseaux.tiktok}" rel="noopener">Suivre la série sur TikTok</a>`
  : "";

const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cap ou pas cap ? Le making-of de la Nuit de l'Info, équipe Nebrase</title>
<meta name="description" content="${stats.heures} heures, ${stats.commits} commits, ${stats.echecs} échecs : la Nuit de l'Info 2026 de l'équipe Nebrase racontée en défis, vidéos montées automatiquement depuis Git.">
<meta property="og:title" content="Cap ou pas cap ? La Nuit de l'Info de Nebrase">
<meta property="og:image" content="sorties/couvertures/recap.jpg">
<meta name="theme-color" content="${C.encreProfonde}">
<style>
@font-face { font-family: "Darker Grotesque"; font-weight: 800; font-display: swap; src: url("assets/polices/darker-grotesque-latin-800-normal.woff2") format("woff2"); }
@font-face { font-family: "Darker Grotesque"; font-weight: 900; font-display: swap; src: url("assets/polices/darker-grotesque-latin-900-normal.woff2") format("woff2"); }
@font-face { font-family: "Roboto"; font-weight: 400; font-display: swap; src: url("assets/polices/roboto-latin-400-normal.woff2") format("woff2"); }
@font-face { font-family: "Roboto"; font-weight: 700; font-display: swap; src: url("assets/polices/roboto-latin-700-normal.woff2") format("woff2"); }
:root { --cyan: ${C.cyan}; --cyan-fonce: #007A90; --encre: ${C.encre}; --nuit: ${C.encreProfonde}; --rose: ${C.rose}; --violet: ${C.violet}; --gris: ${C.gris}; --gris-texte: #51626B; }
* { box-sizing: border-box; }
body { margin: 0; font: 400 1.0625rem/1.6 Roboto, system-ui, sans-serif; color: var(--encre); background: #F7FAFB; }
h1, h2, h3 { font-family: "Darker Grotesque", sans-serif; font-weight: 900; line-height: .9; margin: 0; }
a { color: var(--cyan-fonce); }
:focus-visible { outline: 3px solid var(--cyan); outline-offset: 3px; }
.enveloppe { max-width: 1120px; margin: 0 auto; padding: 0 24px; }
header { background: var(--nuit); color: white; padding: 56px 0 64px; overflow: hidden; position: relative; }
header::before { content: ""; position: absolute; width: 140%; height: 220px; left: -20%; top: 60px; background: var(--cyan); opacity: .12; transform: rotate(-12deg); }
header .enveloppe { position: relative; }
.surtitre { font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: #8FE0EE; font-size: .85rem; margin: 0 0 18px; }
h1 { font-size: clamp(4rem, 13vw, 9rem); }
h1 span { color: var(--cyan); display: block; }
.accroche { font-size: 1.3rem; max-width: 640px; margin: 22px 0 0; color: var(--gris); }
.chiffres { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin: 40px 0 0; padding: 0; list-style: none; }
.chiffres li { border: 2px solid rgba(255,255,255,.18); border-radius: 14px; padding: 14px 18px; }
.chiffres b { display: block; font: 900 3rem/1 "Darker Grotesque"; color: white; }
.chiffres li:nth-child(4) b { color: #F5C6DC; }
.chiffres span { color: #C2CFD6; font-size: .95rem; }
.bouton { display: inline-block; margin-top: 32px; background: var(--cyan); color: var(--nuit); font-weight: 700; text-decoration: none; padding: 14px 26px; border-radius: 999px; }
section { padding: 64px 0 8px; }
h2 { font-size: clamp(2.6rem, 6vw, 4rem); margin-bottom: 12px; }
h2 em { font-style: normal; color: var(--cyan-fonce); }
.intro { max-width: 720px; color: var(--gris-texte); margin: 0 0 28px; }
.recap { display: grid; grid-template-columns: minmax(0, 340px) minmax(0, 1fr); gap: 32px; align-items: center; }
.recap video { width: 100%; border-radius: 18px; background: var(--nuit); aspect-ratio: 9 / 16; }
.courbe { background: var(--nuit); border-radius: 18px; padding: 22px 18px 10px; }
.courbe p { color: #C2CFD6; margin: 0 0 6px 8px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; font-size: .8rem; }
.courbe svg { width: 100%; height: auto; display: block; }
.courbe .g { stroke: rgba(255,255,255,.08); stroke-width: 2; } .courbe .z { stroke: rgba(255,255,255,.3); stroke-width: 2; stroke-dasharray: 8 10; }
.courbe .h { fill: #9AAAB3; font: 700 26px Roboto; text-anchor: middle; }
.courbe .t { fill: none; stroke: white; stroke-width: 6; stroke-linecap: round; }
.courbe circle { stroke: var(--nuit); stroke-width: 5; cursor: pointer; } .courbe .cap { fill: var(--cyan); } .courbe .pascap { fill: var(--rose); }
.legende-courbe { display: flex; gap: 18px; color: #C2CFD6; font-size: .9rem; margin: 6px 8px 8px; }
.legende-courbe i { display: inline-block; width: 12px; height: 12px; border-radius: 50%; margin-right: 6px; vertical-align: -1px; }
.grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 22px; }
.carte { background: white; border: 1px solid #DCE5E9; border-radius: 18px; overflow: hidden; display: flex; flex-direction: column; scroll-margin-top: 20px; }
.carte video, .absente { width: 100%; aspect-ratio: 9 / 16; background: var(--nuit); display: block; }
.absente { display: grid; place-items: center; color: #C2CFD6; }
.corps { padding: 16px 18px 18px; }
.meta { display: flex; justify-content: space-between; align-items: center; margin: 0 0 8px; font-weight: 700; color: var(--gris-texte); font-size: .9rem; }
.verdict { font: 900 1.15rem/1 "Darker Grotesque"; padding: 4px 12px 7px; border-radius: 8px; letter-spacing: .02em; }
.verdict.cap { background: var(--cyan); color: var(--nuit); } .verdict.pascap { background: var(--rose); color: white; }
.carte h3 { font-weight: 800; font-size: 1.75rem; line-height: 1; margin-bottom: 8px; }
.carte p { margin: 0 0 8px; font-size: .97rem; }
.source { color: var(--gris-texte); font-size: .85rem !important; }
details { margin-top: 6px; } summary { cursor: pointer; font-weight: 700; color: var(--cyan-fonce); font-size: .92rem; }
pre { white-space: pre-wrap; font: .85rem/1.5 Roboto, sans-serif; background: var(--gris); padding: 10px 12px; border-radius: 10px; margin: 8px 0 0; }
.etapes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; padding: 0; margin: 0; list-style: none; counter-reset: e; }
.etapes li { background: white; border: 1px solid #DCE5E9; border-top: 6px solid var(--cyan); border-radius: 14px; padding: 18px; counter-increment: e; }
.etapes li:nth-child(2) { border-top-color: var(--violet); } .etapes li:nth-child(3) { border-top-color: var(--rose); } .etapes li:nth-child(4) { border-top-color: var(--encre); }
.etapes li::before { content: counter(e); font: 900 2.6rem/1 "Darker Grotesque"; color: var(--encre); display: block; }
.etapes h3 { font-weight: 800; font-size: 1.5rem; margin: 6px 0 6px; }
.etapes p { margin: 0; font-size: .95rem; color: var(--gris-texte); }
code { font-size: .88em; background: var(--gris); padding: 1px 6px; border-radius: 6px; }
footer { margin-top: 72px; background: var(--nuit); color: #C2CFD6; padding: 32px 0; font-size: .95rem; }
footer a { color: #8FE0EE; }
@media (max-width: 760px) {
  .chiffres { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .recap, .etapes { grid-template-columns: 1fr; }
  .recap video { max-width: 340px; margin: 0 auto; }
}
</style>
</head>
<body>
<header>
  <div class="enveloppe">
    <p class="surtitre">Nuit de l'Info 2026 · équipe Nebrase · défi CAPCOD</p>
    <h1>Cap ou <span>pas cap ?</span></h1>
    <p class="accroche">Notre nuit racontée en défis. Chaque commit, chaque échec, chaque retour du testeur devient une vidéo, montée automatiquement à partir de notre historique Git.</p>
    <ul class="chiffres">
      <li><b>${stats.heures} h</b><span>de nuit blanche</span></li>
      <li><b>${stats.commits}</b><span>commits</span></li>
      <li><b>${stats.commandes}</b><span>commandes lancées</span></li>
      <li><b>${stats.echecs}</b><span>commandes ratées</span></li>
    </ul>
    ${lienTiktok}
  </div>
</header>
<main>
  <section class="enveloppe" aria-labelledby="t-nuit">
    <h2 id="t-nuit">La nuit en <em>30 secondes</em></h2>
    <p class="intro">La courbe, c'est le moral de l'équipe : en haut ça passe, en bas ça casse. ${caps} fois cap, ${journal.length - caps} fois pas cap. Touchez une pastille pour voir le moment.</p>
    <div class="recap">
      ${video("recap", "Récapitulatif de la nuit en 30 secondes")}
      <div class="courbe"><p>Le moral de l'équipe, de 17 h 30 à 5 h</p>${courbe}
        <p class="legende-courbe"><span><i style="background:var(--cyan)"></i>Cap</span><span><i style="background:var(--rose)"></i>Pas cap</span></p></div>
    </div>
  </section>
  <section class="enveloppe" aria-labelledby="t-moments">
    <h2 id="t-moments">Les <em>${journal.length}</em> moments</h2>
    <p class="intro">Dans l'ordre de la nuit. Chaque vidéo dure 8 secondes, la légende TikTok est prête à copier.</p>
    <div class="grille">${cartes}</div>
  </section>
  <section class="enveloppe" aria-labelledby="t-auto">
    <h2 id="t-auto">Comment c'est <em>automatisé</em></h2>
    <p class="intro">Le but : que le making-of se fasse tout seul, pour garder notre temps pour coder et répondre aux commentaires.</p>
    <ol class="etapes">
      <li><h3>On commit</h3><p>Un crochet Git <code>post-commit</code> ajoute le commit au journal : heure, message, lignes ajoutées et supprimées.</p></li>
      <li><h3>L'IA écrit le défi</h3><p>La compétence <code>cap-ou-pas-cap</code> transforme le message du commit en défi drôle, sans inventer aucun fait.</p></li>
      <li><h3>La vidéo se monte</h3><p>Un navigateur sans écran filme la page image par image, ffmpeg encode le MP4 1080 × 1920. Couverture et légende en prime.</p></li>
      <li><h3>Un humain publie</h3><p>On poste, on répond aux commentaires, on joue le jeu. L'automatisation fait le reste, ce site compris.</p></li>
    </ol>
  </section>
</main>
<footer>
  <div class="enveloppe">
    Couleurs et polices de CAPCOD. Le code de l'automatisation (crochets, compétence IA, rendu vidéo) :
    <a href="https://github.com/medmahmoud32/nebrase-capcod">github.com/medmahmoud32/nebrase-capcod</a>.
    Le projet raconté : <a href="https://medmahmoud32.github.io/nebrase-axopen/">Khaïma 2046</a>.
  </div>
</footer>
</body>
</html>
`;

writeFileSync(join(racine, "index.html"), html);
console.log(`index.html : ${journal.length} moments, ${caps} cap.`);
