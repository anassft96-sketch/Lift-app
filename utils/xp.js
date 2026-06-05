export const LEVELS = [
  { level: 1, name: 'Rookie', minXP: 0, color: '#888' },
  { level: 2, name: 'Warrior', minXP: 100, color: '#4ECDC4' },
  { level: 3, name: 'Fighter', minXP: 250, color: '#3B82F6' },
  { level: 4, name: 'Champion', minXP: 500, color: '#A855F7' },
  { level: 5, name: 'Legend', minXP: 1000, color: '#F59E0B' },
  { level: 6, name: 'BEAST', minXP: 2000, color: '#FF6B35' },
];

export function getLevelInfo(xp) {
  let current = LEVELS[0];
  let next = LEVELS[1];

  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (xp >= LEVELS[i].minXP) {
      current = LEVELS[i];
      next = LEVELS[i + 1] || null;
      break;
    }
  }

  const progress = next
    ? (xp - current.minXP) / (next.minXP - current.minXP)
    : 1;
  const xpToNext = next ? next.minXP - xp : 0;

  return { current, next, progress, xpToNext };
}
