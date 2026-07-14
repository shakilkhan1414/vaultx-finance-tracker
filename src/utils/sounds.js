let audioContext = null;

const getCtx = () => {
  if (!audioContext) {
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  return audioContext;
};

const playTone = (freqs, durations, gainStart = 0.2) => {
  const ctx = getCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();

  let time = ctx.currentTime;
  freqs.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(gainStart, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + durations[i]);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + durations[i]);
    time += durations[i] * 0.4;
  });
};

export const playIncomeSound = () => {
  playTone([880, 1320, 1760], [0.12, 0.12, 0.18], 0.18);
};

export const playExpenseSound = () => {
  playTone([520, 380], [0.06, 0.1], 0.12);
};

export const playUndoSound = () => {
  playTone([660, 880], [0.06, 0.1], 0.1);
};

export const playDeleteSound = () => {
  playTone([400, 280], [0.08, 0.12], 0.12);
};
