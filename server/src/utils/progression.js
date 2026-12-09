// Ranks and levels. Mirrored in client/src/lib/progression.js.
export const RANKS = [
  { key: 'rookie', min: 0 },
  { key: 'underground', min: 500 },
  { key: 'street-poet', min: 1500 },
  { key: 'headliner', min: 3500 },
  { key: 'legend', min: 7000 },
  { key: 'goat', min: 12000 },
];
export const levelFromXp = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
export const rankFromXp = (xp) => [...RANKS].reverse().find((r) => xp >= r.min).key;

export const ACHIEVEMENTS = [
  { key: 'first-blood', test: (u) => u.stats.gamesPlayed >= 1 },
  { key: 'perfect-round', test: (u) => u.stats.perfectRounds >= 1 },
  { key: 'on-fire', test: (u) => u.stats.bestAnswerStreak >= 10 },
  { key: 'speedster', test: (u) => u.stats.fastAnswers >= 20 },
  { key: 'marathon', test: (u) => u.stats.gamesPlayed >= 25 },
  { key: 'encyclopedia', test: (u) => u.stats.correct >= 250 },
  { key: 'xp-1000', test: (u) => u.xp >= 1000 },
  { key: 'xp-5000', test: (u) => u.xp >= 5000 },
  { key: 'daily-3', test: (u) => u.dailyStreak.count >= 3 },
  { key: 'daily-7', test: (u) => u.dailyStreak.count >= 7 },
  { key: 'challenger', test: (u) => u.stats.challengesPlayed >= 1 },
];

/** Adds any newly earned achievements to the user document and returns their keys. */
export function unlockAchievements(user) {
  const owned = new Set(user.achievements.map((a) => a.key));
  const fresh = ACHIEVEMENTS.filter((a) => !owned.has(a.key) && a.test(user)).map((a) => a.key);
  fresh.forEach((key) => user.achievements.push({ key, unlockedAt: new Date() }));
  return fresh;
}
