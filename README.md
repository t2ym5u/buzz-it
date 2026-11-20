# BUZZ

Buzzer multijoueur sur téléphone. Un écran animateur (télé, tablette, ordinateur)
crée la partie et affiche un QR code ; les joueurs le scannent et buzzent depuis
leur téléphone. Le serveur désigne qui a appuyé en premier, en compensant la
latence réseau de chacun.

Sans écran animateur, un joueur peut créer la partie depuis son téléphone
(« Je joue et j'anime ») : il buzze comme les autres et lance les manches.

## Lancer en local

```bash
pnpm install
pnpm build && pnpm dev:server   # http://localhost:8787
```

Pour développer l'interface avec rechargement : `pnpm dev` (port 5173) en plus
de `pnpm dev:server`.

Pour tester avec de vrais téléphones sur le même wifi, ouvrir
`http://<ip-de-l-ordinateur>:8787` (ajouter `--ip 0.0.0.0` à `wrangler dev`).
Le maintien de l'écran allumé exige HTTPS : il ne marche qu'une fois déployé.

## Déployer (Cloudflare)

```bash
npx wrangler login   # une fois
pnpm deploy
```

## Équité du buzz

- Chaque téléphone mesure le décalage entre son horloge et celle du serveur.
- L'ouverture des buzzers est fixée un court instant dans le futur : tous les
  téléphones s'activent au même moment.
- Un buzz porte l'heure du toucher ; le serveur attend 250 ms après le premier
  reçu pour recueillir les autres, puis classe par heure d'appui.

Détails : `src/lib/game/rules.js`, `docs/PROTOCOL.md`.
