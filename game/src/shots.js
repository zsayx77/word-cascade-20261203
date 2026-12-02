// Deterministic demo states for Word Cascade's screenshots (?shot=...).
// These are real states of the real game, frozen in place: the same board,
// tray, HUD and toasts a player sees, with a fixed seed so every screenshot
// is reproducible. They change nothing about normal play.
import { letterValue } from './letters.js';

function setTile(grid, row, col, letter, golden = false) {
  const old = grid[row][col];
  grid[row][col] = { id: old.id, letter, value: letterValue(letter), golden };
}

function placeWord(grid, row, word, goldenAt = []) {
  for (let i = 0; i < word.length; i++) {
    setTile(grid, row, i, word[i], goldenAt.includes(i));
  }
}

function selectRow(game, row, count) {
  game.selection = [];
  for (let col = 0; col < count; col++) game.selection.push({ row, col });
}

// A round in progress: CASCADE spelled out on the top row, combo burning,
// the cascade meter nearly spent, three words already banked.
function shotPlay(game) {
  game.newGame(20261203, { frozen: true });
  placeWord(game.grid, 0, 'CASCADE', [1]);
  selectRow(game, 0, 7);
  game.score = 640;
  game.combo = 3;
  game.timeLeftMs = 107000;
  game.cascadeLeftMs = 4000;
  game.comboLeftMs = 5200;
  game.wordsFound = [
    { word: 'GOLDEN', points: 96 },
    { word: 'WIZARD', points: 84 },
    { word: 'RIVER', points: 42 },
  ];
  game.renderAll();
  game.toast('BRILLIANT! CASCADE +132  Combo ×3', 'good');
}

// A golden moment: GOLDEN spelled with two triple-point tiles.
function shotGolden(game) {
  game.newGame(777, { frozen: true });
  placeWord(game.grid, 0, 'GOLDEN', [0, 3]);
  selectRow(game, 0, 6);
  game.score = 415;
  game.combo = 2;
  game.timeLeftMs = 88000;
  game.cascadeLeftMs = 7200;
  game.comboLeftMs = 6100;
  game.wordsFound = [
    { word: 'CASCADE', points: 132 },
    { word: 'FLOW', points: 28 },
  ];
  game.renderAll();
  game.toast('SHARP! GOLDEN +96  Combo ×2', 'good');
}

// The end of a round: a strong final score and its rank.
function shotEnd(game) {
  game.newGame(99, { frozen: true });
  game.score = 1284;
  game.bestCombo = 4;
  game.wordsFound = [
    { word: 'CASCADE', points: 132 },
    { word: 'GOLDEN', points: 96 },
    { word: 'WIZARD', points: 84 },
    { word: 'LIGHTNING', points: 78 },
    { word: 'AVALANCHE', points: 71 },
    { word: 'PUZZLE', points: 54 },
    { word: 'RIVER', points: 42 },
    { word: 'FLOW', points: 28 },
    { word: 'STAR', points: 24 },
    { word: 'MOON', points: 22 },
    { word: 'GLOW', points: 18 },
    { word: 'ASH', points: 12 },
    { word: 'SUN', points: 11 },
    { word: 'ICE', points: 9 },
  ];
  game.gameOver();
}

export function applyShot(game, shot) {
  if (shot === 'play') shotPlay(game);
  else if (shot === 'golden') shotGolden(game);
  else if (shot === 'end') shotEnd(game);
  // 'howto' (or anything else) leaves the menu screen as it is.
}
