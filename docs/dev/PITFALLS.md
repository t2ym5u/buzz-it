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
