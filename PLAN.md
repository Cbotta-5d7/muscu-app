# PLAN — appli Muscu

Source : `maquette/` (13 écrans `.dc.html`, 390 × 844).

## Écrans
| Maquette | Écran de l'appli | Fichier |
|---|---|---|
| Header | En-tête commun (séance + durée, pastille repos, 4 onglets, point pulsant) | `src/ui/Header.tsx` |
| Accueil | Muscu sans séance | `src/screens/Accueil.tsx` |
| Main | Muscu, séance en cours | `src/screens/MainSession.tsx` |
| Serie / SerieChrono | Exercice : saisie / repos | `src/screens/Exercise.tsx` |
| ReposFini | Fin du repos (calque plein écran) | `src/screens/ReposFini.tsx` |
| SerieInfo | Bulle info (panneau du bas) | `src/screens/InfoSheet.tsx` |
| Resume | Résumé de fin de séance | `src/screens/Resume.tsx` |
| Programme | Programme (+ panneau d'édition d'une ligne) | `src/screens/Programme.tsx` |
| Parametres | Paramètres | `src/screens/Parametres.tsx` |
| Exercices | Catalogue (+ sélecteur « Autre exercice » / « Ajouter un exercice ») | `src/screens/Exercices.tsx` |
| Historique / HistoriqueEdit | Historique + panneau « Modifier la série » | `src/screens/Historique.tsx` |

## Composants réutilisables (`src/ui/`)
- `Header` : en-tête et onglets.
- `FillCard` : carte dont le fond se remplit de gauche à droite (`position:absolute` + `width` animée).
- `Pill` : pastilles (séries, « Lombaires », statut).
- `Sheet` : panneau du bas (voile `rgba(35,25,70,0.32)` sous l'en-tête, rayon 36 px en haut, poignée 40 × 4).
- `NumField` : grand champ numérique (64 px, rayon 22, bordure 2 px `#DCD4EA`, fond `#F5F2FB`, 32 px / 800).
- `Icons` : tracés SVG repris tels quels de la maquette.
- `Chart1RM` : courbe 326 × 84.

## Jetons de design
### Couleurs
| Rôle | Hex |
|---|---|
| Fond d'écran | `#F5F2FB` |
| Texte | `#1D1A26` |
| Texte secondaire | `#6B6679` |
| Violet principal | `#6C4DF6` |
| Violet foncé (libellés) | `#5236D9` |
| Violet très clair (boutons ronds, pastilles) | `#EEE8FA` |
| Remplissage en cours | `#E3DAFF` |
| Remplissage carte séance | `#DDD3FF` |
| Bordures champs / pointillés | `#DCD4EA` |
| Séparateur onglets | `#EEE8FA` |
| Séparateurs de liste | `#F0ECF6`, `#ECE7F3` |
| Poignée de glisser | `#B9B2C9` |
| Courbe passée | `#C3BCD3`, axe `#E8E2F3` |
| Vert (succès, repos fini) | `#1DAE6B` |
| Vert foncé (texte) | `#13804E` |
| Remplissage vert | `#CDEFDD`, halo `#DDF5E8` |
| Bleu (hors programme, info) | `#2F74F0`, remplissage `#DCE8FE`, contour `#CFE0FD` |
| Rouge | `#C2364A`, `#D13B4D`, fond `#FDE8EA`, bordure `#F3C9CF` |
| Orange (envois en attente) | `#E8833A` |
| Blanc | `#FFFFFF` |

### Rayons
14 (pastilles), 18 (sélecteur, champ repos), 22 (cartes d'exercice, champs), 26 (cartes), 28/30/32 (boutons de 56/60/64 px), 36 (haut des panneaux).

### Ombres
- Carte : `0 4px 18px rgba(70,50,140,0.07)`
- Bouton flottant : `0 8px 24px rgba(108,77,246,0.35)`
- Point actif : `0 0 0 4px rgba(108,77,246,0.22)`

### Typographie (Plus Jakarta Sans, chiffres tabular-nums)
- Titres d'écran : 26/800, interlettrage -0.02em ; titre exercice 20/800.
- Libellés en capitales : 12/700 (ou 800), interlettrage 0.08em.
- Corps : 15/700 (noms), 13 ou 12 (secondaire).
- Grands nombres : 24–38/800 ; repos fini 120/800.

### Hauteurs
En-tête 112 (60 + onglets 52), boutons 44 (ronds), 48, 52, 56, 60, 64.

## Données
IndexedDB (instantané) → file d'envoi (anti-rebond 2 s, relance auto) → dépôt privé `muscu-data` (API Contents) : `exercises.json`, `seances.json`, `sessions.json`, `sets.json`, `photos/`.
