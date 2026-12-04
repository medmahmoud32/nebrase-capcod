/**
 * Collecte : chaque nouveau commit d'un dépôt devient un moment du journal (journal/nuit.json).
 *   npm run collecter -- ../defi-p2p        (par défaut : le dépôt voisin ../defi-p2p)
 * Appelé automatiquement par le crochet Git hooks/post-commit après chaque commit.
 *
 * Le défi est d'abord rédigé par des règles simples (type de commit → verdict et moral) et marqué
 * "auto": true. La compétence IA .claude/skills/cap-ou-pas-cap le réécrit ensuite en vrai défi drôle,
 * sans jamais inventer de fait : seuls le message, l'heure et les chiffres du commit servent.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const racine = join(import.meta.dirname, "..");
const JOURNAL = join(racine, "journal/nuit.json");
const depot = resolve(process.argv[2] ?? join(racine, "../defi-p2p"));
const nomDepot = basename(depot);

const git = (...args) => execFileSync("git", ["-C", depot, ...args], { encoding: "utf8" });

const journal = JSON.parse(readFileSync(JOURNAL, "utf8"));
// Déjà au journal, ou écartés exprès (journal/ecartes.json : regroupés dans un autre moment)
const ecartes = JSON.parse(readFileSync(join(racine, "journal/ecartes.json"), "utf8")).shas;
const connus = new Set([...journal.map((e) => e.source?.sha).filter(Boolean), ...ecartes]);
const connu = (sha) => [...connus].some((s) => sha.startsWith(s) || s.startsWith(sha));

// sha court | date ISO | message, puis la ligne « N files changed, X insertions(+), Y deletions(-) »
const brut = git("log", "--no-merges", "--reverse", "--format=@@%h|%aI|%s", "--shortstat");
const commits = brut
  .split("@@")
  .filter(Boolean)
  .map((bloc) => {
    const [tete, ...reste] = bloc.trim().split("\n");
    const [sha, date, ...sujet] = tete.split("|");
    const stat = reste.join(" ");
    const n = (re) => Number(stat.match(re)?.[1] ?? 0);
    return {
      sha,
      date,
      sujet: sujet.join("|"),
      fichiers: n(/(\d+) files? changed/),
      ajouts: n(/(\d+) insertions?/),
      suppressions: n(/(\d+) deletions?/),
    };
  });

/** Règles de premier jet : le type du commit (convention feat/fix/style…) donne le verdict et le moral */
function premierJet(c) {
  const type = c.sujet.match(/^(\w+)(\(.+?\))?:/)?.[1] ?? "autre";
  const quoi = c.sujet.replace(/^\w+(\(.+?\))?:\s*/, "");
  const minuscule = quoi.charAt(0).toLowerCase() + quoi.slice(1);
  const solde = c.ajouts - c.suppressions;
  const chiffre =
    c.suppressions > c.ajouts
      ? `−${c.suppressions.toLocaleString("fr-FR")} lignes`
      : `+${c.ajouts.toLocaleString("fr-FR")} lignes`;
  const regles = {
    feat: { verdict: "cap", humeur: 2, defi: `livrer « ${minuscule} » en pleine nuit ?` },
    fix: { verdict: "cap", humeur: 1, defi: `réparer « ${minuscule} » avant que quelqu'un le voie ?` },
    style: { verdict: "cap", humeur: 1, defi: `refaire le look : « ${minuscule} » ?` },
    revert: { verdict: "pascap", humeur: -2, defi: `garder « ${minuscule} » ?` },
    docs: { verdict: "cap", humeur: 0, defi: `écrire la doc à cette heure-ci ?` },
  };
  const r = regles[type] ?? { verdict: "cap", humeur: 1, defi: `pousser « ${minuscule} » ?` };
  return {
    id: `${nomDepot}-${c.sha}`,
    date: c.date,
    ...r,
    detail: `${c.fichiers} fichier${c.fichiers > 1 ? "s" : ""} touché${c.fichiers > 1 ? "s" : ""}, solde ${solde >= 0 ? "+" : "−"}${Math.abs(solde).toLocaleString("fr-FR")} lignes.`,
    chiffre,
    source: { depot: nomDepot, sha: c.sha },
    auto: true,
  };
}

const nouveaux = commits.filter((c) => !connu(c.sha)).map(premierJet);
if (nouveaux.length) {
  journal.push(...nouveaux);
  journal.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  writeFileSync(JOURNAL, JSON.stringify(journal, null, 2) + "\n");
}
console.log(
  nouveaux.length
    ? `${nouveaux.length} nouveau(x) moment(s) depuis ${nomDepot} : ${nouveaux.map((e) => e.id).join(", ")}`
    : `Rien de nouveau dans ${nomDepot} (${commits.length} commits déjà au journal ou ignorés).`,
);
