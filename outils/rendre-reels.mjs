/**
 * Rendu des reels TikTok (1080 × 1920, 30 images/s, MP4 H.264) à partir du journal de la nuit.
 *   npm run reels            → les reels manquants + le récapitulatif
 *   npm run reels -- --tout  → tout refaire
 *   npm run reels -- signalisation  → un seul moment (par son id)
 *
 * Pour chaque moment : sorties/reels/<id>.mp4, une couverture sorties/couvertures/<id>.jpg,
 * et la légende prête à coller sorties/legendes/<id>.txt.
 * Navigateur : Chrome installé (playwright-core). Encodage : ffmpeg-static (aucune installation).
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ffmpeg from "ffmpeg-static";
import { chromium } from "playwright-core";
import { DUREE_MOMENT, DUREE_RECAP, heure, pageMoment, pageRecap } from "../modeles/reel.mjs";

const racine = join(import.meta.dirname, "..");
const IPS = 30;
const dossier = (d) => {
  const p = join(racine, "sorties", d);
  mkdirSync(p, { recursive: true });
  return p;
};
const REELS = dossier("reels");
const COUV = dossier("couvertures");
const LEG = dossier("legendes");
const CACHE = join(racine, ".cache");
mkdirSync(CACHE, { recursive: true });
const POLICES = pathToFileURL(join(racine, "node_modules/@fontsource")).href;

export const lireJournal = () =>
  JSON.parse(readFileSync(join(racine, "journal/nuit.json"), "utf8")).sort(
    (a, b) => Date.parse(a.date) - Date.parse(b.date),
  );

/** Statistiques de la nuit : commits du journal + commandes lancées / ratées (journal/commandes.json) */
export function statistiques(tous) {
  const commandes = JSON.parse(readFileSync(join(racine, "journal/commandes.json"), "utf8"));
  const total = commandes.heures.reduce((s, h) => s + h.commandes, 0);
  const echecs = commandes.heures.reduce((s, h) => s + h.echecs, 0);
  const premiere = Date.parse(tous[0].date);
  const derniere = Date.parse(tous.at(-1).date);
  return {
    heures: Math.round((derniere - premiere) / 3600e3),
    commits: commandes.commits,
    commandes: total,
    echecs,
  };
}

const HASHTAGS = "#capoupascap #nuitdelinfo #nuitdelinfo2026 #capcod #dev #hackathon #codinglife #etudiant #p2p";

export function legende(e) {
  const cap = e.verdict === "cap";
  return [
    `Cap ou pas cap de ${e.defi} ${cap ? "✅ CAP" : "❌ PAS CAP"}`,
    "",
    `${heure(e.date)}, en pleine Nuit de l'Info. ${e.detail}`,
    "",
    "Et toi, t'aurais été cap ? Réponds en commentaire 👇",
    "",
    HASHTAGS,
  ].join("\n");
}

/** Filme une page : avance l'horloge des animations image par image et envoie chaque image à ffmpeg */
async function filmer(page, html, duree, sortie, couverture, tCouverture) {
  const fichier = join(CACHE, "reel.html");
  writeFileSync(fichier, html);
  await page.goto(pathToFileURL(fichier).href);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    window.__aller = (ms) => {
      for (const a of document.getAnimations()) {
        a.pause();
        a.currentTime = ms;
      }
    };
  });

  const enc = spawn(ffmpeg, [
    "-y", "-loglevel", "error",
    "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(IPS), "-i", "-",
    "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    sortie,
  ]);
  const fini = new Promise((ok, ko) => enc.on("close", (c) => (c === 0 ? ok() : ko(new Error(`ffmpeg : code ${c}`)))));
  enc.stderr.on("data", (d) => process.stderr.write(d));

  const images = Math.round(duree * IPS);
  for (let i = 0; i < images; i++) {
    await page.evaluate((ms) => window.__aller(ms), (i * 1000) / IPS);
    const img = await page.screenshot({ type: "jpeg", quality: 92 });
    if (!enc.stdin.write(img)) await new Promise((r) => enc.stdin.once("drain", r));
  }
  enc.stdin.end();
  await fini;

  await page.evaluate((ms) => window.__aller(ms), tCouverture * 1000);
  await page.screenshot({ path: couverture, type: "jpeg", quality: 90 });
}

async function principal() {
  const args = process.argv.slice(2);
  const tout = args.includes("--tout");
  const choisis = args.filter((a) => !a.startsWith("--"));
  const journal = lireJournal();

  const navigateur = await chromium.launch({ channel: "chrome" });
  const page = await navigateur.newPage({ viewport: { width: 1080, height: 1920 } });

  let faits = 0;
  for (const [i, e] of journal.entries()) {
    if (choisis.length && !choisis.includes(e.id)) continue;
    const sortie = join(REELS, `${e.id}.mp4`);
    writeFileSync(join(LEG, `${e.id}.txt`), legende(e) + "\n");
    if (existsSync(sortie) && !tout && !choisis.length) continue;
    const t0 = Date.now();
    await filmer(page, pageMoment(e, i, journal, POLICES), DUREE_MOMENT, sortie, join(COUV, `${e.id}.jpg`), 5.6);
    faits++;
    console.log(`${heure(e.date)}  ${e.verdict === "cap" ? "CAP    " : "PAS CAP"}  ${e.id}.mp4  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }

  if (!choisis.length || choisis.includes("recap")) {
    const sortie = join(REELS, "recap.mp4");
    if (tout || faits > 0 || !existsSync(sortie) || choisis.includes("recap")) {
      const stats = statistiques(journal);
      await filmer(page, pageRecap(journal, stats, POLICES), DUREE_RECAP, sortie, join(COUV, "recap.jpg"), 12);
      writeFileSync(
        join(LEG, "recap.txt"),
        [
          `${stats.heures} heures. ${stats.commits} commits. ${stats.echecs} échecs. Notre Nuit de l'Info en 30 secondes, cap ou pas cap 🎢`,
          "",
          "La courbe, c'est le moral de l'équipe : en haut ça passe, en bas ça casse.",
          "Vidéo montée automatiquement par nos scripts à partir de notre historique Git.",
          "",
          "Quel moment t'aurait fait craquer ? 👇",
          "",
          HASHTAGS,
        ].join("\n") + "\n",
      );
      console.log("récapitulatif : recap.mp4");
    }
  }
  await navigateur.close();
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await principal();
