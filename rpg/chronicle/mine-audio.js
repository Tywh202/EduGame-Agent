// Original rail and water foley. Audio stays inside this scene's mix.
export function createRailAudio() {
  let ctx, master, bed, rumble, grit, lowpass, noiseBuffer;
  let muted = false, suspended = false, disposed = false, railBeat = 0;
  function initialize() {
    if (disposed || muted || suspended) return;
    const Engine = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Engine) return;
    if (!ctx) {
      ctx = new Engine();
      master = ctx.createGain();
      master.gain.value = .38;
      master.connect(ctx.destination);
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        last = .55 * last + .45 * (Math.random() * 2 - 1);
        data[i] = last;
      }
      bed = ctx.createGain();
      bed.gain.value = 0;
      bed.connect(master);
      rumble = ctx.createOscillator();
      rumble.type = 'triangle';
      rumble.frequency.value = 39;
      rumble.connect(bed);
      rumble.start();
      grit = ctx.createBufferSource();
      grit.buffer = noiseBuffer;
      grit.loop = true;
      lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 410;
      grit.connect(lowpass);
      lowpass.connect(bed);
      grit.start();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function pulse(frequency, duration, level, type = 'sine', delay = 0, target = frequency) {
    if (!ctx || ctx.state !== 'running' || muted || suspended || disposed) return;
    const start = ctx.currentTime + delay;
    const voice = ctx.createOscillator(), volume = ctx.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(frequency, start);
    voice.frequency.exponentialRampToValueAtTime(target, start + duration);
    volume.gain.setValueAtTime(.0001, start);
    volume.gain.exponentialRampToValueAtTime(level, start + .009);
    volume.gain.exponentialRampToValueAtTime(.0001, start + duration);
    voice.connect(volume);
    volume.connect(master);
    voice.start(start);
    voice.stop(start + duration + .015);
    voice.onended = () => { voice.disconnect(); volume.disconnect(); };
  }
  function burst(frequency, level, duration, delay = 0) {
    if (!ctx || ctx.state !== 'running' || muted || suspended || disposed) return;
    const at = ctx.currentTime + delay;
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), env = ctx.createGain();
    source.buffer = noiseBuffer;
    filter.type = 'bandpass';
    filter.Q.value = .55;
    filter.frequency.setValueAtTime(frequency, at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(100, frequency * .32), at + duration);
    env.gain.setValueAtTime(.0001, at);
    env.gain.linearRampToValueAtTime(level, at + Math.min(.025, duration / 3));
    env.gain.exponentialRampToValueAtTime(.0001, at + duration);
    source.connect(filter).connect(env).connect(master);
    source.start(at);
    source.stop(at + duration);
    source.onended = () => { source.disconnect(); filter.disconnect(); env.disconnect(); };
  }
  return {
    unlock: initialize,
    mute(value) {
      muted = value;
      if (muted) ctx?.suspend().catch(() => {});
      else initialize();
    },
    pause(value) {
      suspended = value;
      if (value) ctx?.suspend().catch(() => {});
      else if (ctx) initialize();
    },
    roll(speed, dt) {
      if (!ctx || ctx.state !== 'running' || muted || suspended) return;
      const n = Math.min(1, speed / 22);
      bed.gain.setTargetAtTime(.115 * n, ctx.currentTime, .1);
      rumble.frequency.setTargetAtTime(36 + 34*n, ctx.currentTime, .1);
      lowpass.frequency.setTargetAtTime(180 + 870*n, ctx.currentTime, .12);
      railBeat += speed * dt;
      if (railBeat >= 2.45) {
        railBeat %= 2.45;
        pulse(205, .065, .065*n, 'triangle', 0, 65);
        burst(1400, .19*n, .06);
        burst(920, .12*n, .055, .065);
      }
    },
    cue(event) {
      if (event === 'board') { burst(760,.45,.19); pulse(240,.25,.2,'triangle',0,48); }
      if (event === 'dragon') { burst(350,.50,1.4);pulse(83,.85,.23,'sawtooth',0,42);pulse(116,.7,.16,'triangle',.22,51); }
      if (event === 'crash') { burst(1500,.66,.52);burst(310,.76,1.05,.08);pulse(82,.83,.41,'triangle',0,30);burst(2400,.4,.33,.40); }
      if (event === 'fork') { pulse(440,.32,.18); pulse(659,.45,.14,'sine',.14); }
      if (event === 'tick') { pulse(710,.055,.15,'sine'); }
      if (event === 'switch') { burst(1700,.5,.12); pulse(392,.2,.17,'triangle'); pulse(587,.38,.13,'sine',.12); }
      if (event === 'fall') { burst(2800,.62,1.15); pulse(690,1.3,.14,'sawtooth',0,74); }
      if (event === 'impact') { burst(240,.8,.7); pulse(91,.66,.32,'sine',0,35); }
      if (event === 'launch') { burst(1800,.42,.68); pulse(196,.85,.18,'triangle',0,390); }
      if (event === 'splash') { burst(1800,.95,.85); burst(630,.6,1.25,.14); pulse(180,.49,.25,'sine',0,50); }
    },
    dispose() {
      disposed = true;
      rumble?.stop(); grit?.stop();
      ctx?.close().catch(() => {});
    },
  };
}
