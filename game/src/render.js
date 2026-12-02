// Rendering for Word Cascade: the board, the word tray, the HUD and the
// feedback toasts, all plain DOM so the letters stay crisp at any size.
import { COLS, ROWS } from './board.js';

export function renderBoard(boardEl, grid, selection, onTile) {
  boardEl.innerHTML = '';
  const selected = new Set(selection.map(({ row, col }) => `${row},${col}`));
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const tile = grid[row][col];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tile' + (tile.golden ? ' golden' : '') + (selected.has(`${row},${col}`) ? ' selected' : '');
      button.dataset.row = String(row);
      button.dataset.col = String(col);
      button.setAttribute('aria-label', `letter ${tile.letter}${tile.golden ? ', golden, triple points' : ''}`);
      const letter = document.createElement('span');
      letter.className = 'tile-letter';
      letter.textContent = tile.letter;
      const value = document.createElement('span');
      value.className = 'tile-value';
      value.textContent = String(tile.value);
      if (tile.golden) {
        const star = document.createElement('span');
        star.className = 'tile-star';
        star.textContent = '★';
        button.append(star);
      }
      button.append(letter, value);
      button.addEventListener('click', () => onTile(row, col));
      boardEl.append(button);
    }
  }
}

export function renderTray(trayEl, word, selection) {
  trayEl.innerHTML = '';
  if (word.length === 0) {
    const hint = document.createElement('span');
    hint.className = 'tray-hint';
    hint.textContent = 'Click letters, or type, to build a word…';
    trayEl.append(hint);
    return;
  }
  for (let i = 0; i < word.length; i++) {
    const chip = document.createElement('span');
    chip.className = 'tray-letter';
    chip.textContent = word[i];
    chip.style.setProperty('--i', String(i));
    trayEl.append(chip);
  }
  const count = document.createElement('span');
  count.className = 'tray-count';
  count.textContent = `${word.length} letters`;
  trayEl.append(count);
}

export function renderHud(hud, state) {
  hud.score.textContent = String(state.score);
  hud.timer.textContent = formatTime(state.timeLeftMs);
  hud.timer.classList.toggle('urgent', state.timeLeftMs <= 15000);
  hud.combo.textContent = state.combo > 1 ? `COMBO ×${state.combo}` : '';
  hud.comboBar.style.width = `${Math.max(0, Math.min(100, (state.comboLeftMs / 8000) * 100))}%`;
  hud.shuffles.textContent = `Shuffle ×${state.shuffles}`;
  hud.nextRank.textContent = state.nextRank
    ? `Next: ${state.nextRank.title} at ${state.nextRank.at}`
    : 'Top rank reached!';
  hud.cascadeBar.style.width = `${Math.max(0, Math.min(100, (state.cascadeLeftMs / 10000) * 100))}%`;
}

export function formatTime(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

// A floating feedback toast: praise, points, then it fades away.
// A sticky toast stays put: screenshot states use it so the feedback
// is still on screen when the picture is taken.
export function showToast(toastEl, text, kind, sticky = false) {
  toastEl.textContent = text;
  toastEl.className = `toast show ${kind}`;
  window.clearTimeout(showToast.timer);
  if (!sticky) {
    showToast.timer = window.setTimeout(() => {
      toastEl.classList.remove('show');
    }, 1600);
  }
}

export function renderWordLog(logEl, words) {
  logEl.innerHTML = '';
  const recent = words.slice(-6).reverse();
  if (recent.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'log-empty';
    empty.textContent = 'No words yet — your first word starts the combo!';
    logEl.append(empty);
    return;
  }
  for (const entry of recent) {
    const item = document.createElement('li');
    const word = document.createElement('strong');
    word.textContent = entry.word;
    const points = document.createElement('span');
    points.textContent = `+${entry.points}`;
    item.append(word, points);
    logEl.append(item);
  }
}
