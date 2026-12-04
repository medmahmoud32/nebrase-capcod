/**
 * Modèle des reels « Cap ou pas cap ? » (1080 × 1920, format TikTok).
 * Une page HTML par vidéo : toutes les animations sont en CSS, avec un délai fixe. Le rendu
 * (outils/rendre-reels.mjs) met les animations en pause et avance l'horloge image par image :
 * la vidéo est identique à chaque rendu, quelle que soit la vitesse de la machine.
 *
 * Charte du commanditaire (capcod.eu) : cyan #00B3D0, encre #13384A / #0E2A38, rose #C81968,
 * violet #6E4FA0, gris #EDF2F4. Polices : Darker Grotesque (titres) et Roboto (texte).
 */

export const C = {
  cyan: "#00B3D0",
  cyanClair: "#8FE0EE",
  encre: "#13384A",
  encreProfonde: "#0E2A38",
  rose: "#C81968",
  roseClair: "#F5C6DC",
  violet: "#6E4FA0",
  gris: "#EDF2F4",
  grisMoyen: "#9AAAB3",
};

/** Fenêtre de temps de la courbe (heure de Paris) */
const DEBUT = Date.parse("2026-12-03T17:30:00+01:00");
const FIN = Date.parse("2026-12-04T05:00:00+01:00");

/** Échappe le HTML et pose les espaces insécables françaises (« … », ?, !, :) : jamais de « » » seul en début de ligne */
const echapper = (s) =>
  String(s)
    .replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
    .replace(/« /g, "« ")
    .replace(/ ([»?!:;])/g, " $1");

export const heure = (iso) =>
  new Date(iso).toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" });

export const jour = (iso) =>
  new Date(iso)
    .toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "short" })
    .replace(".", "")
    .toUpperCase();

/* ---------- Courbe du moral : les hauts et les bas de la nuit ---------- */

const L = 960; // largeur utile de la courbe
const H = 300;

/** Position (x, y) de chaque moment sur la courbe */
export function points(evenements) {
  const x = (iso) => ((Date.parse(iso) - DEBUT) / (FIN - DEBUT)) * L;
  const y = (h) => H / 2 - (h / 2) * (H / 2 - 24);
  return [{ x: 0, y: y(0) }, ...evenements.map((e) => ({ x: x(e.date), y: y(e.humeur), e }))];
}

/** Courbe lissée (Catmull-Rom vers Bézier) qui passe par tous les points */
export function chemin(pts) {
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/** Graduations horaires sous la courbe */
function graduations() {
  let s = "";
  for (let h = 18; h <= 29; h += 2) {
    const t = Date.parse("2026-12-03T00:00:00+01:00") + h * 3600e3;
    const x = ((t - DEBUT) / (FIN - DEBUT)) * L;
    s += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" class="grille"/>`;
    s += `<text x="${x}" y="${H + 40}" class="heure">${String(h % 24).padStart(2, "0")} h</text>`;
  }
  return s;
}

/**
 * SVG de la courbe. `jusqua` : fraction de largeur révélée (0..1), animée de `debut` à `debut + duree`
 * secondes. `actuel` : index du moment mis en avant (pastille qui pulse).
 */
function courbe(evenements, { jusqua, debut, duree, actuel = -1, etiquettes = false }) {
  const pts = points(evenements);
  const d = chemin(pts);
  const largeur = jusqua * L;
  let marques = "";
  pts.slice(1).forEach((p, i) => {
    const visible = p.x <= largeur + 1;
    if (!visible) return;
    const apparition = debut + (p.x / Math.max(largeur, 1)) * duree;
    const couleur = p.e.verdict === "cap" ? C.cyan : C.rose;
    const enAvant = i === actuel;
    marques += `<g class="marque" style="animation-delay:${apparition.toFixed(2)}s">
      <circle cx="${p.x}" cy="${p.y}" r="${enAvant ? 18 : 11}" fill="${couleur}" stroke="${C.encreProfonde}" stroke-width="5"/>
      ${enAvant ? `<circle cx="${p.x}" cy="${p.y}" r="18" fill="none" stroke="${couleur}" stroke-width="4" class="pulse" style="animation-delay:${(apparition + 0.2).toFixed(2)}s"/>` : ""}
    </g>`;
    if (etiquettes) {
      const haut = p.y < H / 2;
      marques += `<g class="etiquette" style="animation-delay:${apparition.toFixed(2)}s">
        <text x="${p.x}" y="${haut ? p.y - 30 : p.y + 52}" class="mini ${p.e.verdict}">${p.e.verdict === "cap" ? "CAP" : "PAS CAP"}</text>
      </g>`;
    }
  });
  return `
  <svg class="courbe" viewBox="-40 -70 ${L + 80} ${H + 130}" width="1000">
    ${graduations()}
    <line x1="0" y1="${H / 2}" x2="${L}" y2="${H / 2}" class="zero"/>
    <defs><clipPath id="revele"><rect class="revele" x="-40" y="-70" height="${H + 130}" width="${largeur + 40}"
      style="animation-delay:${debut}s; animation-duration:${duree}s"/></clipPath></defs>
    <path d="${d}" class="trait" clip-path="url(#revele)"/>
    ${marques}
  </svg>`;
}

/* ---------- Styles communs ---------- */

function styles(polices) {
  return `
  @font-face { font-family: "Darker Grotesque"; font-weight: 800; src: url("${polices}/darker-grotesque/files/darker-grotesque-latin-800-normal.woff2") format("woff2"); }
  @font-face { font-family: "Darker Grotesque"; font-weight: 900; src: url("${polices}/darker-grotesque/files/darker-grotesque-latin-900-normal.woff2") format("woff2"); }
  @font-face { font-family: "Roboto"; font-weight: 400; src: url("${polices}/roboto/files/roboto-latin-400-normal.woff2") format("woff2"); }
  @font-face { font-family: "Roboto"; font-weight: 700; src: url("${polices}/roboto/files/roboto-latin-700-normal.woff2") format("woff2"); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1080px; height: 1920px; overflow: hidden; }
  body { background: ${C.encreProfonde}; color: white; font-family: Roboto, sans-serif; position: relative; }
  .titre { font-family: "Darker Grotesque", sans-serif; font-weight: 900; line-height: .82; letter-spacing: -.01em; }
  /* Fond : grandes bandes diagonales cyan et violet, très discrètes */
  .fond { position: absolute; inset: 0; overflow: hidden; }
  .fond::before, .fond::after { content: ""; position: absolute; width: 1600px; height: 380px; transform: rotate(-24deg); opacity: .14; }
  .fond::before { background: ${C.cyan}; top: 120px; left: -300px; }
  .fond::after { background: ${C.violet}; bottom: 260px; left: -200px; opacity: .2; }
  .haut { position: absolute; top: 120px; left: 72px; right: 72px; display: flex; justify-content: space-between; align-items: center;
    font-weight: 700; font-size: 30px; letter-spacing: .16em; text-transform: uppercase; color: ${C.cyanClair}; }
  .puce { background: ${C.cyan}; color: ${C.encreProfonde}; padding: 14px 26px; border-radius: 999px; letter-spacing: .06em; font-size: 34px; }
  .anim { animation-fill-mode: both; animation-timing-function: cubic-bezier(.2,.9,.25,1.15); }
  @keyframes claque { from { transform: scale(1.8) rotate(-6deg); opacity: 0; } to { transform: scale(1) rotate(0); opacity: 1; } }
  @keyframes monte { from { transform: translateY(70px); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes apparait { from { opacity: 0; } to { opacity: 1; } }
  @keyframes tampon { 0% { transform: scale(3) rotate(-30deg); opacity: 0; } 70% { transform: scale(.92) rotate(-9deg); opacity: 1; } 100% { transform: scale(1) rotate(-8deg); opacity: 1; } }
  @keyframes revele { from { width: 0; } }
  @keyframes pop { from { transform: scale(0); } to { transform: scale(1); } }
  @keyframes pulse { 0% { r: 18; opacity: 1; } 100% { r: 60; opacity: 0; } }
  .courbe .grille { stroke: rgba(255,255,255,.08); stroke-width: 2; }
  .courbe .zero { stroke: rgba(255,255,255,.25); stroke-width: 2; stroke-dasharray: 8 10; }
  .courbe .heure { fill: ${C.grisMoyen}; font: 700 28px Roboto; text-anchor: middle; }
  .courbe .axe { fill: ${C.grisMoyen}; font: 700 24px Roboto; text-anchor: end; }
  .courbe .trait { fill: none; stroke: white; stroke-width: 8; stroke-linecap: round; stroke-linejoin: round; }
  .courbe .revele { animation: revele 1s linear both; }
  .courbe .marque { transform-box: fill-box; transform-origin: center; animation: pop .35s cubic-bezier(.2,.9,.25,1.4) both; }
  .courbe .pulse { animation: pulse 1.2s ease-out 3 both; }
  .courbe .etiquette { animation: apparait .3s both; }
  .courbe .mini { font: 900 30px "Darker Grotesque"; text-anchor: middle; letter-spacing: .02em; }
  .courbe .mini.cap { fill: ${C.cyan}; } .courbe .mini.pascap { fill: ${C.roseClair}; }
  .bloc-courbe { position: absolute; left: 40px; right: 40px; bottom: 150px; }
  .legende-courbe { font-weight: 700; font-size: 30px; letter-spacing: .14em; text-transform: uppercase; color: ${C.grisMoyen}; margin: 0 0 6px 40px; }
  `;
}

/* ---------- Reel d'un moment ---------- */

/** Durée d'un reel de moment, en secondes */
export const DUREE_MOMENT = 8;

export function pageMoment(e, index, tous, polices) {
  const cap = e.verdict === "cap";
  const couleur = cap ? C.cyan : C.rose;
  // Le « ? » reste collé au dernier mot (espace insécable avant le découpage en mots animés)
  const mots = `de ${e.defi}`.replace(/ ([»?!:;])/g, " $1").split(" ");
  const motsHtml = mots
    .map((m, i) => `<span class="mot anim" style="animation: monte .45s ${(1.35 + i * 0.09).toFixed(2)}s both">${echapper(m)}</span>`)
    .join(" ");
  const finMots = 1.35 + mots.length * 0.09;
  const pts = points(tous);
  const fraction = pts[index + 1].x / L;

  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
  ${styles(polices)}
  /* Zones fixes : titre 250-590, défi, détail, chiffre (jusqu'à ~1240), courbe en bas (1290-1770) */
  .question { position: absolute; top: 240px; left: 72px; right: 72px; height: 1010px; display: flex; flex-direction: column; }
  .cap-ou { font-size: 210px; color: white; animation: claque .5s .1s both; transform-origin: left center; }
  .pas-cap { font-size: 210px; color: ${C.cyan}; animation: claque .5s .35s both; transform-origin: left center; }
  .defi { margin-top: 40px; font-family: "Darker Grotesque"; font-weight: 800; font-size: ${mots.length > 11 ? 82 : 94}px; line-height: .95; }
  .mot { display: inline-block; }
  .detail { margin-top: 30px; font-size: 36px; line-height: 1.36; color: ${C.gris}; max-width: 930px;
    animation: apparait .6s ${(finMots + 0.3).toFixed(2)}s both; }
  .chiffre { align-self: flex-start; margin-top: auto; font-family: "Darker Grotesque"; font-weight: 900; font-size: 88px; line-height: 1;
    color: ${cap ? C.encreProfonde : "white"}; background: ${couleur}; padding: 0 32px 14px; border-radius: 18px;
    animation: monte .5s ${(finMots + 0.7).toFixed(2)}s both; }
  /* Le tampon du verdict s'abat sur la question « Cap ou pas cap ? » */
  .verdict { position: absolute; right: 56px; top: 330px; font-family: "Darker Grotesque"; font-weight: 900; font-size: 160px; line-height: .8;
    color: ${couleur}; border: 14px solid ${couleur}; border-radius: 28px; padding: 14px 38px 36px; background: rgba(14,42,56,.9);
    animation: tampon .5s 4.9s both; }
  .bloc-courbe { bottom: 160px; }
  .appel { position: absolute; bottom: 70px; left: 0; right: 0; text-align: center; font-weight: 700; font-size: 38px; color: white;
    animation: monte .5s 6.6s both; }
  .appel b { color: ${C.cyan}; }
  </style></head><body>
  <div class="fond"></div>
  <div class="haut anim" style="animation: apparait .4s both"><span>Nebrase · Nuit de l'Info</span><span class="puce">${jour(e.date)} · ${heure(e.date)}</span></div>
  <div class="question">
    <div class="titre cap-ou anim">Cap ou</div>
    <div class="titre pas-cap anim">pas cap ?</div>
    <p class="defi">${motsHtml}</p>
    <p class="detail anim">${echapper(e.detail)}</p>
    ${e.chiffre ? `<div class="chiffre anim">${echapper(e.chiffre)}</div>` : ""}
  </div>
  <div class="verdict anim">${cap ? "CAP !" : "PAS CAP"}</div>
  <div class="bloc-courbe anim" style="animation: apparait .5s 3.4s both">
    <p class="legende-courbe">Le moral de l'équipe cette nuit</p>
    ${courbe(tous, { jusqua: fraction, debut: 3.6, duree: 2.6, actuel: index })}
  </div>
  <p class="appel anim">Et toi, t'aurais été <b>cap</b> ? Dis-le en commentaire</p>
  </body></html>`;
}

/* ---------- Reel récapitulatif : la nuit entière ---------- */

export const DUREE_RECAP = 30;

export function pageRecap(tous, stats, polices) {
  const caps = tous.filter((e) => e.verdict === "cap").length;
  const dessin = { debut: 4, duree: 20 };
  const pts = points(tous);
  // Légende qui change en suivant le crayon : chaque moment s'affiche au passage de la courbe
  const legendes = pts
    .slice(1)
    .map((p, i) => {
      const t = dessin.debut + (p.x / L) * dessin.duree;
      const suivant = pts[i + 2] ? dessin.debut + (pts[i + 2].x / L) * dessin.duree : dessin.debut + dessin.duree + 0.6;
      const cap = p.e.verdict === "cap";
      return `<div class="moment" style="animation: visible ${(suivant - t).toFixed(2)}s ${t.toFixed(2)}s both">
        <span class="h">${heure(p.e.date)}</span>
        <span class="v ${cap ? "cap" : "pascap"}">${cap ? "CAP" : "PAS CAP"}</span>
        <span class="q">de ${echapper(p.e.defi)}</span>
      </div>`;
    })
    .join("");

  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
  ${styles(polices)}
  @keyframes visible { 0% { opacity: 0; transform: translateY(30px); } 6% { opacity: 1; transform: none; } 94% { opacity: 1; } 100% { opacity: 0; } }
  .ouverture { position: absolute; top: 260px; left: 72px; right: 72px; }
  .ouverture .l { font-size: 190px; }
  .ouverture .l:nth-child(2) { color: ${C.cyan}; }
  .ouverture .l:nth-child(3) { color: ${C.roseClair}; }
  .disparait { animation: disparait .4s 3.6s both; }
  @keyframes disparait { to { opacity: 0; transform: translateY(-60px); } }
  .titre-courbe { position: absolute; top: 250px; left: 72px; right: 72px; font-size: 150px; animation: monte .5s 3.9s both; }
  .titre-courbe span { color: ${C.cyan}; }
  .moments { position: absolute; top: 560px; left: 72px; right: 72px; height: 520px; }
  .moment { position: absolute; inset: 0; }
  .moment .h { display: block; font-weight: 700; font-size: 40px; color: ${C.cyanClair}; letter-spacing: .08em; }
  .moment .v { display: inline-block; margin-top: 18px; font-family: "Darker Grotesque"; font-weight: 900; font-size: 110px; line-height: .8;
    padding: 6px 30px 26px; border-radius: 18px; color: ${C.encreProfonde}; }
  .moment .v.cap { background: ${C.cyan}; } .moment .v.pascap { background: ${C.rose}; color: white; }
  .moment .q { display: block; margin-top: 28px; font-family: "Darker Grotesque"; font-weight: 800; font-size: 82px; line-height: .98; }
  .bloc-courbe { bottom: 300px; }
  .fin { position: absolute; inset: 0; background: ${C.encreProfonde}; padding: 0 72px 120px; display: flex; flex-direction: column;
    justify-content: center; animation: apparait .5s 25s both; }
  .fin .n { font-size: 200px; }
  .fin .n b { color: ${C.cyan}; font-weight: 900; }
  .fin .n i { font-style: normal; color: ${C.roseClair}; }
  .fin p { margin-top: 60px; font-size: 44px; line-height: 1.4; color: ${C.gris}; animation: monte .5s 26s both; }
  .fin .appel { margin-top: 120px; font-family: "Darker Grotesque"; font-weight: 900; font-size: 110px; line-height: .9; color: white; animation: claque .5s 27.2s both; }
  .fin .appel span { color: ${C.cyan}; }
  </style></head><body>
  <div class="fond"></div>
  <div class="haut anim" style="animation: apparait .4s both"><span>Nebrase · Nuit de l'Info 2026</span><span class="puce">17:00 → 08:00</span></div>
  <div class="ouverture disparait">
    <div class="titre l anim" style="animation: claque .45s .2s both">${stats.heures} heures.</div>
    <div class="titre l anim" style="animation: claque .45s 1s both">${stats.commits} commits.</div>
    <div class="titre l anim" style="animation: claque .45s 1.8s both">${stats.echecs} échecs.</div>
  </div>
  <div class="titre titre-courbe anim">Cap ou <span>pas&nbsp;cap</span>&nbsp;?</div>
  <div class="moments">${legendes}</div>
  <div class="bloc-courbe anim" style="animation: apparait .5s 3.9s both">
    <p class="legende-courbe">Le moral de l'équipe, heure par heure</p>
    ${courbe(tous, { jusqua: 1, debut: dessin.debut, duree: dessin.duree, etiquettes: false })}
  </div>
  <div class="fin">
    <div class="titre n"><b>${caps}</b> cap<br><i>${tous.length - caps}</i> pas cap</div>
    <p>${stats.commandes} commandes lancées, ${stats.echecs} ratées.<br>Chaque vidéo de cette série a été montée par nos scripts, à partir de notre historique Git.</p>
    <div class="appel">Et toi, t'es <span>cap</span> ?</div>
  </div>
  </body></html>`;
}
