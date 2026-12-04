# Cap ou pas cap ? Le making-of automatisé de l'équipe Nebrase

**Défi CAPCOD « Making-of automatisé », Nuit de l'Info 2026.**

Notre nuit racontée en défis : chaque commit, chaque échec, chaque retour du testeur devient une vidéo TikTok
« Cap ou pas cap de … ? », avec son verdict (**CAP** : ça passe, **PAS CAP** : ça casse) et la courbe du moral de l'équipe.
Les vidéos sont **montées automatiquement à partir de notre historique Git**, pour garder notre temps pour coder et répondre à la communauté.

- **Site de la série** (toutes les vidéos, la courbe, les légendes) : https://medmahmoud32.github.io/nebrase-capcod/
- **TikTok** : [@un_random_kown](https://www.tiktok.com/@un_random_kown) · première vidéo, le récapitulatif : https://vm.tiktok.com/ZGd4hcxnf/
- **Le projet raconté** : [Khaïma 2046](https://medmahmoud32.github.io/nebrase-axopen/), notre réponse au sujet national et au défi AXOPEN.

## L'accroche

« Cap ou pas cap ? » est le jeu de mots de CAPCOD lui-même (sa page recrutement s'appelle comme ça). On en a fait un format de série :

1. **La question claque** en 0,5 s : « Cap ou pas cap ? » (le pouce s'arrête de défiler).
2. **Le défi** s'écrit mot à mot : « de débrancher le serveur pour de vrai ? ».
3. **Ce qui s'est vraiment passé**, avec un chiffre frappant : « −1 145 lignes », « 9 échecs en 1 h », « 3 refus ».
4. **Le tampon du verdict** s'abat sur la question : CAP ! en cyan, PAS CAP en rose.
5. **La courbe du moral** de la nuit se dessine jusqu'à ce moment : on voit les hauts et les bas.
6. **L'appel** : « Et toi, t'aurais été cap ? Dis-le en commentaire » (chaque vidéo pose une question à la communauté).

Les échecs ont autant de place que les réussites : 7 « pas cap » sur 19 moments (déploiement vide, serveurs P2P morts,
police refusée trois fois, « le mode simple utilise encore l'ancienne voix !!! »). C'est ce qui rend la série vraie, et drôle.

**Ce qui est produit** (dans `sorties/`) :

| | Fichiers | Format |
| --- | --- | --- |
| 19 reels, un par moment | `sorties/reels/<id>.mp4` | 1080 × 1920, 30 i/s, H.264, 8 s |
| Le récapitulatif « la nuit en 30 secondes » | `sorties/reels/recap.mp4` | 1080 × 1920, 30 s |
| Une couverture par vidéo (image du tampon) | `sorties/couvertures/<id>.jpg` | 1080 × 1920 |
| Une légende prête à coller, avec hashtags | `sorties/legendes/<id>.txt` | texte |
| Le site de la série | `index.html` | GitHub Pages |

## Ce qui est automatisé

```
  commit dans le projet ──► hooks/post-commit ──► outils/collecter-git.mjs ──► journal/nuit.json
                                                                                  │  (premier jet, "auto": true)
  commande lancée / ratée ──► hooks/compter-commande.mjs ──► journal/commandes.json   │
                                                                                  ▼
                             compétence IA .claude/skills/cap-ou-pas-cap ──► défi réécrit (drôle, sans fait inventé)
                                                                                  │
                             outils/rendre-reels.mjs ──► MP4 + couverture + légende│
                             outils/generer-site.mjs ──► index.html (GitHub Pages) ◄┘
                                                                                  │
                                                     un humain publie et répond aux commentaires
```

| Ressource | Rôle |
| --- | --- |
| [`hooks/post-commit`](hooks/post-commit) | Crochet Git. Après chaque commit du projet : collecte, puis rendu des vidéos et du site **en arrière-plan** (le commit n'attend pas). |
| [`hooks/compter-commande.mjs`](hooks/compter-commande.mjs) | Crochet de l'assistant de code (`PostToolUse` / `PostToolUseFailure` sur Bash, voir [`.claude/settings.json`](.claude/settings.json)). Compte, heure par heure, les commandes lancées et ratées. N'enregistre jamais le contenu des commandes. |
| [`.claude/skills/cap-ou-pas-cap/SKILL.md`](.claude/skills/cap-ou-pas-cap/SKILL.md) | Compétence IA : transforme le premier jet en vrai défi, avec des règles strictes (infinitif, 12 mots, un chiffre tiré des faits, **aucun fait inventé**). |
| [`outils/collecter-git.mjs`](outils/collecter-git.mjs) | Lit `git log --shortstat` : chaque nouveau commit devient un moment (heure, lignes ajoutées et supprimées, verdict et moral selon le type `feat` / `fix` / `revert`…). Ignore les commits déjà racontés ([`journal/ecartes.json`](journal/ecartes.json)). |
| [`outils/noter.mjs`](outils/noter.mjs) | Noter un moment en une ligne, quand ce n'est pas un commit : `npm run noter -- pascap "déployer du premier coup ?" "La page est vide."` |
| [`modeles/reel.mjs`](modeles/reel.mjs) | Le modèle vidéo : une page HTML animée en CSS, aux couleurs et polices de CAPCOD, et la courbe du moral (SVG). |
| [`outils/rendre-reels.mjs`](outils/rendre-reels.mjs) | Le banc de montage : un Chrome sans écran met les animations en pause, avance l'horloge **image par image** et envoie chaque image à ffmpeg. |
| [`outils/generer-site.mjs`](outils/generer-site.mjs) | Le site de la série : vidéos, courbe cliquable, légendes à copier, statistiques. |

## Utilisation

```bash
npm install                       # Chrome installé suffit, ffmpeg est fourni par ffmpeg-static
npm run collecter -- ../defi-p2p  # nouveaux commits du projet → journal
npm run reels                     # vidéos manquantes + récapitulatif (npm run reels -- --tout : tout refaire)
npm run site                      # index.html
npm run tout                      # les trois à la suite
```

Brancher le crochet dans le projet suivi, sans écraser ses crochets existants (husky…) :
`echo 'sh ../nebrase-capcod/hooks/post-commit' >> .husky/post-commit`.

## Itérations et ajustements (le making-of du making-of)

1. **D'où viennent les faits ?** Nous ne voulions pas d'une IA qui invente une nuit épique. Toute vidéo part d'un fait daté :
   un commit (message, heure, lignes), ou un moment noté par l'équipe. Les 23 échecs et les 948 commandes viennent du compteur
   horaire (les heures d'avant son installation ont été recomptées à partir des journaux de session).
2. **Un commit n'est pas un défi.** Le premier jet automatique (« livrer « débranche Supabase… » en pleine nuit ? ») est exact mais plat.
   D'où la compétence IA, avec un exemple avant / après et l'interdiction d'inventer.
3. **Trop de commits se ressemblent.** Trois commits « une œuvre sur un écran » en 46 minutes font une seule vidéo, plus drôle
   (« 3 essais »). Les commits regroupés sont listés dans `journal/ecartes.json` pour que la collecte ne les reprenne pas.
4. **Enregistrer l'écran ou calculer chaque image ?** Une capture d'écran en direct saccade selon la machine. Nous mettons les
   animations CSS en pause et réglons leur horloge à chaque image : même vidéo à chaque rendu, sur n'importe quel ordinateur.
5. **Pas de ffmpeg sur la machine.** `ffmpeg-static` l'apporte avec `npm install` : rien à installer à la main.
6. **Premier rendu raté :** les polices de CAPCOD ne se chargeaient pas (mauvais chemin vers les fichiers), le navigateur affichait
   Arial et Times sans prévenir. Nous vérifions maintenant une image de contrôle avant chaque série.
7. **Textes qui se chevauchent :** la question, le détail, le chiffre et la courbe se marchaient dessus. Mise en page par zones fixes,
   et le tampon du verdict tombe exprès **sur** « Cap ou pas cap ? » : la question reçoit sa réponse.
8. **Typographie française :** espaces insécables avant « ? » et à l'intérieur des guillemets, pour qu'aucun signe ne se retrouve seul en début de ligne.
9. **Le crochet Git écrasait ceux du projet :** `core.hooksPath` aurait désactivé husky et lint-staged. Le crochet est désormais appelé
   depuis le crochet existant du projet.

## Plan de publication et communauté

- **Rythme** : le récapitulatif d'abord (il donne envie de voir la suite), puis un moment toutes les 20 à 30 minutes,
  dans l'ordre de la nuit : la série se suit comme un feuilleton.
- **Son** : ajouté dans TikTok au moment de publier (un son tendance porte mieux qu'une musique intégrée).
- **Interaction** : chaque vidéo finit par une question. Nous répondons aux commentaires avec la vidéo du moment suivant
  (« t'aurais été cap ? » → « regarde ce qui s'est passé à 3 h 36 »), et nous commentons les comptes des autres équipes du défi.
- **Bio** : lien vers le site de la série, où toutes les vidéos sont rangées avec la courbe.

## Limites

- **La publication reste humaine.** L'API de publication de TikTok demande une application validée par TikTok, impossible en une nuit.
  C'est aussi voulu : le défi demande de garder le temps humain pour les interactions.
- **Le verdict et le moral restent un jugement.** Le premier jet les devine d'après le type de commit, l'IA ou l'équipe les corrige.
- **Rendu** : environ 50 secondes par vidéo de 8 s sur un portable. C'est pour cela que le crochet rend en arrière-plan.

## Charte

Couleurs et polices de CAPCOD, relevées sur capcod.eu : cyan `#00B3D0`, encre `#13384A` / `#0E2A38`, rose `#C81968`,
violet `#6E4FA0`, gris `#EDF2F4`. Polices **Darker Grotesque** (titres) et **Roboto** (texte), fichiers locaux dans `assets/polices/`.

Équipe **Nebrase** · Nuit de l'Info 2026.
