// Données initiales (catalogue et séances fixes), chargées uniquement au premier lancement
// quand le dépôt muscu-data est vide. Textes repris mot pour mot du cahier des charges.
import type { Exercise, Muscle, Seance } from './types'

type Row = [name: string, equipment: string, muscle: Muscle, rest: number, status: string, technique: string, lumbar: string, alternatives: string]

const ROWS: Row[] = [
  // Machines
  ['Chest Press', 'Machine Matrix Aura (réf. G3-S13)', 'Pectoraux', 120, 'Confirmé', 'Poignées à mi-poitrine, dos et tête collés au dossier, pieds à plat. Pousse le siège avec ton dos.', 'Aucun', 'Dumbbell Bench Press ; Smith Machine Bench Press'],
  ['Pec Fly', 'Machine Matrix Aura (Pec Fly / Rear Delt)', 'Pectoraux', 90, 'Confirmé', "Dos au dossier, coudes légèrement fléchis. Cherche l'étirement en position ouverte sans cambrer.", 'Aucun', 'Dumbbell Fly ; Incline Dumbbell Fly'],
  ['Rear Delt Fly', 'Machine Matrix Aura (Pec Fly / Rear Delt, en position inversée)', 'Épaules', 60, 'Probable', 'Poitrine contre le dossier, bras presque tendus. Ouvre sans hausser les épaules.', 'Aucun', 'Chest-Supported Dumbbell Rear Delt Fly'],
  ['Shoulder Press', 'Machine Matrix Aura (réf. G3-S20)', 'Épaules', 120, 'Confirmé', 'Assis, dos entièrement collé au dossier. Si tu cambres pour finir la répétition, la série est terminée.', 'Ne jamais décoller le bas du dos du dossier.', 'Seated Dumbbell Shoulder Press ; Smith Machine Seated Shoulder Press'],
  ['Lat Pulldown', 'Machine Matrix Aura (réf. G3-S30)', 'Dos', 120, 'Confirmé', "Cuisses bloquées sous les boudins, très légère inclinaison du buste. Pas d'élan, tire avec les coudes.", "Pas d'élan avec le buste.", 'Assisted Pull-up ; Chest-Supported Dumbbell Row'],
  ['Seated Row', 'Machine Matrix Aura', 'Dos', 120, 'Confirmé', "Poitrine contre l'appui pectoral. Tire vers le nombril, sans arrondir ni cambrer.", "Garder la poitrine collée à l'appui.", 'Chest-Supported Dumbbell Row ; Lat Pulldown'],
  ['Assisted Pull-up', 'Machine Matrix Aura (Assisted Chin / Dip)', 'Dos', 120, 'Confirmé', 'Genoux sur le plateau, buste droit, monte en tirant les coudes vers les hanches.', 'Aucun', 'Lat Pulldown'],
  ['Assisted Dip', 'Machine Matrix Aura (Assisted Chin / Dip)', 'Triceps', 90, 'Probable', "Buste droit, descends jusqu'à environ 90° aux coudes, sans douleur à l'épaule.", 'Aucun', 'Triceps Press ; Dumbbell Overhead Triceps Extension'],
  ['Leg Press', 'Machine Matrix Aura (réf. G3-S70)', 'Quadriceps', 120, 'Confirmé', 'Bas du dos plaqué. Descends seulement tant que le bassin ne décolle pas du siège. Pas de verrouillage des genoux.', "Si le bassin décolle en bas, réduis l'amplitude : c'est la flexion lombaire chargée à éviter.", 'Magnum 45-degree Leg Press ; Leg Extension'],
  ['Leg Extension', 'Machine Matrix Aura (réf. G3-S71)', 'Quadriceps', 75, 'Confirmé', 'Dos au dossier, mains sur les poignées. Contrôle la descente.', 'Aucun', 'Leg Press'],
  ['Seated Leg Curl', 'Machine Matrix Aura', 'Ischio-jambiers', 75, 'Probable', 'Bassin calé contre le dossier, boudin sur les cuisses.', 'Préférer cette version assise à la version allongée.', 'Prone Leg Curl'],
  ['Prone Leg Curl', 'Machine Matrix Aura', 'Ischio-jambiers', 75, 'Probable', 'Bassin plaqué sur le banc, sans cambrer.', 'Risque de cambrure : charge modérée.', 'Seated Leg Curl'],
  ['Hip Adductor', 'Machine Matrix Aura', 'Adducteurs', 75, 'Confirmé', 'Dos au dossier, amplitude confortable, contrôle le retour.', 'Aucun', 'Aucune'],
  ['Biceps Curl', 'Machine Matrix Aura', 'Biceps', 75, 'Probable', 'Coudes calés sur le pupitre. Contrôle la descente.', 'Aucun', 'Seated Dumbbell Curl ; Incline Dumbbell Curl'],
  ['Triceps Press', 'Machine Matrix Aura', 'Triceps', 75, 'Probable', 'Dos au dossier, coudes près du corps, pousse vers le bas sans hausser les épaules.', 'Aucun', 'Assisted Dip ; Dumbbell Lying Triceps Extension'],
  ['Abdominal Crunch', 'Machine Matrix Aura (réf. G3-S51)', 'Abdominaux', 60, 'Confirmé', "Mouvement d'enroulement du tronc.", 'À ÉVITER : flexion lombaire répétée et chargée. Remplacer par les McGill Big 3 en échauffement.', 'Aucune'],
  ['Magnum 45-degree Leg Press', 'Machine Magnum à charge libre', 'Quadriceps', 120, 'Probable', 'Mêmes consignes que le Leg Press.', "Même règle d'amplitude que le Leg Press.", 'Leg Press'],
  ['Hack Squat', 'Machine Matrix à charge libre', 'Quadriceps', 120, 'Probable', 'Dos plaqué, butée haute.', "À ÉVITER pour l'instant : charge axiale par les épaulières. Seulement sur avis du kiné.", 'Leg Press'],
  ['Hip Thrust', 'Machine Matrix', 'Fessiers', 90, 'Probable', "Fin d'amplitude contrôlée, sans cambrer.", "À ÉVITER pour l'instant : risque d'hyperextension lombaire. Seulement sur avis du kiné.", 'Leg Press'],
  ['Lying Chest Press', 'Machine Matrix à charge libre (banc couché guidé, sans barre libre)', 'Pectoraux', 120, 'Confirmé', 'Allongé, omoplates serrées, pieds au sol. Poignées à mi-poitrine, descends en contrôle jusqu\'à l\'étirement sans décoller les fessiers.', 'Cambrure naturelle uniquement, sans pont. Pieds sur le banc si les lombaires tirent.', 'Chest Press ; Dumbbell Bench Press'],
  ['Smith Machine Bench Press', 'Smith Machine', 'Pectoraux', 120, 'Probable', 'Dos plat sur le banc, cambrure naturelle sans pont.', 'Aucun', 'Chest Press'],
  ['Smith Machine Incline Press', 'Smith Machine', 'Pectoraux', 120, 'Probable', 'Banc à environ 30°, fessiers et omoplates sur le banc.', 'Aucun', 'Incline Dumbbell Press'],
  ['Smith Machine Seated Shoulder Press', 'Smith Machine', 'Épaules', 120, 'Probable', 'Banc à dossier vertical, dos plaqué.', 'Ne jamais décoller le bas du dos.', 'Shoulder Press'],
  ['Smith Machine Squat', 'Smith Machine', 'Quadriceps', 120, 'Probable', 'Aucune.', 'À ÉVITER : charge axiale lourde sur les disques.', 'Leg Press'],
  // Haltères
  ['Dumbbell Bench Press', 'Haltères + banc plat', 'Pectoraux', 120, 'Confirmé', 'Cambrure naturelle uniquement, sans pont. Pieds sur le banc si les lombaires tirent.', 'Pose et reprends les haltères assis, genoux d\'abord.', 'Chest Press ; Smith Machine Bench Press'],
  ['Incline Dumbbell Press', 'Haltères + banc incliné à 30°', 'Pectoraux', 120, 'Confirmé', 'Pieds au sol, fessiers et omoplates sur le banc.', "Pose et reprends les haltères assis, genoux d'abord, sans te pencher en avant.", 'Smith Machine Incline Press ; Chest Press siège abaissé'],
  ['Incline Dumbbell Fly', 'Haltères + banc incliné à 30°', 'Pectoraux', 75, 'Confirmé', "Coudes légèrement fléchis, descends jusqu'à l'étirement sans douleur à l'épaule.", 'Aucun', 'Pec Fly'],
  ['Dumbbell Fly', 'Haltères + banc plat', 'Pectoraux', 75, 'Confirmé', 'Amplitude contrôlée, coudes légèrement fléchis.', 'Aucun', 'Pec Fly'],
  ['Dumbbell Lateral Raise', 'Haltères, assis sur banc avec dossier', 'Épaules', 75, 'Confirmé', "Assis dos soutenu. Monte jusqu'à l'horizontale, coudes légèrement fléchis. Sur la dernière série, demi-répétitions basses possibles jusqu'à l'échec.", "Assis et dos soutenu pour supprimer l'élan lombaire.", 'Lateral Raise sur buste en appui sur banc incliné'],
  ['Seated Dumbbell Shoulder Press', 'Haltères, banc à dossier vertical', 'Épaules', 120, 'Confirmé', 'Dos plaqué au dossier.', 'Ne jamais décoller le bas du dos.', 'Shoulder Press'],
  ['Chest-Supported Dumbbell Rear Delt Fly', 'Haltères, poitrine sur banc incliné', 'Épaules', 60, 'Confirmé', 'Poitrine sur le banc, ouvre les bras sans hausser les épaules.', 'Aucun', 'Rear Delt Fly'],
  ['Chest-Supported Dumbbell Row', 'Haltères, poitrine sur banc incliné', 'Dos', 90, 'Confirmé', 'Poitrine sur le banc, tire les coudes vers les hanches.', 'Aucun', 'Seated Row'],
  ['Incline Dumbbell Curl', 'Haltères, assis sur banc incliné', 'Biceps', 75, 'Confirmé', 'Dos entièrement sur le banc, biceps en étirement en bas.', 'Aucun', 'Biceps Curl ; Seated Dumbbell Curl'],
  ['Seated Dumbbell Curl', 'Haltères, assis sur banc avec dossier', 'Biceps', 75, 'Confirmé', 'Dos au dossier, coudes fixes, sans balancer.', 'Aucun', 'Biceps Curl'],
  ['Seated Dumbbell Hammer Curl', 'Haltères, assis sur banc avec dossier', 'Biceps', 75, 'Confirmé', 'Prise neutre, coudes fixes.', 'Aucun', 'Biceps Curl ; Seated Dumbbell Curl'],
  ['Dumbbell Overhead Triceps Extension', 'Haltère, assis sur banc à dossier vertical', 'Triceps', 75, 'Confirmé', "Dos plaqué, un haltère tenu à deux mains, descends derrière la tête jusqu'à l'étirement.", 'Côtes basses, pas de cambrure.', 'Triceps Press ; Dumbbell Lying Triceps Extension'],
  ['Dumbbell Lying Triceps Extension', 'Haltères + banc plat', 'Triceps', 75, 'Confirmé', 'Allongé, coudes orientés légèrement vers l\'arrière, descends les haltères près de la tête.', 'Aucun', 'Dumbbell Overhead Triceps Extension ; Triceps Press'],
]

// Photos : matrixfitness.com n'étant pas accessible lors de la construction, photos équivalentes
// libres de droits issues de Wikimedia Commons (affichées par leur URL, non copiées dans le dépôt).
export const OFFICIAL_PHOTOS: Record<string, string> = {
  "Chest Press": "https://commons.wikimedia.org/wiki/Special:FilePath/Girl_doing_chest_press_machine_exercise.jpg?width=800",
  "Pec Fly": "https://commons.wikimedia.org/wiki/Special:FilePath/Pec_deck_Fly.jpg?width=800",
  "Rear Delt Fly": "https://commons.wikimedia.org/wiki/Special:FilePath/Lying-rear-lateral-raise-1.png?width=800",
  "Shoulder Press": "https://commons.wikimedia.org/wiki/Special:FilePath/Dumbbell-shoulder-press-1.png?width=800",
  "Lat Pulldown": "https://commons.wikimedia.org/wiki/Special:FilePath/Lat_Pull_down_Machine.jpg?width=800",
  "Leg Press": "https://commons.wikimedia.org/wiki/Special:FilePath/Leg_press_machine.jpg?width=800",
  "Leg Extension": "https://commons.wikimedia.org/wiki/Special:FilePath/LegExtensionMachineExercise.JPG?width=800",
  "Seated Leg Curl": "https://commons.wikimedia.org/wiki/Special:FilePath/Seated-leg-curl-1.png?width=800",
  "Prone Leg Curl": "https://commons.wikimedia.org/wiki/Special:FilePath/LyingLegCurlMachineExercise.JPG?width=800",
  "Biceps Curl": "https://commons.wikimedia.org/wiki/Special:FilePath/Bicep_curl_machine.jpg?width=800",
  "Abdominal Crunch": "https://commons.wikimedia.org/wiki/Special:FilePath/Auto_crunch_machine.JPG?width=800",
  "Magnum 45-degree Leg Press": "https://commons.wikimedia.org/wiki/Special:FilePath/Leg_press_machine_loaded_with_plates.jpg?width=800",
  "Hack Squat": "https://commons.wikimedia.org/wiki/Special:FilePath/David_Jobson_%26_Ziggy_Chima%3B_machine_hack_squat.jpg?width=800",
  "Smith Machine Bench Press": "https://commons.wikimedia.org/wiki/Special:FilePath/SmithMachineBenchPress.JPG?width=800",
  "Smith Machine Incline Press": "https://commons.wikimedia.org/wiki/Special:FilePath/Smith_machine.GIF?width=800",
  "Smith Machine Seated Shoulder Press": "https://commons.wikimedia.org/wiki/Special:FilePath/Smith_machine.GIF?width=800",
  "Smith Machine Squat": "https://commons.wikimedia.org/wiki/Special:FilePath/%D0%9F%D1%80%D0%B8%D1%81%D0%B5%D0%B4%D0%B0%D0%BD%D0%B8%D1%8F_%D0%B2_%D1%82%D1%80%D0%B5%D0%BD%D0%B0%D0%B6%D0%B5%D1%80%D0%B5_%D0%A1%D0%BC%D0%B8%D1%82%D0%B0.jpg?width=800",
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
    myPhoto: '',
    settingsNote: '',
    archived: false,
  }))
}

type Line = [name: string, sets: number, reps: string, rir: string, note?: string]
const SEANCES: [name: string, title: string, lines: Line[]][] = [
  ['Séance 1', 'Pecs, dos, jambes, bras', [
    ['Lying Chest Press', 4, '6-10', '1-2'],
    ['Lat Pulldown', 3, '8-12', '1-2'],
    ['Leg Press', 3, '10-15', '2'],
    ['Dumbbell Lateral Raise', 4, '12-20', '0-1'],
    ['Pec Fly', 2, '10-15', '0-1'],
    ['Dumbbell Overhead Triceps Extension', 3, '10-15', '0-1', "Superset avec l'exercice suivant"],
    ['Biceps Curl', 3, '10-15', '0-1', "Superset avec l'exercice précédent"],
  ]],
  ['Séance 2', 'Pecs haut, épaules, dos, bras', [
    ['Incline Dumbbell Press', 4, '8-12', '1-2'],
    ['Seated Row', 3, '8-12', '1-2'],
    ['Shoulder Press', 3, '8-12', '1-2'],
    ['Seated Leg Curl', 2, '10-15', '1-2'],
    ['Pec Fly', 2, '10-15', '0-1'],
    ['Dumbbell Lateral Raise', 3, '12-20', '0-1'],
    ['Rear Delt Fly', 2, '12-20', '0-1'],
    ['Incline Dumbbell Curl', 3, '10-15', '0-1', "Superset avec l'exercice suivant"],
    ['Triceps Press', 3, '10-15', '0-1', "Superset avec l'exercice précédent"],
  ]],
  ['Séance 3', 'Pecs, jambes, épaules, bras', [
    ['Lying Chest Press', 4, '8-12', '1-2'],
    ['Lat Pulldown', 3, '10-12', '1-2', 'Prise serrée neutre ou supination'],
    ['Leg Press', 2, '12-15', '2', 'Pieds un peu plus bas'],
    ['Leg Extension', 3, '12-15', '0-1'],
    ['Seated Leg Curl', 2, '10-15', '1'],
    ['Dumbbell Lateral Raise', 4, '12-20', '0-1'],
    ['Incline Dumbbell Fly', 2, '12-15', '1'],
    ['Seated Dumbbell Hammer Curl', 3, '10-15', '0-1', "Superset avec l'exercice suivant"],
    ['Dumbbell Lying Triceps Extension', 3, '10-15', '0-1', "Superset avec l'exercice précédent"],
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
