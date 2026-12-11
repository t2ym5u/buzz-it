# Buzz It — consignes pour les agents

Buzzer multijoueur sur téléphone : un écran animateur (télé, tablette, ordinateur)
crée la partie et affiche un QR code ; chaque joueur buzze depuis son téléphone ;
le serveur désigne qui a appuyé en premier.

Langue : français pour le code (commentaires), l'interface et les docs.

## Commandes

```bash
pnpm install
pnpm dev:server   # salles (wrangler dev, port 8787) — à lancer d'abord, sert aussi build/
pnpm dev          # site avec rechargement (vite, port 5173), /parties relayé vers 8787
pnpm test         # vitest : règles d'arbitrage et horloge
pnpm lint         # biome check . (format + lint) ; `npx biome check --write .` corrige
pnpm build        # site statique dans build/
pnpm deploy       # build + wrangler deploy (compte Cloudflare de l'utilisateur, GO requis)
```

## Architecture

- En ligne : https://buzz.izore.dev (domaine propre déclaré dans
  `wrangler.jsonc`, l'adresse `*.workers.dev` est désactivée).
- `server/index.js` : Worker Cloudflare. Sert `build/` et route
  `/parties/buzz-room/<CODE>` vers un Durable Object `BuzzRoom` (bibliothèque
  partyserver), une instance par partie.
- `src/lib/game/rules.js` : **toutes les règles du jeu**, en fonctions pures
  (heure passée en paramètre). Le serveur les applique ; le client n'en importe
  rien d'autre que des constantes.
- `src/lib/net/room.svelte.js` : connexion client (reconnexion, jeton d'appareil,
  ping) ; `src/lib/net/clock.js` : décalage d'horloge client → serveur.
- Adresses en anglais. Accueil en étapes, une adresse par étape (le retour
  du téléphone marche) : `/` (rejoindre ou créer ; `/?s=CODE`, lien du QR
  code, mène à `/join`), `/join?code=`, `/create`, `/create/player`.
- Pages de partie : `/play?code=` (téléphone joueur ; `&pilot=1` : le joueur
  a créé la partie et la pilote aussi), `/host?code=` (écran animateur). `src/lib/hostAction.js` donne l'action suivante du pilote.
- Thèmes : `src/lib/themes.js` (liste, polices) et `src/app.css` (variables
  sous `[data-theme="…"]`). Le thème est dans l'état de la partie ; une couleur
  ou une police propre à un thème passe par une variable CSS, jamais en dur
  dans une page.
- Langues FR/EN : `src/lib/i18n/` (dictionnaire `messages.js`, `t()`).
  La langue est propre à chaque appareil. Aucun texte affiché en dur dans une
  page ou un composant : une clé dans les deux langues (test
  `messages.test.js`). Le serveur n'envoie que des codes d'erreur.
- Protocole des messages : `docs/PROTOCOL.md`.

## Règles du projet

1. Le serveur est le seul arbitre. Un client envoie des intentions et affiche
   l'instantané reçu ; il ne déduit jamais un gagnant lui-même.
2. Une règle de jeu nouvelle va dans `rules.js` avec ses tests, pas dans le
   serveur ni dans une page.
3. Invariant d'arbitrage : `DECISION_DELAY_MS >= MAX_LATENCY_MS` (sinon un buzz
   tardif pourrait contredire une décision déjà affichée). Test associé dans
   `rules.test.js`.
4. Jamais de jeton dans un message diffusé : `snapshot()` les retire.
5. Avant de déclarer terminé : `pnpm test`, `pnpm lint`, `pnpm build`, et pour
   un changement visible, regarder le rendu (voir `docs/dev/PITFALLS.md` pour
   les captures).

Pièges connus : `docs/dev/PITFALLS.md`.
