export const PROGRAM = {
  'Jour 1': {
    label: 'PUSH',
    subtitle: 'Poitrine · Épaules · Triceps',
    color: '#FF6B35',
    emoji: '🔥',
    exercises: [
      { name: 'Développé couché haltères', sets: 3, reps: 12 },
      { name: 'Développé militaire haltères assis', sets: 3, reps: 12 },
      { name: 'Élévations latérales', sets: 3, reps: 15 },
      { name: 'Écartés haltères couché', sets: 3, reps: 15 },
      { name: 'Pushdowns poulie haute', sets: 3, reps: 15 },
      { name: 'Dips machine ou banc', sets: 3, reps: 12 },
    ],
  },
  'Jour 2': {
    label: 'PULL',
    subtitle: 'Dos · Biceps',
    color: '#4ECDC4',
    emoji: '💪',
    exercises: [
      { name: 'Tirage horizontal câble prise neutre', sets: 4, reps: 12 },
      { name: 'Lat pulldown prise large', sets: 4, reps: 12 },
      { name: 'Rowing haltère unilatéral', sets: 3, reps: 12 },
      { name: 'Face pull poulie', sets: 3, reps: 15 },
      { name: 'Curl haltères alternés', sets: 3, reps: 12 },
      { name: 'Curl marteau', sets: 3, reps: 12 },
    ],
  },
  'Jour 3': {
    label: 'FULL UPPER',
    subtitle: 'Volume léger · Gainage',
    color: '#A855F7',
    emoji: '⚡',
    exercises: [
      { name: 'Développé incliné haltères', sets: 3, reps: 15 },
      { name: 'Tirage horizontal prise serrée', sets: 3, reps: 15 },
      { name: 'Oiseau haltères', sets: 3, reps: 15 },
      { name: 'Planche', sets: 3, reps: '30s' },
      { name: 'Crunch', sets: 3, reps: 20 },
      { name: 'Gainage latéral', sets: 3, reps: '20s' },
      { name: 'Superman lombaires', sets: 3, reps: 15 },
    ],
  },
  'Jour 4': {
    label: 'CARDIO + CORE',
    subtitle: 'Membres inf. · Abdos',
    color: '#F59E0B',
    emoji: '🏃',
    exercises: [
      { name: 'Vélo elliptique ou couché', sets: 1, reps: '25min' },
      { name: 'Hip thrust haltère', sets: 4, reps: 15 },
      { name: 'Good morning haltères', sets: 3, reps: 15 },
      { name: 'Abduction machine', sets: 3, reps: 20 },
      { name: 'Mollets debout machine', sets: 4, reps: 20 },
      { name: 'Planche dynamique', sets: 3, reps: 10 },
      { name: 'Dead bug', sets: 3, reps: 10 },
      { name: 'Crunch obliques', sets: 3, reps: 15 },
    ],
  },
};

export const DAYS = Object.keys(PROGRAM);
