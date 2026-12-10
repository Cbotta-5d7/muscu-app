# Maquette de référence de l'appli Muscu

Ces 13 fichiers `.dc.html` sont la maquette validée, écran par écran, au format téléphone 390 × 844 px.
Ils sont la référence visuelle et textuelle à reproduire à l'identique.

## Comment lire ces fichiers

C'est du HTML standard avec styles en ligne, plus une petite syntaxe de gabarit :

- `<x-dc>` : racine de l'écran. Le premier `<div>` qui suit fixe la taille (390 × 844).
- `<helmet>` : contenu du `<head>` (police Google Fonts, styles de base).
- `{{ nom }}` : valeur calculée dans `renderVals()`, dans le `<script type="text/x-dc">` en bas du fichier. Les données (exercices, séries, dates) y sont fictives.
- `<sc-for list="{{ liste }}" as="e">` : boucle, répète le bloc pour chaque élément.
- `<sc-if value="{{ condition }}">` : affichage conditionnel.
- `<dc-import name="Header" ...>` : insère le composant `Header.dc.html` (en-tête et onglets) avec ses paramètres `tab`, `session`, `rest`.
- `<a href="Autre.dc.html">` : lien vers l'écran suivant du parcours.
- `data-picture-slot` : emplacement de la photo de la machine.
- `canvas.json` : liste des écrans avec leur titre.

## Correspondance écrans

| Fichier | Écran |
|---|---|
| Header.dc.html | En-tête commun : séance + durée, pastille chrono, 4 onglets |
| Accueil.dc.html | Muscu sans séance en cours |
| Main.dc.html | Muscu, séance en cours (cartes qui se remplissent) |
| Serie.dc.html | Exercice, saisie de la série (avec Annuler) |
| SerieChrono.dc.html | Exercice, chrono de repos (avec Annuler la série) |
| ReposFini.dc.html | Fin du repos, écran vert |
| SerieInfo.dc.html | Bulle info ouverte (photo, réglages, repos) |
| Resume.dc.html | Résumé de fin de séance |
| Programme.dc.html | Onglet Programme |
| Parametres.dc.html | Paramètres, séances fixes et réglages |
| Exercices.dc.html | Onglet Exercices (catalogue) |
| Historique.dc.html | Onglet Historique |
| HistoriqueEdit.dc.html | Modifier une série |
