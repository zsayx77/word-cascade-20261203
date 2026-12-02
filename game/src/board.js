// The Word Cascade board: a 7 by 6 grid of letter tiles that obeys gravity.
// Spelling a word pops its tiles, the tiles above drop down, and fresh
// letters rain in from the top. Every CASCADE_MS the cascade strikes: a new
// row rains in at the top and the bottom row is swept away, so dawdling
// costs letters -- that urgency is the game's twist.
import { LETTER_BAG, letterValue } from './letters.js';
import { pickWeighted } from './random.js';

export const COLS = 7;
export const ROWS = 6;
export const CASCADE_MS = 10000;
export const GOLDEN_CHANCE = 0.08;

let nextTileId = 1;

export function makeTile(rng, letter) {
  const drawn = letter ?? pickWeighted(rng, LETTER_BAG);
  return {
    id: nextTileId++,
    letter: drawn,
    value: letterValue(drawn),
    golden: rng() < GOLDEN_CHANCE,
  };
}

// A fresh board: every cell filled, columns independent.
export function makeBoard(rng) {
  const grid = [];
  for (let row = 0; row < ROWS; row++) {
    const line = [];
    for (let col = 0; col < COLS; col++) line.push(makeTile(rng));
    grid.push(line);
  }
  return grid;
}

// The tiles a selection names, in the order the player picked them.
export function selectedTiles(grid, selection) {
  return selection.map(({ row, col }) => grid[row][col]).filter(Boolean);
}

export function wordOf(grid, selection) {
  return selectedTiles(grid, selection).map((tile) => tile.letter).join('');
}

// Pop the selected tiles, drop the tiles above down, and rain fresh
// letters in from the top. Returns how many tiles were cleared.
export function clearSelection(grid, rng, selection) {
  const cleared = new Set(selection.map(({ row, col }) => `${row},${col}`));
  let count = 0;
  for (let col = 0; col < COLS; col++) {
    const kept = [];
    for (let row = ROWS - 1; row >= 0; row--) {
      if (cleared.has(`${row},${col}`)) { count++; continue; }
      kept.push(grid[row][col]);
    }
    for (let row = ROWS - 1; row >= 0; row--) {
      grid[row][col] = kept[ROWS - 1 - row] ?? makeTile(rng);
    }
  }
  return count;
}

// The cascade: a new row rains in at the top and the bottom row is swept
// off the board. Returns the letters that were swept away.
export function cascade(grid, rng) {
  const swept = grid[ROWS - 1].map((tile) => tile.letter);
  for (let row = ROWS - 1; row > 0; row--) grid[row] = grid[row - 1];
  grid[0] = [];
  for (let col = 0; col < COLS; col++) grid[0].push(makeTile(rng));
  return swept;
}

// Shuffle every letter on the board (keeps golden tiles golden).
export function shuffleBoard(grid, rng) {
  const tiles = grid.flat();
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  let k = 0;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) grid[row][col] = tiles[k++];
  }
}
