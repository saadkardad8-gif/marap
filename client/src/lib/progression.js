// Mirrors server/src/utils/progression.js
export const RANKS = [
  { key: 'rookie', min: 0 }, { key: 'underground', min: 500 }, { key: 'street-poet', min: 1500 },
  { key: 'headliner', min: 3500 }, { key: 'legend', min: 7000 }, { key: 'goat', min: 12000 },
];
export const levelFromXp = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
export const xpForLevel = (lvl) => 50 * (lvl - 1) ** 2;
export function rankInfo(xp = 0) {
  const idx = RANKS.findLastIndex((r) => xp >= r.min);
  const cur = RANKS[idx];
  const next = RANKS[idx + 1] || null;
  const progress = next ? (xp - cur.min) / (next.min - cur.min) : 1;
  return { key: cur.key, next, progress };
}
export function levelProgress(xp = 0) {
  const level = levelFromXp(xp);
  const a = xpForLevel(level), b = xpForLevel(level + 1);
  return { level, progress: (xp - a) / (b - a), toNext: b - xp };
}
export const ACHIEVEMENT_ICONS = {
  'first-blood': 'Swords', 'perfect-round': 'Target', 'on-fire': 'Flame', speedster: 'Zap', marathon: 'Footprints',
  encyclopedia: 'BookOpen', 'xp-1000': 'Star', 'xp-5000': 'Crown', 'daily-3': 'CalendarCheck', 'daily-7': 'CalendarHeart', challenger: 'Trophy',
};
export const ACHIEVEMENT_KEYS = Object.keys(ACHIEVEMENT_ICONS);
export const rankFromXp = (xp) => rankInfo(xp).key;
