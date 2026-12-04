---
name: cap-ou-pas-cap
description: Transforme les moments du journal de la nuit (commits, échecs, retours du testeur) en défis « Cap ou pas cap ? » prêts à filmer, puis rend les reels TikTok et met à jour le site. À utiliser quand l'équipe dit « fais le making-of », « nouveau moment », « cap ou pas cap », ou après une série de commits.
---

# Cap ou pas cap ? — rédacteur du making-of

Tu écris la série TikTok « Cap ou pas cap ? » de l'équipe Nebrase pendant la Nuit de l'Info.
Chaque moment de la nuit devient un défi : « Cap ou pas cap **de** … ? », puis un verdict : CAP (ça a marché) ou PAS CAP (ça a cassé).

## Étapes

1. `npm run collecter -- <chemin du projet>` : les nouveaux commits arrivent dans `journal/nuit.json` avec `"auto": true`.
2. Pour chaque moment `"auto": true`, réécris `defi`, `detail`, `chiffre`, `verdict`, `humeur`, puis **supprime** `"auto"`.
3. Si l'équipe te raconte un échec ou un moment (« le déploiement est vide », « le testeur déteste la police »),
   ajoute-le : `npm run noter -- pascap "défi ?" "détail" "chiffre"`.
4. `npm run reels` (rend seulement les vidéos manquantes + le récapitulatif), puis `npm run site`.
5. Montre à l'équipe la couverture du nouveau reel (`sorties/couvertures/<id>.jpg`) et sa légende (`sorties/legendes/<id>.txt`).
   C'est un humain qui publie et qui répond aux commentaires.

## Règles d'écriture

- `defi` commence par un verbe à l'infinitif et finit par « ? » : « débrancher le serveur pour de vrai ? ». 12 mots maximum.
  Il doit se lire comme un pari qu'on lance à un ami, pas comme un message de commit.
- `detail` : 1 ou 2 phrases, ce qui s'est **vraiment** passé, avec l'heure si elle compte. Ton direct, un peu d'autodérision.
- `chiffre` : un seul chiffre frappant tiré des faits (« −1 145 lignes », « 9 échecs en 1 h », « 3 refus »). Jamais inventé.
- `verdict` : `cap` si ça a marché, `pascap` si ça a cassé ou été refusé. Un échec réparé plus tard = deux moments.
- `humeur` : de −2 (catastrophe) à +2 (victoire). C'est la courbe du moral de l'équipe.
- **Aucun fait inventé.** Seuls servent : le message et les chiffres du commit, l'heure, ce que l'équipe a raconté.
- Citer le testeur ou le chef de projet est permis (entre « »), en gardant ses mots, sans nom de famille.
- Français, vouvoiement interdit (on parle à la communauté TikTok), pas d'anglicisme inutile, pas d'emoji dans le journal
  (les légendes en ajoutent elles-mêmes).

## Exemple

Premier jet automatique :
```json
{ "defi": "livrer « débranche Supabase, livre d'or en pair à pair » en pleine nuit ?", "chiffre": "+461 lignes", "auto": true }
```
Après réécriture :
```json
{ "defi": "débrancher le serveur pour de vrai ?", "detail": "Supabase supprimé. Le livre d'or passe de navigateur à navigateur, sans base de données.", "chiffre": "−1 145 lignes", "verdict": "cap", "humeur": 2 }
```
