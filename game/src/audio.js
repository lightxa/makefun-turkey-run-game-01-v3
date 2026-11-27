// game/src/audio.js — all sound is synthesised with WebAudio, no audio files:
// a gobble, a pickup plip, a thud, an alarm squawk when the farmer spots Pip,
// and a little fanfare when he escapes. Created lazily on the first gesture.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }
  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    gobble() {
      tone(320, 0.09, 'square', 0.1, 180);
      setTimeout(() => tone(280, 0.09, 'square', 0.1, 160), 110);
      setTimeout(() => tone(340, 0.12, 'square', 0.1, 200), 220);
    },
    pickup() {
      tone(660, 0.08, 'sine', 0.12, 990);
    },
    thud() {
      tone(120, 0.18, 'triangle', 0.2, 60);
    },
    alarm() {
      tone(880, 0.12, 'sawtooth', 0.1, 620);
      setTimeout(() => tone(880, 0.12, 'sawtooth', 0.1, 620), 150);
    },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 130));
    },
    caught() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'sawtooth', 0.1), i * 160));
    },
  };
}
