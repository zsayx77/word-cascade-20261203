// Word Cascade: the game controller. One 2-minute blitz on a board that
// never sits still: spell words from the tiles, bank them before the
// cascade sweeps the bottom row away, and chain words fast for combos.
import {
  COLS, ROWS, CASCADE_MS, makeBoard, wordOf, selectedTiles,
  clearSelection, cascade, shuffleBoard,
} from './board.js';
import { isValidWord } from './words.js';
import {
  wordPoints, praiseFor, rankFor, nextRank, COMBO_WINDOW_MS,
} from './scoring.js';
import {
  renderBoard, renderTray, renderHud, renderWordLog, showToast,
} from './render.js';
import { makeSound } from './sound.js';
import { mulberry32 } from './random.js';
import { applyShot } from './shots.js';

export const GAME_MS = 120000;
export const BEST_KEY = 'word-cascade-best';

function $(id) { return document.getElementById(id); }

export function createGame() {
  const sound = makeSound(true);
  const els = {
    menu: $('screen-menu'), play: $('screen-play'), over: $('screen-over'),
    board: $('board'), tray: $('tray'), toast: $('toast'), wordLog: $('wordLog'),
    startBtn: $('startBtn'), againBtn: $('againBtn'),
    spellBtn: $('spellBtn'), clearBtn: $('clearBtn'), shuffleBtn: $('shuffleBtn'),
    muteBtn: $('muteBtn'), bestScore: $('bestScore'),
    hud: {
      score: $('hudScore'), timer: $('hudTimer'), combo: $('hudCombo'),
      comboBar: $('comboBar'), shuffles: $('shuffleBtn'), nextRank: $('hudNextRank'),
      cascadeBar: $('cascadeBar'),
    },
    finalScore: $('finalScore'), finalRank: $('finalRank'),
    statWords: $('statWords'), statLongest: $('statLongest'),
    statBest: $('statBest'), statCombo: $('statCombo'),
    topWords: $('topWords'), overBest: $('overBest'),
  };

  const game = {
    screen: 'menu',
    grid: [],
    rng: mulberry32((Date.now() % 2147483647) || 1),
    selection: [],
    score: 0,
    combo: 1,
    bestCombo: 1,
    lastValidAt: 0,
    wordsFound: [],
    shuffles: 3,
    endsAt: 0,
    cascadeAt: 0,
    timeLeftMs: GAME_MS,
    cascadeLeftMs: CASCADE_MS,
    comboLeftMs: 0,
    timerId: null,
    frozen: false,
    best: loadBest(),

    showScreen(name) {
      this.screen = name;
      els.menu.hidden = name !== 'menu';
      els.play.hidden = name !== 'play';
      els.over.hidden = name !== 'over';
    },

    newGame(seed, options = {}) {
      this.stopTimer();
      this.rng = mulberry32(seed ?? ((Date.now() % 2147483647) || 1));
      this.grid = makeBoard(this.rng);
      this.selection = [];
      this.score = 0;
      this.combo = 1;
      this.bestCombo = 1;
      this.lastValidAt = 0;
      this.wordsFound = [];
      this.shuffles = 3;
      this.frozen = options.frozen ?? false;
      const now = Date.now();
      this.endsAt = now + GAME_MS;
      this.cascadeAt = now + CASCADE_MS;
      this.timeLeftMs = GAME_MS;
      this.cascadeLeftMs = CASCADE_MS;
      this.comboLeftMs = 0;
      this.showScreen('play');
      this.renderAll();
      if (!this.frozen) {
        this.timerId = window.setInterval(() => this.tick(), 100);
      }
    },

    stopTimer() {
      if (this.timerId !== null) {
        window.clearInterval(this.timerId);
        this.timerId = null;
      }
    },

    tick() {
      const now = Date.now();
      this.timeLeftMs = this.endsAt - now;
      this.cascadeLeftMs = this.cascadeAt - now;
      this.comboLeftMs = Math.max(0, this.lastValidAt + COMBO_WINDOW_MS - now);
      if (this.timeLeftMs <= 0) { this.gameOver(); return; }
      if (now >= this.cascadeAt) this.doCascade(now);
      this.renderHudOnly();
    },

    doCascade(now) {
      const swept = cascade(this.grid, this.rng);
      // Selected tiles shift down a row with the cascade; the swept bottom
      // row's selections are lost with the letters.
      this.selection = this.selection
        .filter(({ row }) => row < ROWS - 1)
        .map(({ row, col }) => ({ row: row + 1, col }));
      this.cascadeAt = now + CASCADE_MS;
      this.cascadeLeftMs = CASCADE_MS;
      sound.cascade();
      this.renderAll();
      this.toast(`CASCADE! ${swept.join('')} swept away — fresh letters rain in`, 'info');
    },

    toggleTile(row, col) {
      if (this.screen !== 'play' || this.frozen) return;
      const at = this.selection.findIndex((s) => s.row === row && s.col === col);
      if (at >= 0) this.selection.splice(at, 1);
      else this.selection.push({ row, col });
      sound.select();
      this.renderAll();
    },

    typeLetter(letter) {
      if (this.screen !== 'play' || this.frozen) return;
      const upper = letter.toUpperCase();
      outer:
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          const taken = this.selection.some((s) => s.row === row && s.col === col);
          if (!taken && this.grid[row][col].letter === upper) {
            this.selection.push({ row, col });
            sound.select();
            this.renderAll();
            break outer;
          }
        }
      }
    },

    submit() {
      if (this.screen !== 'play' || this.frozen) return;
      const word = wordOf(this.grid, this.selection);
      if (word.length < 3) {
        this.toast('Too short — words need 3+ letters', 'bad');
        this.shakeTray();
        return;
      }
      if (!isValidWord(word)) {
        this.toast(`"${word}" is not in the dictionary — try another!`, 'bad');
        sound.invalid();
        this.combo = 1;
        this.lastValidAt = 0;
        this.shakeTray();
        this.renderAll();
        return;
      }
      const now = Date.now();
      const chained = now - this.lastValidAt <= COMBO_WINDOW_MS && this.wordsFound.length > 0;
      this.combo = chained ? Math.min(4, this.combo + 1) : 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      const tiles = selectedTiles(this.grid, this.selection);
      const points = wordPoints(word, tiles, this.combo);
      const before = rankFor(this.score);
      this.score += points;
      this.lastValidAt = now;
      this.wordsFound.push({ word, points });
      clearSelection(this.grid, this.rng, this.selection);
      this.selection = [];
      const after = rankFor(this.score);
      if (after.at > before.at) {
        sound.rankUp();
        this.toast(`RANK UP! You are now ${after.title}`, 'info');
      } else {
        sound.valid(this.combo);
        const comboText = this.combo > 1 ? `  Combo ×${this.combo}` : '';
        this.toast(`${praiseFor(word, points)} ${word} +${points}${comboText}`, 'good');
      }
      this.renderAll();
    },

    shuffle() {
      if (this.screen !== 'play' || this.frozen) return;
      if (this.shuffles <= 0) {
        this.toast('No shuffles left!', 'bad');
        return;
      }
      this.shuffles--;
      this.selection = [];
      shuffleBoard(this.grid, this.rng);
      sound.select();
      this.toast('Board shuffled!', 'info');
      this.renderAll();
    },

    clearWord() {
      this.selection = [];
      this.renderAll();
    },

    shakeTray() {
      els.tray.classList.remove('shake');
      void els.tray.offsetWidth;
      els.tray.classList.add('shake');
    },

    toast(text, kind) {
      showToast(els.toast, text, kind, this.frozen);
    },

    gameOver() {
      this.stopTimer();
      const best = Math.max(this.best, this.score);
      if (best !== this.best) {
        this.best = best;
        saveBest(best);
      }
      const rank = rankFor(this.score);
      els.finalScore.textContent = String(this.score);
      els.finalRank.textContent = rank.title;
      els.statWords.textContent = String(this.wordsFound.length);
      const longest = this.wordsFound.reduce((a, b) => (b.word.length > a.word.length ? b : a), { word: '—' });
      const bestWord = this.wordsFound.reduce((a, b) => (b.points > a.points ? b : a), { word: '—', points: 0 });
      els.statLongest.textContent = longest.word;
      els.statBest.textContent = bestWord.word === '—' ? '—' : `${bestWord.word} +${bestWord.points}`;
      els.statCombo.textContent = `×${this.bestCombo}`;
      els.topWords.innerHTML = '';
      const top = [...this.wordsFound].sort((a, b) => b.points - a.points).slice(0, 5);
      if (top.length === 0) {
        const item = document.createElement('li');
        item.textContent = 'No words this time — the letters will be kinder next round.';
        els.topWords.append(item);
      }
      for (const entry of top) {
        const item = document.createElement('li');
        const word = document.createElement('strong');
        word.textContent = entry.word;
        const points = document.createElement('span');
        points.textContent = `+${entry.points}`;
        item.append(word, points);
        els.topWords.append(item);
      }
      els.overBest.textContent = `Best score: ${this.best}`;
      if (!this.frozen) sound.gameOver();
      this.showScreen('over');
      this.renderBest();
    },

    renderBest() {
      els.bestScore.textContent = `Best: ${this.best}`;
    },

    renderHudOnly() {
      renderHud(els.hud, {
        score: this.score,
        timeLeftMs: this.timeLeftMs,
        combo: this.combo,
        comboLeftMs: this.comboLeftMs,
        shuffles: this.shuffles,
        nextRank: nextRank(this.score),
        cascadeLeftMs: this.cascadeLeftMs,
      });
    },

    renderAll() {
      renderBoard(els.board, this.grid, this.selection, (row, col) => this.toggleTile(row, col));
      renderTray(els.tray, wordOf(this.grid, this.selection), this.selection);
      renderWordLog(els.wordLog, this.wordsFound);
      this.renderHudOnly();
      els.shuffleBtn.textContent = `Shuffle ×${this.shuffles}`;
      els.shuffleBtn.disabled = this.shuffles <= 0;
    },
  };

  function loadBest() {
    try {
      return Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
    } catch {
      return 0;
    }
  }

  function saveBest(value) {
    try {
      window.localStorage.setItem(BEST_KEY, String(value));
    } catch {
      // Private mode or blocked storage: best score just is not kept.
    }
  }

  els.startBtn.addEventListener('click', () => game.newGame());
  els.againBtn.addEventListener('click', () => game.newGame());
  els.spellBtn.addEventListener('click', () => game.submit());
  els.clearBtn.addEventListener('click', () => game.clearWord());
  els.shuffleBtn.addEventListener('click', () => game.shuffle());
  els.muteBtn.addEventListener('click', () => {
    const muted = !sound.isMuted();
    sound.setMuted(muted);
    els.muteBtn.textContent = muted ? 'Sound: off' : 'Sound: on';
    els.muteBtn.setAttribute('aria-pressed', String(!muted));
  });

  document.addEventListener('keydown', (event) => {
    if (game.screen !== 'play') return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^[a-zA-Z]$/.test(event.key)) game.typeLetter(event.key);
    else if (event.key === 'Enter') { event.preventDefault(); game.submit(); }
    else if (event.key === 'Backspace') {
      event.preventDefault();
      game.selection.pop();
      game.renderAll();
    } else if (event.key === 'Escape') game.clearWord();
  });

  game.renderBest();
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) applyShot(game, shot);
  // Test hook: the live game, for automated smoke tests in a browser.
  window.__wordCascade = game;
  return game;
}

createGame();
