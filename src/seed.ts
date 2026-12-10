// Données initiales (catalogue et séances fixes), chargées uniquement au premier lancement
// quand le dossier data/ du dépôt est vide. Textes repris mot pour mot du cahier des charges.
import type { Exercise, Muscle, Seance } from './types'

type Row = [name: string, equipment: string, muscle: Muscle, rest: number, status: string, technique: string, lumbar: string, alternatives: string]

const ROWS: Row[] = [
  // Machines
  ['Chest Press', 'Machine Matrix Aura (réf. G3-S13)', 'Pectoraux', 120, 'Confirmé', 'Poignées à mi-poitrine, dos et tête collés au dossier, pieds à plat. Pousse le siège avec ton dos.', 'Aucun', 'Dumbbell Bench Press ; Smith Machine Bench Press'],
  ['Pec Fly', 'Machine Matrix Aura (Pec Fly / Rear Delt)', 'Pectoraux', 90, 'Confirmé', "Règle le siège pour que les poignées soient à hauteur des épaules et tes bras parallèles au sol. Dos et tête collés au dossier, pieds à plat. Coudes légèrement fléchis et fixes du début à la fin : seules les épaules bougent. Rapproche les poignées devant la poitrine en 1 s, reviens en 2 s jusqu'à sentir l'étirement des pectoraux, sans que les coudes passent derrière la ligne des épaules.", 'Aucun', 'Dumbbell Fly ; Incline Dumbbell Fly'],
  ['Rear Delt Fly', 'Machine Matrix Aura (Pec Fly / Rear Delt, en position inversée)', 'Épaules', 90, 'Probable', "Assis face à la machine, poitrine contre le dossier. Règle le siège pour que les poignées soient à hauteur des épaules. Prise neutre (paumes face à face) ou paumes vers le bas, coudes légèrement fléchis et fixes. Ouvre les bras vers l'arrière en arc de cercle jusqu'à ce que les mains soient dans l'alignement des épaules, pas au-delà. Ne serre pas trop les omoplates et ne hausse pas les épaules. Buste immobile, reviens en 2 s.", 'Aucun', 'Chest-Supported Dumbbell Rear Delt Fly'],
  ['Shoulder Press', 'Machine Matrix Aura (réf. G3-S20)', 'Épaules', 120, 'Confirmé', "Règle le siège pour que les poignées soient à hauteur des épaules (ou juste au-dessus) au départ. Dos, tête et bas du dos collés au dossier, pieds à plat. Prise neutre (paumes face à face) si tes épaules sont sensibles, sinon paumes vers l'avant. Coudes légèrement devant le buste, sous les poignets. Pousse vers le haut sans verrouiller, redescends en 2 s jusqu'à hauteur des épaules. Si tu cambres pour finir, la série est terminée.", 'Ne jamais décoller le bas du dos du dossier.', 'Seated Dumbbell Shoulder Press ; Smith Machine Seated Shoulder Press'],
  ['Lat Pulldown', 'Machine Matrix Aura (réf. G3-S30)', 'Dos', 120, 'Confirmé', "Règle le boudin pour bloquer les cuisses, pieds à plat. Prise un peu plus large que les épaules, paumes vers l'avant, pouces au-dessus de la barre si tu sens trop les biceps. Buste légèrement incliné en arrière (10-20°), poitrine sortie. Commence en abaissant les épaules, puis tire les coudes vers le bas et vers les hanches jusqu'à ce que la barre touche le haut de la poitrine. Jamais derrière la nuque. Remonte en 2 s jusqu'à bras tendus.", "Pas d'élan avec le buste.", 'Assisted Pull-up ; Chest-Supported Dumbbell Row'],
  ['Seated Row', 'Machine Matrix à disques, assis poitrine appuyée (poignées à 90°)', 'Dos', 120, 'Confirmé', "Règle le siège pour que les poignées soient à hauteur du bas de la poitrine, et le coussin pour que ta poitrine y repose bras tendus. Poignées verticales, paumes face à face, poignets droits. Poitrine collée au coussin du début à la fin. Tire les coudes vers l'arrière le long du corps, jusqu'à ce qu'ils dépassent légèrement le buste, en serrant les omoplates. Tire avec les coudes, pas avec les mains. Reviens en 2 s jusqu'à bras tendus et omoplates écartées.", "Garder la poitrine collée à l'appui.", 'Chest-Supported Dumbbell Row ; Lat Pulldown'],
  ['Assisted Pull-up', 'Machine Matrix Aura (Assisted Chin / Dip)', 'Dos', 120, 'Confirmé', 'Genoux sur le plateau, buste droit, monte en tirant les coudes vers les hanches.', 'Aucun', 'Lat Pulldown'],
  ['Assisted Dip', 'Machine Matrix Aura (Assisted Chin / Dip)', 'Triceps', 90, 'Probable', "Buste droit, descends jusqu'à environ 90° aux coudes, sans douleur à l'épaule.", 'Aucun', 'Triceps Press ; Dumbbell Overhead Triceps Extension'],
  ['Leg Press', 'Machine Matrix Aura (réf. G3-S70)', 'Quadriceps', 120, 'Confirmé', "Dos et fessiers collés au dossier, poignées en main. Pieds à plat au milieu de la plateforme, écartés largeur d'épaules, pointes légèrement ouvertes. Genoux dans l'axe des pieds, sans rentrer vers l'intérieur. Descends en 2 s jusqu'à environ 90° aux genoux, et stop avant que le bassin décolle ou que le bas du dos s'arrondisse. Pousse avec tout le pied, sans verrouiller les genoux en haut.", "Si le bassin décolle en bas, réduis l'amplitude : c'est la flexion lombaire chargée à éviter.", 'Magnum 45-degree Leg Press ; Leg Extension'],
  ['Seated Calf Raise', 'Machine Matrix Magnum à charge libre (réf. MG-PL77)', 'Mollets', 60, 'Probable', "Assis, avant des pieds (sous les orteils) sur le bord du repose-pieds, talons dans le vide, pieds écartés largeur de hanches, pointes droites. Règle les boudins pour qu'ils appuient sur le bas des cuisses, juste au-dessus des genoux, genoux pliés à 90°. Monte un peu pour libérer la sécurité. Descends les talons le plus bas possible en 2 s et marque 1 à 2 s de pause en bas, en étirement. Monte sur la pointe des pieds le plus haut possible, sans rebond. Travaille surtout le soléaire, le muscle sous le mollet visible.", 'Aucun', 'Leg Press Calf Raise'],
  ['Leg Extension', 'Machine Matrix Aura (réf. G3-S71)', 'Quadriceps', 75, 'Confirmé', "Règle le dossier pour que l'arrière des genoux touche le bord du siège et que l'axe de rotation de la machine soit en face de tes genoux. Le boudin repose sur le bas des tibias, juste au-dessus des chevilles. Tiens les poignées, fessiers collés au siège. Tends les jambes en 1 s sans à-coup, marque un temps en haut, redescends en 2-3 s jusqu'à environ 90°.", 'Aucun', 'Leg Press'],
  ['Seated Leg Curl', 'Machine Matrix Aura', 'Ischio-jambiers', 75, 'Probable', "Règle le dossier pour que l'axe de rotation de la machine soit en face de tes genoux. Le boudin inférieur se place sous les mollets, juste au-dessus des talons. Le boudin supérieur bloque les cuisses juste au-dessus des genoux, bien serré. Buste légèrement penché en avant, poignées en main. Fléchis les jambes en 1 s le plus loin possible, redescends en 2-3 s jusqu'à jambes presque tendues.", 'Préférer cette version assise à la version allongée.', 'Prone Leg Curl'],
  ['Prone Leg Curl', 'Machine Matrix Aura', 'Ischio-jambiers', 75, 'Probable', 'Bassin plaqué sur le banc, sans cambrer.', 'Risque de cambrure : charge modérée.', 'Seated Leg Curl'],
  ['Hip Adductor', 'Machine Matrix Aura', 'Adducteurs', 75, 'Confirmé', 'Dos au dossier, amplitude confortable, contrôle le retour.', 'Aucun', 'Aucune'],
  ['Biceps Curl', 'Machine Matrix Aura', 'Biceps', 75, 'Probable', 'Coudes calés sur le pupitre. Contrôle la descente.', 'Aucun', 'Seated Dumbbell Curl ; Incline Dumbbell Curl'],
  ['Triceps Press', 'Machine Matrix Aura', 'Triceps', 75, 'Probable', "Règle le siège pour que les poignées soient à hauteur du bas de la poitrine, coudes fléchis à environ 90° au départ. Dos collé au dossier, ceinture ou cuisses bloquées si la machine le permet. Prise neutre ou paumes vers le bas, poignets droits. Coudes serrés le long du corps et fixes : pousse vers le bas uniquement en tendant les avant-bras, sans hausser les épaules ni pencher le buste. Remonte en 2 s.", 'Aucun', 'Assisted Dip ; Dumbbell Lying Triceps Extension'],
  ['Abdominal Crunch', 'Machine Matrix Aura (réf. G3-S51)', 'Abdominaux', 60, 'Confirmé', "Mouvement d'enroulement du tronc.", 'À ÉVITER : flexion lombaire répétée et chargée. Remplacer par les McGill Big 3 en échauffement.', 'Aucune'],
  ['Magnum 45-degree Leg Press', 'Machine Magnum à charge libre', 'Quadriceps', 120, 'Probable', 'Mêmes consignes que le Leg Press.', "Même règle d'amplitude que le Leg Press.", 'Leg Press'],
  ['Hack Squat', 'Machine Matrix à charge libre', 'Quadriceps', 120, 'Probable', 'Dos plaqué, butée haute.', "À ÉVITER pour l'instant : charge axiale par les épaulières. Seulement sur avis du kiné.", 'Leg Press'],
  ['Hip Thrust', 'Machine Matrix', 'Fessiers', 90, 'Probable', "Fin d'amplitude contrôlée, sans cambrer.", "À ÉVITER pour l'instant : risque d'hyperextension lombaire. Seulement sur avis du kiné.", 'Leg Press'],
  ['Lying Chest Press', 'Machine Matrix à charge libre (banc couché guidé, sans barre libre)', 'Pectoraux', 120, 'Confirmé', "Règle le banc pour que les poignées soient à hauteur du milieu de la poitrine (ligne des tétons). Allongé, tête, omoplates et fessiers en contact avec le banc, pieds à plat au sol. Prise un peu plus large que les épaules, paumes vers les pieds, poignets droits dans l'axe des avant-bras. Coudes à environ 45-60° du buste (pas à 90°), juste sous la ligne des épaules. Descends en 2 s jusqu'à l'étirement de la poitrine, pousse sans verrouiller les coudes.", 'Cambrure naturelle uniquement, sans pont. Pieds sur le banc si les lombaires tirent.', 'Chest Press ; Dumbbell Bench Press'],
  ['Smith Machine Bench Press', 'Smith Machine', 'Pectoraux', 120, 'Probable', 'Dos plat sur le banc, cambrure naturelle sans pont.', 'Aucun', 'Chest Press'],
  ['Smith Machine Incline Press', 'Smith Machine', 'Pectoraux', 120, 'Probable', 'Banc à environ 30°, fessiers et omoplates sur le banc.', 'Aucun', 'Incline Dumbbell Press'],
  ['Smith Machine Seated Shoulder Press', 'Smith Machine', 'Épaules', 120, 'Probable', 'Banc à dossier vertical, dos plaqué.', 'Ne jamais décoller le bas du dos.', 'Shoulder Press'],
  ['Smith Machine Squat', 'Smith Machine', 'Quadriceps', 120, 'Probable', 'Aucune.', 'À ÉVITER : charge axiale lourde sur les disques.', 'Leg Press'],
  // Haltères
  ['Dumbbell Bench Press', 'Haltères + banc plat', 'Pectoraux', 120, 'Confirmé', 'Cambrure naturelle uniquement, sans pont. Pieds sur le banc si les lombaires tirent.', 'Pose et reprends les haltères assis, genoux d\'abord.', 'Chest Press ; Smith Machine Bench Press'],
  ['Incline Dumbbell Press', 'Haltères + banc incliné à 30°', 'Pectoraux', 120, 'Confirmé', "Banc incliné à 30° (deux crans au-dessus du plat, pas plus de 45°). Tête, omoplates et fessiers contre le banc, pieds à plat. Haltères au-dessus du haut de la poitrine, paumes vers les pieds. Descends en 2 s jusqu'à ce que les haltères arrivent au niveau des épaules, coudes à environ 45-60° du buste et sous les poignets. Remonte en rapprochant légèrement les haltères, sans les entrechoquer.", "Pose et reprends les haltères assis, genoux d'abord, sans te pencher en avant.", 'Smith Machine Incline Press ; Chest Press siège abaissé'],
  ['Incline Dumbbell Fly', 'Haltères + banc incliné à 30°', 'Pectoraux', 75, 'Confirmé', "Coudes légèrement fléchis, descends jusqu'à l'étirement sans douleur à l'épaule.", 'Aucun', 'Pec Fly'],
  ['Dumbbell Fly', 'Haltères + banc plat', 'Pectoraux', 75, 'Confirmé', 'Amplitude contrôlée, coudes légèrement fléchis.', 'Aucun', 'Pec Fly'],
  ['Dumbbell Lateral Raise', 'Haltères, assis sur banc avec dossier', 'Épaules', 75, 'Confirmé', "Assis sur un banc, dossier vertical, dos collé. Haltères le long du corps, paumes vers le corps, coudes légèrement fléchis. Monte les bras sur les côtés en menant avec les coudes, jusqu'à hauteur des épaules, pas plus haut. Les coudes restent au niveau des poignets ou légèrement au-dessus. Pas d'élan, pas de haussement d'épaules. Redescends en 2-3 s.", "Assis et dos soutenu pour supprimer l'élan lombaire.", 'Lateral Raise sur buste en appui sur banc incliné'],
  ['Seated Dumbbell Shoulder Press', 'Haltères, banc à dossier vertical', 'Épaules', 120, 'Confirmé', 'Dos plaqué au dossier.', 'Ne jamais décoller le bas du dos.', 'Shoulder Press'],
  ['Chest-Supported Dumbbell Rear Delt Fly', 'Haltères, poitrine sur banc incliné', 'Épaules', 60, 'Confirmé', 'Poitrine sur le banc, ouvre les bras sans hausser les épaules.', 'Aucun', 'Rear Delt Fly'],
  ['Chest-Supported Dumbbell Row', 'Haltères, poitrine sur banc incliné', 'Dos', 90, 'Confirmé', 'Poitrine sur le banc, tire les coudes vers les hanches.', 'Aucun', 'Seated Row'],
  ['Incline Dumbbell Curl', 'Haltères, assis sur banc incliné', 'Biceps', 75, 'Confirmé', "Dossier du banc à environ 60° par rapport au sol (incliné de 30° en arrière). Dos et tête collés au dossier, bras pendants à la verticale, légèrement derrière le buste. Paumes vers l'avant. Coudes immobiles et pointés vers le sol. Monte sans avancer les coudes, redescends en 2-3 s jusqu'à bras complètement tendus pour garder l'étirement. Charge plus légère qu'au curl assis.", 'Aucun', 'Biceps Curl ; Seated Dumbbell Curl'],
  ['Seated Dumbbell Curl', 'Haltères, assis sur banc avec dossier', 'Biceps', 75, 'Confirmé', "Assis sur un banc, dossier vertical, dos et tête collés. Haltères bras tendus le long du corps, paumes vers l'avant. Coudes collés aux flancs et fixes : ils ne doivent pas avancer. Monte jusqu'à ce que les avant-bras soient presque verticaux, serre les biceps, redescends en 2-3 s jusqu'à bras tendus. Aucun balancement.", 'Aucun', 'Biceps Curl'],
  ['Seated Dumbbell Hammer Curl', 'Haltères, assis sur banc avec dossier', 'Biceps', 75, 'Confirmé', "Assis sur un banc, dossier vertical, dos collé. Haltères le long du corps, paumes face à face (prise marteau), qu'elles gardent toute la série. Coudes collés aux flancs et fixes. Monte jusqu'à ce que les avant-bras soient presque verticaux, redescends en 2-3 s jusqu'à bras tendus. Travaille surtout le brachial et l'avant-bras.", 'Aucun', 'Biceps Curl ; Seated Dumbbell Curl'],
  ['Dumbbell Overhead Triceps Extension', 'Haltère, assis sur banc à dossier vertical', 'Triceps', 75, 'Confirmé', "Dos plaqué, un haltère tenu à deux mains, descends derrière la tête jusqu'à l'étirement.", 'Côtes basses, pas de cambrure.', 'Triceps Press ; Dumbbell Lying Triceps Extension'],
  ['Dumbbell Lying Triceps Extension', 'Haltères + banc plat', 'Triceps', 75, 'Confirmé', "Allongé sur un banc plat, pieds au sol. Haltères bras tendus au-dessus des épaules, paumes face à face (prise neutre). Bras légèrement inclinés vers la tête. Garde les bras fixes et les coudes serrés, pointés vers le plafond : seuls les avant-bras bougent. Descends en 2-3 s jusqu'à ce que les haltères arrivent à côté des tempes, puis tends les bras sans verrouiller.", 'Aucun', 'Dumbbell Overhead Triceps Extension ; Triceps Press'],
]

// Photos : matrixfitness.com n'étant pas accessible lors de la construction, photos équivalentes
// libres de droits issues de Wikimedia Commons (affichées par leur URL, non copiées dans le dépôt).
/** Vidéos : MuscleWiki quand une page existe, sinon une recherche YouTube. */
export const VIDEOS: Record<string, string> = {
  "Chest Press": "https://musclewiki.com/exercise/machine-chest-press",
  "Pec Fly": "https://musclewiki.com/exercise/machine-pec-fly",
  "Rear Delt Fly": "https://musclewiki.com/exercise/machine-reverse-fly",
  "Shoulder Press": "https://musclewiki.com/exercise/machine-overhand-overhead-press",
  "Lat Pulldown": "https://musclewiki.com/exercise/machine-pulldown",
  "Seated Row": "https://musclewiki.com/exercise/machine-seated-cable-row",
  "Leg Press": "https://musclewiki.com/exercise/machine-horizontal-leg-press",
  "Seated Calf Raise": "https://www.youtube.com/results?search_query=seated+calf+raise+machine+how+to",
  "Leg Extension": "https://musclewiki.com/exercise/machine-leg-extension",
  "Seated Leg Curl": "https://musclewiki.com/exercise/machine-seated-leg-curl",
  "Hip Adductor": "https://musclewiki.com/exercise/machine-hip-adduction",
  "Biceps Curl": "https://musclewiki.com/exercise/machine-bicep-curl",
  "Abdominal Crunch": "https://musclewiki.com/exercise/machine-crunch",
  "Hack Squat": "https://musclewiki.com/exercise/machine-hack-squat",
  "Hip Thrust": "https://musclewiki.com/exercise/machine-hip-thrust",
  "Smith Machine Bench Press": "https://musclewiki.com/exercise/smith-machine-bench-press",
  "Incline Dumbbell Press": "https://musclewiki.com/exercise/dumbbell-incline-bench-press",
  "Incline Dumbbell Fly": "https://musclewiki.com/exercise/dumbbell-incline-chest-fly",
  "Dumbbell Fly": "https://musclewiki.com/exercise/dumbbell-chest-fly",
  "Dumbbell Lateral Raise": "https://musclewiki.com/exercise/dumbbell-lateral-raise",
  "Seated Dumbbell Shoulder Press": "https://musclewiki.com/exercise/dumbbell-seated-overhead-press",
  "Incline Dumbbell Curl": "https://musclewiki.com/exercise/dumbbell-incline-curl",
  "Seated Dumbbell Curl": "https://musclewiki.com/exercise/dumbbell-seated-curl",
  "Seated Dumbbell Hammer Curl": "https://musclewiki.com/exercise/dumbbell-seated-hammer-curl",
  "Dumbbell Overhead Triceps Extension": "https://musclewiki.com/exercise/dumbbell-seated-overhead-tricep-extension",
  "Dumbbell Lying Triceps Extension": "https://musclewiki.com/exercise/dumbbell-skullcrusher",
  "Assisted Pull-up": "https://www.youtube.com/results?search_query=assisted+pull+up+machine+how+to",
  "Assisted Dip": "https://www.youtube.com/results?search_query=assisted+dip+machine+how+to",
  "Prone Leg Curl": "https://www.youtube.com/results?search_query=lying+leg+curl+machine+how+to",
  "Triceps Press": "https://www.youtube.com/results?search_query=seated+triceps+press+machine+how+to",
  "Magnum 45-degree Leg Press": "https://www.youtube.com/results?search_query=45+degree+leg+press+how+to",
  "Lying Chest Press": "https://www.youtube.com/results?search_query=plate+loaded+supine+bench+press+machine+how+to",
  "Smith Machine Incline Press": "https://www.youtube.com/results?search_query=smith+machine+incline+bench+press+how+to",
  "Smith Machine Seated Shoulder Press": "https://www.youtube.com/results?search_query=smith+machine+seated+shoulder+press+how+to",
  "Smith Machine Squat": "https://www.youtube.com/results?search_query=smith+machine+squat+how+to",
  "Dumbbell Bench Press": "https://www.youtube.com/results?search_query=dumbbell+bench+press+how+to",
  "Chest-Supported Dumbbell Rear Delt Fly": "https://www.youtube.com/results?search_query=chest+supported+dumbbell+rear+delt+fly+how+to",
  "Chest-Supported Dumbbell Row": "https://www.youtube.com/results?search_query=chest+supported+dumbbell+row+how+to",
}

export const OFFICIAL_PHOTOS: Record<string, string> = {
  "Chest Press": "https://assets.jhtbrand.co/files/product/b7851d721fff5d030a6d82fdf0629a284ae5a9a5/",
  "Pec Fly": "https://assets.jhtbrand.co/files/product/f5e0e2b2c471c8da5721788764b33757ca2a72fa/",
  "Rear Delt Fly": "https://assets.jhtbrand.co/files/product/b3ca5cd68a8c83f426b3ff741dc55bcc85999a66/",
  "Shoulder Press": "https://assets.jhtbrand.co/files/product/d87fdcc182e3fb569c969b36a956c3f8f912b1b3/",
  "Lat Pulldown": "https://assets.jhtbrand.co/files/product/a31b774d6107720f926047f05edec04edb470d09/",
  "Leg Press": "https://assets.jhtbrand.co/files/product/9051c73da092604e62d75966c281c425455fcc41/",
  "Seated Calf Raise": "https://assets.jhtbrand.co/files/product/8ef661299d4fb8d1df9a24e3434fb8de7c2a386e/",
  "Leg Extension": "https://assets.jhtbrand.co/files/product/f66adfd5b04f7a821581096d8943532404244565/",
  "Seated Leg Curl": "https://assets.jhtbrand.co/files/product/4663d310bc0b610fbf8d8fb88c5c38329441f19d/",
  "Prone Leg Curl": "https://assets.jhtbrand.co/files/product/006a074d29fa75e1d06c5a01f369e6b1bf1cfc43/",
  "Biceps Curl": "https://assets.jhtbrand.co/files/product/e742bda51e9e5c6784888ae1068783bdb36c4444/",
  "Abdominal Crunch": "https://assets.jhtbrand.co/files/product/18cc939b95aa1f7b390f22f5611b3cad78a4afc9/",
  "Magnum 45-degree Leg Press": "https://assets.jhtbrand.co/files/product/b6db815a9eedc484f395ea7ce1db9dd8c571e92e/",
  "Hack Squat": "https://assets.jhtbrand.co/files/product/44b9806910273f613af4072dd6de47ecd313480e/",
  "Smith Machine Bench Press": "https://assets.jhtbrand.co/files/product/d541eb5a3aeb4364e60163091a65adc5ce0dcfd3/",
  "Smith Machine Incline Press": "https://assets.jhtbrand.co/files/product/d541eb5a3aeb4364e60163091a65adc5ce0dcfd3/",
  "Smith Machine Seated Shoulder Press": "https://assets.jhtbrand.co/files/product/d541eb5a3aeb4364e60163091a65adc5ce0dcfd3/",
  "Smith Machine Squat": "https://assets.jhtbrand.co/files/product/d541eb5a3aeb4364e60163091a65adc5ce0dcfd3/",
  "Dumbbell Bench Press": "https://commons.wikimedia.org/wiki/Special:FilePath/Dumbbell-bench-press-1.png?width=800",
  "Incline Dumbbell Press": "https://commons.wikimedia.org/wiki/Special:FilePath/Dumbbell-bench-press-1.png?width=800",
  "Incline Dumbbell Fly": "https://commons.wikimedia.org/wiki/Special:FilePath/Dumbbell-flys-1.png?width=800",
  "Dumbbell Fly": "https://commons.wikimedia.org/wiki/Special:FilePath/Dumbbell-flys-1.png?width=800",
  "Dumbbell Lateral Raise": "https://commons.wikimedia.org/wiki/Special:FilePath/Dumbbell-lateral-raises-1.png?width=800",
  "Seated Dumbbell Shoulder Press": "https://commons.wikimedia.org/wiki/Special:FilePath/Dumbbell-shoulder-press-1.png?width=800",
  "Chest-Supported Dumbbell Rear Delt Fly": "https://commons.wikimedia.org/wiki/Special:FilePath/Lying-rear-lateral-raise-1.png?width=800",
  "Incline Dumbbell Curl": "https://commons.wikimedia.org/wiki/Special:FilePath/Biceps-curl-1.png?width=800",
  "Seated Dumbbell Curl": "https://commons.wikimedia.org/wiki/Special:FilePath/Biceps-curl-1.png?width=800",
  "Seated Dumbbell Hammer Curl": "https://commons.wikimedia.org/wiki/Special:FilePath/Bicep-hammer-curl-1.png?width=800",
  "Dumbbell Overhead Triceps Extension": "https://commons.wikimedia.org/wiki/Special:FilePath/Seated-overhead-triceps-extension-1.gif?width=800",
  "Seated Row": "https://assets.jhtbrand.co/files/product/617ea4b9339f1319abc366b4534d9caff9232b1c/",
  "Assisted Pull-up": "https://assets.jhtbrand.co/files/product/0c2ef8e6ca07d0da8cee90ca3557e293c19996e3/",
  "Assisted Dip": "https://assets.jhtbrand.co/files/product/0c2ef8e6ca07d0da8cee90ca3557e293c19996e3/",
  "Hip Adductor": "https://assets.jhtbrand.co/files/product/f0c0930d191d43d467624b052a26f1304cb35a1a/",
  "Triceps Press": "https://assets.jhtbrand.co/files/product/f16b7a5a86c5294945f32dcc9b9dd4d75b98837d/",
  "Hip Thrust": "https://assets.jhtbrand.co/files/product/7009f01e67a38682b80793e4a115254c9a852db2/",
  "Lying Chest Press": "https://assets.jhtbrand.co/files/product/deb8fa9814eb6d30df7da5ee2c0b67e0b53dc5d0/",
}

export const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export function seedExercises(): Exercise[] {
  return ROWS.map(([name, equipment, muscle, rest, status, technique, lumbar, alternatives]) => ({
    id: slug(name),
    name,
    equipment,
    muscle,
    rest,
    status: status.startsWith('Confirmé') ? 'Confirmé' : 'Probable',
    technique,
    lumbar: lumbar === 'Aucun' ? '' : lumbar,
    alternatives: alternatives === 'Aucune' ? [] : alternatives.split(' ; '),
    officialPhoto: OFFICIAL_PHOTOS[name] ?? '',
    video: VIDEOS[name] ?? '',
    myPhoto: '',
    settingsNote: '',
    archived: false,
  }))
}

type Line = [name: string, sets: number, reps: string, rir: string, note?: string]
const SEANCES: [name: string, title: string, lines: Line[]][] = [
  ['Séance 1', 'Pecs, épaules, triceps, jambes', [
    ['Lying Chest Press', 4, '8-10', '1-2'],
    ['Incline Dumbbell Press', 3, '8-10', '1-2'],
    ['Shoulder Press', 3, '8-10', '1-2', "Arrête la série si l'épaule fait mal"],
    ['Pec Fly', 2, '10-12', '0-1'],
    ['Dumbbell Lateral Raise', 2, '12-15', '0-1', 'Léger, sans dépasser la hauteur des épaules'],
    ['Dumbbell Lying Triceps Extension', 3, '10-12', '0-1'],
    ['Leg Extension', 2, '10-12', '0-1'],
    ['Leg Press', 2, '8-10', '1-2', 'Stop avant que le bassin décolle'],
  ]],
  ['Séance 2', 'Dos, biceps, ischios', [
    ['Lat Pulldown', 4, '8-10', '1-2', "Prise un peu plus large que les épaules, paumes vers l'avant"],
    ['Seated Row', 4, '8-10', '1-2', 'Poignées verticales, paumes face à face'],
    ['Rear Delt Fly', 2, '12-15', '0-1'],
    ['Seated Dumbbell Curl', 3, '10-12', '0-1', 'Assis, dos contre le dossier, sans balancer'],
    ['Incline Dumbbell Curl', 2, '10-12', '0-1'],
    ['Seated Leg Curl', 2, '10-12', '0-1'],
  ]],
  ['Séance 3', 'Complète, plus légère', [
    ['Lying Chest Press', 4, '8-10', '1-2', "En alternance avec l'exercice suivant"],
    ['Lat Pulldown', 3, '8-10', '1-2', "Poignées serrées, paumes face à face, en alternance avec l'exercice précédent"],
    ['Seated Dumbbell Hammer Curl', 2, '10-12', '0-1', "En alternance avec l'exercice suivant"],
    ['Triceps Press', 2, '10-12', '0-1', "En alternance avec l'exercice précédent"],
    ['Leg Extension', 2, '10-12', '0-1'],
    ['Leg Press', 2, '8-10', '1-2', 'Stop avant que le bassin décolle'],
    ['Seated Leg Curl', 2, '10-12', '0-1'],
  ]],
]

export function seedSeances(): Seance[] {
  return SEANCES.map(([name, title, lines], i) => ({
    id: slug(name),
    name,
    title,
    order: i,
    items: lines.map(([ex, sets, reps, rir, note]) => {
      const [a, b] = reps.split('-').map(Number)
      return { exerciseId: slug(ex), sets, repsMin: a, repsMax: b, rir, note: note ?? '' }
    }),
  }))
}
