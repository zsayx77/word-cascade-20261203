// Tiny synthesized sounds for Word Cascade: WebAudio bleeps only, no files,
// no network. A mute toggle silences them; everything still plays silent.
export function makeSound(enabled) {
  let context = null;
  let muted = !enabled;

  function audio() {
    if (muted) return null;
    try {
      if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') void context.resume();
      return context;
    } catch {
      return null;
    }
  }

  function beep(frequency, seconds, type, volume) {
    const ctx = audio();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + seconds);
  }

  return {
    setMuted(value) { muted = value; },
    isMuted() { return muted; },
    select() { beep(620, 0.06, 'sine', 0.08); },
    valid(combo) { beep(520 + 90 * combo, 0.12, 'triangle', 0.12); beep(780 + 90 * combo, 0.16, 'triangle', 0.1); },
    invalid() { beep(160, 0.18, 'sawtooth', 0.07); },
    cascade() { beep(300, 0.1, 'sine', 0.06); beep(240, 0.12, 'sine', 0.05); },
    rankUp() { beep(660, 0.1, 'triangle', 0.12); beep(880, 0.14, 'triangle', 0.12); beep(1320, 0.2, 'triangle', 0.1); },
    gameOver() { beep(392, 0.15, 'triangle', 0.1); beep(311, 0.15, 'triangle', 0.1); beep(262, 0.3, 'triangle', 0.1); },
  };
}
