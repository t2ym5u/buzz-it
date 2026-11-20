# Protocole WebSocket

URL : `/parties/buzz-room/<CODE>` (code de 6 caractères, sans 0, O, 1, I).
Messages JSON. Heures en millisecondes, sur l'horloge du serveur sauf mention.

## Client → serveur

| type    | qui      | champs                         | effet |
|---------|----------|--------------------------------|-------|
| `hello` | tous     | `role` (`host`/`player`), `token`, `name`, `color` | s'annonce ; même `token` = même place après une coupure |
| | | `control` (joueur, facultatif) | le joueur pilote aussi la partie (prend la place d'animateur) |
| `ping`  | tous     | `t` (heure locale)             | répond `pong` |
| `buzz`  | joueur   | `at` (heure d'appui estimée sur l'horloge serveur) | enregistre le buzz |
| `start` | pilote | —                             | lobby → partie, manche 1 fermée |
| `open`  | pilote | —                             | ouvre les buzzers à `maintenant + OPEN_DELAY_MS` |
| `next`  | pilote | —                             | manche suivante, buzzers fermés |
| `theme` | pilote | `theme` (id de `src/lib/themes.js`) | change le thème de tous les écrans ; id inconnu ignoré |

## Serveur → client

| type       | champs | sens |
|------------|--------|------|
| `welcome`  | `role`, `playerId?` | annonce acceptée |
| `rejected` | `code` | annonce refusée, la connexion est fermée ; `code` : `host-taken`, `not-found`, `name-missing`, `full`, `bad-token` (traduit par le client) |
| `pong`     | `t`, `server` | sert à estimer le décalage d'horloge |
| `state`    | `state` | instantané complet, diffusé à chaque changement |

`state` : `{ phase, theme, hostConnected, players: [{ id, name, color, connected }],
round: { n, status, openedAt, winnerId, buzzedIds, buzzes: [{ playerId, sinceOpen }] } }`.
`status` : `locked` → `open` → `deciding` (premier buzz reçu, attente des
retardataires) → `done`. `buzzes` (classement) n'est rempli qu'à `done`.

« Pilote » : l'écran animateur, ou le joueur annoncé avec `control: true`.
Une partie n'a qu'un pilote (un seul jeton). `hostConnected` vaut vrai quand
le pilote est connecté.
