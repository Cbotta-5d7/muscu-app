# Muscu

Application de suivi de musculation série par série, installable sur Android depuis Chrome (PWA, fonctionne hors connexion).

- Appli : https://cbotta-5d7.github.io/muscu-app/
- Données : enregistrées d'abord sur le téléphone (IndexedDB), puis envoyées automatiquement dans le dépôt privé `muscu-data` (fichiers `exercises.json`, `seances.json`, `sessions.json`, `sets.json` et dossier `photos/`).
- Maquette de référence : dossier `maquette/`. Plan et jetons de design : `PLAN.md`.

## Installation sur le téléphone
1. Ouvrir l'adresse de l'appli dans Chrome, menu ⋮, « Ajouter à l'écran d'accueil ».
2. Dans Programme, roue crantée, Paramètres : coller le jeton GitHub et vérifier le dépôt (`utilisateur/muscu-data`).

## Développement
```bash
npm install
npm run dev
npm run build
npm run test:e2e      # parcours complet (Playwright)
npm run test:sync     # synchronisation avec une API GitHub simulée
npm run test:visual   # captures maquette / appli côte à côte
```
Chaque envoi sur `main` déploie l'appli sur GitHub Pages (`.github/workflows/deploy.yml`).
