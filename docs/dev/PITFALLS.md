# Pièges

## Bouton désactivé pendant la décision (corrigé le 2026-11-20)

Le téléphone n'acceptait l'appui qu'en statut `open`. Dès le premier buzz reçu,
la manche passe à `deciding` : les autres joueurs étaient bloqués pendant la
fenêtre censée recueillir les buzz en retard. Le bouton doit rester actif en
`open` **et** `deciding` (`src/routes/jouer/+page.svelte`).

## Même route, autre paramètre : pas de remontage

`goto("/animer?code=…")` depuis `/animer` garde le composant monté : `onMount`
ne repasse pas. Continuer avec la nouvelle valeur dans le code, ou forcer un
rechargement (`data-sveltekit-reload` sur le lien).

## Captures d'écran

Chrome sans interface impose une largeur minimale de fenêtre : une capture à
390 px est rognée. Émuler un mobile via le protocole DevTools
(`Emulation.setDeviceMetricsOverride`, `mobile: true`).

## Heure dans un Worker

`Date.now()` n'avance qu'entre deux entrées/sorties dans un Worker Cloudflare.
C'est suffisant pour dater la réception d'un message, pas pour chronométrer un
calcul.

## HTTP simple sur le réseau local

Sur `http://192.168.…`, le navigateur n'est pas en contexte sécurisé :
`crypto.randomUUID`, le maintien d'écran et le presse-papiers sont absents.
Utiliser `crypto.getRandomValues` et prévoir l'absence des deux autres.

## Déploiement : VPN d'entreprise et compte Cloudflare (2026-11-20)

- `wrangler deploy` échoue en « fetch failed » avec un VPN qui inspecte le
  trafic (Netskope) : Node refuse le certificat du proxy
  (`SELF_SIGNED_CERT_IN_CHAIN`). Couper le VPN, et refaire `wrangler login`
  si le jeton a été obtenu à travers le proxy.
- Erreur `code: 10034` : l'adresse e-mail du compte Cloudflare n'est pas
  vérifiée. À régler dans le tableau de bord (Workers & Pages), pas ici.
- `wrangler login` lancé avec `!` dans Claude Code expire après 120 s :
  le lancer dans un terminal à part.

## `pnpm lint` qui lance eslint (2026-12-11)

Le script `lint` appelle bien biome. Mais un hook d'agent (RTK) réécrit
`pnpm lint` en commande eslint, qui échoue (« eslint not found »). Lancer
`rtk proxy pnpm lint` ou `npx biome check .` pour vérifier le vrai lint.
