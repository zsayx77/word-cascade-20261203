// Scoring, combos and rank titles for Word Cascade.
import { letterValue } from './letters.js';

export const COMBO_WINDOW_MS = 8000;
export const MAX_COMBO = 4;

// A word's base points: its letters' values, then a bonus for length:
// every letter past the third adds 25% to the word's value.
export function wordBasePoints(word, tiles) {
  let sum = 0;
  for (let i = 0; i < word.length; i++) {
    const tile = tiles[i];
    const value = letterValue(word[i]);
    sum += tile && tile.golden ? value * 3 : value;
  }
  const lengthBonus = 1 + 0.25 * Math.max(0, word.length - 3);
  return Math.round(sum * lengthBonus);
}

export function wordPoints(word, tiles, combo) {
  return wordBasePoints(word, tiles) * Math.max(1, Math.min(MAX_COMBO, combo));
}

// Rank titles shown on the end screen and as score milestones.
export const RANKS = [
  { at: 0, title: 'Word Rookie' },
  { at: 300, title: 'Lexicon Ranger' },
  { at: 600, title: 'Cascade Climber' },
  { at: 1000, title: 'Cascade Master' },
  { at: 1500, title: 'Word Wizard' },
];

export function rankFor(score) {
  let rank = RANKS[0];
  for (const candidate of RANKS) {
    if (score >= candidate.at) rank = candidate;
  }
  return rank;
}

export function nextRank(score) {
  for (const candidate of RANKS) {
    if (score < candidate.at) return candidate;
  }
  return null;
}

// Praise for a scored word, by length: the toast the player sees.
export function praiseFor(word, points) {
  if (word.length >= 8) return 'LEGENDARY!';
  if (word.length >= 7) return 'BRILLIANT!';
  if (word.length >= 6) return 'SUPERB!';
  if (word.length >= 5) return 'GREAT WORD!';
  if (points >= 40) return 'SHARP!';
  return 'NICE!';
}
