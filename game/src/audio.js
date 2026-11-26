// Procedural WebAudio: engine growl and wind rush, no audio files.
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, windGain = null, started = false;
  function start() {
    if (started) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth';
      const engineFilter = ctx.createBiquadFilter(); engineFilter.type = 'lowpass'; engineFilter.frequency.value = 320;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const wind = ctx.createBufferSource(); wind.buffer = buffer; wind.loop = true;
      const windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 700;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      wind.connect(windFilter).connect(windGain).connect(ctx.destination);
      wind.start();
      started = true;
    } catch { started = false; }
  }
  function update(state) {
    if (!started || !ctx) return;
    const t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(52 + state.throttle * 88 + state.speed * 0.5, t, 0.08);
    engineGain.gain.setTargetAtTime(0.015 + state.throttle * 0.05, t, 0.1);
    windGain.gain.setTargetAtTime(Math.min(0.09, state.speed * 0.0016), t, 0.15);
  }
  return { start, update };
}
