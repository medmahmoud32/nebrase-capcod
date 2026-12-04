/**
 * Noter un moment à la main, en une ligne (un échec, un fou rire, un retour du testeur…) :
 *   npm run noter -- pascap "déployer sur GitHub Pages du premier coup ?" "La page est vide."
 *   npm run noter -- cap "faire tenir l'œuvre sur un écran ?" "Troisième essai, ça passe." "3 essais"
 * Arguments : verdict (cap | pascap), défi (sans « Cap ou pas cap »), détail, chiffre (facultatif).
 * L'heure est celle de maintenant. Le moral vaut +2 (cap) ou −2 (pas cap), à ajuster dans le journal.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [verdict, defi, detail, chiffre] = process.argv.slice(2);
if (!["cap", "pascap"].includes(verdict) || !defi || !detail) {
  console.error('Usage : npm run noter -- cap|pascap "défi ?" "détail" ["chiffre"]');
  process.exit(1);
}

const JOURNAL = join(import.meta.dirname, "../journal/nuit.json");
const journal = JSON.parse(readFileSync(JOURNAL, "utf8"));
const maintenant = new Date();
// Date ISO à l'heure de Paris (le journal est lisible tel quel)
const paris = new Date(maintenant.toLocaleString("en-US", { timeZone: "Europe/Paris" }));
const decalage = Math.round((paris - new Date(maintenant.toLocaleString("en-US", { timeZone: "UTC" }))) / 3600e3);
const iso = new Date(maintenant.getTime() + decalage * 3600e3).toISOString().slice(0, 19) + `+0${decalage}:00`;
const id = defi
  .normalize("NFD")
  .replace(/[̀-ͯ]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "")
  .slice(0, 40);

journal.push({
  id: journal.some((e) => e.id === id) ? `${id}-${Date.now() % 1e5}` : id,
  date: iso,
  verdict,
  humeur: verdict === "cap" ? 2 : -2,
  defi,
  detail,
  ...(chiffre ? { chiffre } : {}),
});
journal.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
writeFileSync(JOURNAL, JSON.stringify(journal, null, 2) + "\n");
console.log(`Noté : ${verdict === "cap" ? "CAP" : "PAS CAP"} de ${defi} (${iso}). Rendu : npm run reels`);
