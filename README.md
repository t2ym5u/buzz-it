# BUZZ PWA

Buzzer temps réel multi-joueurs, hébergeable sur Netlify.

## Structure

```
buzzer-pwa/
├── index.html
├── style.css
├── app.js
├── sw.js                      ← Service Worker (PWA offline)
├── register-sw.js
├── manifest.json
├── netlify.toml
├── network/
│   ├── NetworkAdapter.js      ← Interface abstraite
│   ├── WebRTCAdapter.js       ← Implémentation WebRTC/PeerJS (active)
│   └── PartyKitAdapter.js     ← Stub PartyKit (migration future)
└── icons/
    ├── icon-192.png           ← À générer
    └── icon-512.png           ← À générer
```

## Déploiement Netlify

1. Glisser le dossier sur [app.netlify.com/drop](https://app.netlify.com/drop)
2. Ou connecter un repo Git → déploiement automatique

Aucune configuration serveur nécessaire. Le signaling WebRTC utilise
les serveurs PeerJS publics (gratuits, pas de compte requis).

## Générer les icônes PWA

Utiliser un outil comme [pwa-asset-generator](https://github.com/elegantapp/pwa-asset-generator) :

```bash
npx pwa-asset-generator logo.png icons/
```

## Migrer vers PartyKit

1. Créer un projet PartyKit :
   ```bash
   npm create partykit@latest
   npx partykit dev
   ```

2. Implémenter le serveur (`party/index.ts`) — voir commentaires dans `PartyKitAdapter.js`

3. Déployer :
   ```bash
   npx partykit deploy
   ```

4. Dans `PartyKitAdapter.js`, remplacer `PARTYKIT_HOST` par votre host

5. Dans `app.js`, remplacer :
   ```js
   const adapter = new WebRTCAdapter();
   // → par :
   const adapter = new PartyKitAdapter();
   ```

C'est tout — le reste de l'app ne change pas.

## Fonctionnalités

- ✅ Buzzer temps réel (WebRTC P2P)
- ✅ Affichage gagnant : couleur + nom
- ✅ Mode animateur : log horodaté avec délais
- ✅ WakeLock (écran anti-veille)
- ✅ Vibration + son au buzz
- ✅ PWA installable (manifest + service worker)
- ✅ Lien de session partageable
- ✅ Reset de manche
- ✅ Architecture extensible (PartyKit ready)
