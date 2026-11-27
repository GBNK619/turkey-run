// Tiny WebAudio sound effects, all synthesized — no audio files.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (muted) return null;
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(t); osc.stop(t + dur);
  }
  return {
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    jump() { tone(280, 0.16, 'square', 0.07, 520); },
    coin() { tone(880, 0.09, 'sine', 0.1); setTimeout(() => tone(1320, 0.12, 'sine', 0.1), 70); },
    hit() { tone(160, 0.25, 'sawtooth', 0.14, 60); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 130)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.1), i * 150)); },
  };
}
