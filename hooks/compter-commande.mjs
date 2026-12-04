#!/usr/bin/env node
/**
 * Crochet de l'assistant de code (PostToolUse / PostToolUseFailure sur l'outil Bash) :
 * chaque commande lancée pendant la nuit est comptée dans journal/commandes.json, heure par heure,
 * et chaque commande ratée aussi. C'est la matière des « hauts et des bas » (récapitulatif, site).
 * Il ne lit ni n'enregistre le contenu des commandes : seulement l'heure et réussite / échec.
 *
 * Installation : voir .claude/settings.json (à copier dans le projet suivi, chemin absolu du script).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

let entree = "";
for await (const morceau of process.stdin) entree += morceau;
let evenement = {};
try {
  evenement = JSON.parse(entree);
} catch {
  process.exit(0); // jamais bloquer l'assistant pour une statistique
}
if (evenement.tool_name !== "Bash") process.exit(0);

const echec =
  evenement.hook_event_name === "PostToolUseFailure" ||
  evenement.tool_response?.interrupted === true ||
  evenement.tool_response?.is_error === true;

const FICHIER = join(import.meta.dirname, "../journal/commandes.json");
const donnees = JSON.parse(readFileSync(FICHIER, "utf8"));
// Tranche horaire, heure de Paris : 2026-12-04T03:00:00+01:00
const maintenant = new Date();
const h = maintenant.toLocaleString("sv-SE", { timeZone: "Europe/Paris" }).slice(0, 13); // « 2026-12-04 03 »
const cle = `${h.replace(" ", "T")}:00:00+01:00`;
let tranche = donnees.heures.find((t) => t.heure === cle);
if (!tranche) {
  tranche = { heure: cle, commandes: 0, echecs: 0 };
  donnees.heures.push(tranche);
}
// PostToolUseFailure arrive sans PostToolUse : la commande ratée compte aussi comme commande
tranche.commandes += 1;
if (echec) tranche.echecs += 1;
writeFileSync(FICHIER, JSON.stringify(donnees, null, 2) + "\n");
process.exit(0);
