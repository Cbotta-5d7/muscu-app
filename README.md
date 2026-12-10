# Muscu

Application de suivi de musculation série par série, installable sur Android depuis Chrome (PWA, fonctionne hors connexion).

- Appli : https://cbotta-5d7.github.io/muscu-app/
- Données : enregistrées d'abord sur le téléphone (IndexedDB), puis envoyées automatiquement dans le dossier `data/` de ce dépôt (fichiers `exercises.json`, `seances.json`, `sessions.json`, `sets.json` et dossier `photos/`). Ce dossier ne déclenche pas de redéploiement.
- Maquette de référence : dossier `maquette/`. Plan et jetons de design : `PLAN.md`.

## Installation sur le téléphone
1. Ouvrir l'adresse de l'appli dans Chrome, menu ⋮, « Ajouter à l'écran d'accueil ».
2. Dans Programme, roue crantée, Paramètres : coller le jeton GitHub et vérifier le dépôt (`Cbotta-5d7/muscu-app`).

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

## Crédits photos
Machines : photos du catalogue Matrix Fitness (fr.matrixfitness.com), affichées par leur adresse, non stockées ici. Exercices aux haltères : Wikimedia Commons (licences libres, voir chaque fichier).
- [Auto crunch machine.JPG](https://commons.wikimedia.org/wiki/File:Auto_crunch_machine.JPG)
- [Bicep curl machine.jpg](https://commons.wikimedia.org/wiki/File:Bicep_curl_machine.jpg)
- [Bicep-hammer-curl-1.png](https://commons.wikimedia.org/wiki/File:Bicep-hammer-curl-1.png)
- [Biceps-curl-1.png](https://commons.wikimedia.org/wiki/File:Biceps-curl-1.png)
- [David Jobson & Ziggy Chima; machine hack squat.jpg](https://commons.wikimedia.org/wiki/File:David_Jobson_&_Ziggy_Chima;_machine_hack_squat.jpg)
- [Dumbbell-bench-press-1.png](https://commons.wikimedia.org/wiki/File:Dumbbell-bench-press-1.png)
- [Dumbbell-flys-1.png](https://commons.wikimedia.org/wiki/File:Dumbbell-flys-1.png)
- [Dumbbell-lateral-raises-1.png](https://commons.wikimedia.org/wiki/File:Dumbbell-lateral-raises-1.png)
- [Dumbbell-shoulder-press-1.png](https://commons.wikimedia.org/wiki/File:Dumbbell-shoulder-press-1.png)
- [Girl doing chest press machine exercise.jpg](https://commons.wikimedia.org/wiki/File:Girl_doing_chest_press_machine_exercise.jpg)
- [Lat Pull down Machine.jpg](https://commons.wikimedia.org/wiki/File:Lat_Pull_down_Machine.jpg)
- [Leg press machine loaded with plates.jpg](https://commons.wikimedia.org/wiki/File:Leg_press_machine_loaded_with_plates.jpg)
- [Leg press machine.jpg](https://commons.wikimedia.org/wiki/File:Leg_press_machine.jpg)
- [LegExtensionMachineExercise.JPG](https://commons.wikimedia.org/wiki/File:LegExtensionMachineExercise.JPG)
- [Lying-rear-lateral-raise-1.png](https://commons.wikimedia.org/wiki/File:Lying-rear-lateral-raise-1.png)
- [LyingLegCurlMachineExercise.JPG](https://commons.wikimedia.org/wiki/File:LyingLegCurlMachineExercise.JPG)
- [Pec deck Fly.jpg](https://commons.wikimedia.org/wiki/File:Pec_deck_Fly.jpg)
- [Seated-leg-curl-1.png](https://commons.wikimedia.org/wiki/File:Seated-leg-curl-1.png)
- [Seated-overhead-triceps-extension-1.gif](https://commons.wikimedia.org/wiki/File:Seated-overhead-triceps-extension-1.gif)
- [Smith machine.GIF](https://commons.wikimedia.org/wiki/File:Smith_machine.GIF)
- [SmithMachineBenchPress.JPG](https://commons.wikimedia.org/wiki/File:SmithMachineBenchPress.JPG)
- [Приседания в тренажере Смита.jpg](https://commons.wikimedia.org/wiki/File:Приседания_в_тренажере_Смита.jpg)

## Icônes de muscles
Tracés du corps repris de react-native-body-highlighter, © 2022 ELABBASSI Hicham (licence MIT).
