# Protocole WebSocket

URL : `/parties/buzz-room/<CODE>` (code de 6 caractères, sans 0, O, 1, I).
Messages JSON. Heures en millisecondes, sur l'horloge du serveur sauf mention.

## Client → serveur

| type    | qui      | champs                         | effet |
|---------|----------|--------------------------------|-------|
| `hello` | tous     | `role` (`host`/`player`), `token`, `name`, `color` | s'annonce ; même `token` = même place après une coupure |
| `ping`  | tous     | `t` (heure locale)             | répond `pong` |
| `buzz`  | joueur   | `at` (heure d'appui estimée sur l'horloge serveur) | enregistre le buzz |
| `start` | animateur | —                             | lobby → partie, manche 1 fermée |
| `open`  | animateur | —                             | ouvre les buzzers à `maintenant + OPEN_DELAY_MS` |
| `next`  | animateur | —                             | manche suivante, buzzers fermés |

## Serveur → client

| type       | champs | sens |
|------------|--------|------|
| `welcome`  | `role`, `playerId?` | annonce acceptée |
| `rejected` | `message` | annonce refusée, la connexion est fermée |
| `pong`     | `t`, `server` | sert à estimer le décalage d'horloge |
| `state`    | `state` | instantané complet, diffusé à chaque changement |

`state` : `{ phase, hostConnected, players: [{ id, name, color, connected }],
round: { n, status, openedAt, winnerId, buzzedIds, buzzes: [{ playerId, sinceOpen }] } }`.
`status` : `locked` → `open` → `deciding` (premier buzz reçu, attente des
retardataires) → `done`. `buzzes` (classement) n'est rempli qu'à `done`.
