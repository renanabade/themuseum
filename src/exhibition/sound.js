// The sound of the exhibition. Recordings NASA made in space, slowed down until they
// turn into drones, over a very low synthesised bed and a long echo.
import { soundKey } from './elements.js';

const SAMPLES = {
  star: 'star-hum', // the vibration of a red giant, Kepler telescope
  pulse: 'star-pulse',
  voices: 'saturn-voices', // radio emissions from Saturn, Cassini probe
  radio: 'saturn-radio',
  storm: 'jupiter-lightning', // lightning on Jupiter, Voyager probe
  chorus: 'van-allen-chorus', // the belts around the Earth, Van Allen probes
};
// one per chapter: the root of the bed in hertz, the recording, its speed, and how
// much of the nervous strings and of the heartbeat come in
const MOODS = [
  { root: 36.7, sample: 'star', speed: 0.5 },
  { root: 41.2, sample: 'chorus', speed: 0.3 },
  { root: 36.7, sample: 'pulse', speed: 0.45, beat: 1 },
  { root: 32.7, sample: 'radio', speed: 0.5, strings: 0.5 },
  { root: 43.7, sample: 'storm', speed: 0.4 },
  { root: 36.7, sample: 'voices', speed: 0.42 },
  { root: 34.6, sample: 'storm', speed: 0.3, strings: 1, beat: 1 },
  { root: 41.2, sample: 'radio', speed: 0.6 },
  { root: 36.7, sample: 'chorus', speed: 0.25 },
  { root: 38.9, sample: 'pulse', speed: 0.42 },
  { root: 32.7, sample: 'star', speed: 0.4, beat: 0.7 },
  { root: 41.2, sample: 'chorus', speed: 0.35, beat: 0.5 },
  { root: 38.9, sample: 'voices', speed: 0.36, strings: 0.4 },
  { root: 36.7, sample: 'pulse', speed: 0.35, strings: 0.6 },
  { root: 36.7, sample: 'star', speed: 0.45 },
];
// D minor, for everything that is touched
const NOTES = [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 392];

const noiseBuffer = (ac, seconds, shape) => {
  const n = Math.round(seconds * ac.sampleRate),
    b = ac.createBuffer(2, n, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) shape(b.getChannelData(ch), n);
  return b;
};

// builds the whole instrument on any audio context, so it can also be rendered offline
export function build(ac, load) {
  const gain = (v, to) => {
    const g = ac.createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  };
  const filter = (type, f, q, to) => {
    const x = ac.createBiquadFilter();
    x.type = type;
    x.frequency.value = f;
    x.Q.value = q;
    x.connect(to);
    return x;
  };
  const osc = (type, f, to) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.connect(to);
    o.start();
    return o;
  };
  const wobble = (param, depth, hz) => {
    const g = gain(depth);
    g.connect(param);
    osc('sine', hz, g);
  };

  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -12;
  limiter.ratio.value = 8;
  limiter.connect(ac.destination);
  const master = gain(0, limiter);
  // the echo of an enormous room: noise that dies away and gets darker
  const room = ac.createConvolver();
  room.buffer = noiseBuffer(ac, 5.5, (d, n) => {
    let low = 0;
    for (let i = 0; i < n; i++) {
      const p = i / n;
      low += (Math.random() * 2 - 1 - low) * (0.5 * (1 - p) ** 2 + 0.02);
      d[i] = low * (1 - p) ** 3.2 * Math.min(1, i / 400);
    }
  });
  room.connect(gain(1.1, master));
  // a bus that goes straight out and, in part, to the echo
  const bus = (dry, wet) => {
    const g = gain(1);
    g.connect(gain(dry, master));
    g.connect(gain(wet, room));
    return g;
  };

  // ---------- the bed ----------
  // Nothing here stays still: every voice swells and fades at its own pace, so the
  // chord keeps changing and never settles into a hum.
  const voice = (type, ratio, level, period, to) => {
    const g = gain(level / 2, to),
      lfo = ac.createOscillator(),
      depth = gain(level / 2, g.gain);
    lfo.frequency.value = 1 / period;
    lfo.connect(depth);
    lfo.start();
    return [ratio, osc(type, 36.7 * ratio, g)];
  };
  const under = bus(0.8, 0.2),
    pad = filter('lowpass', 420, 0.5, bus(0.35, 0.9)),
    choir = filter('lowpass', 1500, 0.3, bus(0.12, 1)),
    body = [
      voice('sine', 1, 0.13, 23, under),
      voice('sine', 2, 0.09, 17, under),
      voice('sawtooth', 2, 0.08, 19, pad),
      voice('sawtooth', 3, 0.085, 13, pad),
      voice('sawtooth', 4.01, 0.08, 29, pad),
      voice('sawtooth', 4.76, 0.06, 37, pad), // the minor third
      voice('sawtooth', 6, 0.06, 21, pad),
      voice('triangle', 8, 0.07, 15, choir),
      voice('triangle', 9.51, 0.05, 27, choir),
      voice('triangle', 12.02, 0.05, 11, choir),
      voice('triangle', 18, 0.025, 33, choir),
    ];
  wobble(pad.frequency, 200, 0.031);
  const wind = ac.createBufferSource();
  wind.buffer = noiseBuffer(ac, 7, (d, n) => {
    let b = 0;
    for (let i = 0; i < n; i++) {
      b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = b * 3.5 * Math.min(1, i / 9000, (n - i) / 9000);
    }
  });
  wind.loop = true;
  const breath = gain(0.12, bus(0.3, 0.9));
  wind.connect(filter('bandpass', 420, 0.6, breath));
  wobble(breath.gain, 0.1, 0.071);
  wind.start();

  // ---------- nervous strings: two saws a semitone apart, trembling ----------
  const strings = gain(0, filter('bandpass', 620, 0.8, bus(0.2, 0.9))),
    tremble = gain(0.6, strings),
    bows = [8, 8.48, 12].map((k) => [k, osc('sawtooth', 36.7 * k, gain(0.05, tremble))]);
  wobble(tremble.gain, 0.4, 6.3);

  // ---------- the recordings ----------
  const space = filter('highpass', 90, 0.4, filter('lowpass', 2600, 0.3, bus(0.5, 1)));
  let current = null;
  function drone({ sample, speed }) {
    const me = (current = { g: gain(0, space) }),
      now = ac.currentTime;
    me.g.gain.setTargetAtTime(0.85, now, 2);
    me.stop = () => {
      me.g.gain.setTargetAtTime(0, ac.currentTime, 1.2);
      clearTimeout(me.timer);
    };
    load(SAMPLES[sample])
      .then((buffer) => {
        // copies of the recording overlap, each one fading in and out
        const length = buffer.duration / speed,
          fade = Math.min(4, length / 3);
        const next = (at) => {
          if (current != me) return;
          const s = ac.createBufferSource(),
            e = gain(0, me.g);
          s.buffer = buffer;
          s.playbackRate.value = speed;
          s.connect(e);
          e.gain.setValueAtTime(0, at);
          e.gain.linearRampToValueAtTime(1, at + fade);
          e.gain.setValueAtTime(1, at + length - fade);
          e.gain.linearRampToValueAtTime(0, at + length);
          s.start(at);
          s.stop(at + length);
          const then = at + length - fade;
          me.timer = setTimeout(() => next(then), Math.max(0, then - ac.currentTime - 1) * 1000);
        };
        next(ac.currentTime + 0.05);
      })
      .catch(() => {}); // without the recording, the bed carries on alone
  }

  // ---------- strikes ----------
  const touch = filter('lowpass', 900, 0.2, bus(0.5, 0.75)),
    ticks = filter('bandpass', 1500, 1.4, bus(0.5, 0.4)),
    hiss = noiseBuffer(ac, 0.4, (d, n) => {
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    });
  const tone = (f, level, decay, to, at, type = 'sine') => {
    const o = ac.createOscillator(),
      g = gain(0, to);
    o.type = type;
    o.frequency.value = f;
    o.connect(g);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    o.start(at);
    o.stop(at + decay + 0.05);
    return o;
  };
  const puff = (level, length, to, at) => {
    const s = ac.createBufferSource(),
      g = gain(0, to);
    s.buffer = hiss;
    s.connect(g);
    g.gain.setValueAtTime(level, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    s.start(at, Math.random() * 0.2);
    s.stop(at + length);
  };
  // something enormous landing far away
  const deep = bus(0.8, 0.7),
    muffled = filter('lowpass', 160, 0.3, deep);
  const boom = (level = 1, at = ac.currentTime) => {
    const o = tone(64, 0.5 * level, 2.8, deep, at);
    o.frequency.setValueAtTime(64, at);
    o.frequency.exponentialRampToValueAtTime(33, at + 0.5);
    tone(98, 0.12 * level, 1.4, deep, at, 'triangle');
    puff(0.7 * level, 0.35, muffled, at);
  };
  let beat = 0,
    heart = 0;
  const heartbeat = () => {
    if (beat) {
      const at = ac.currentTime + 0.05;
      for (const [d, l] of [
        [0, 0.3],
        [0.34, 0.2],
      ]) {
        const o = tone(58, l * beat, 0.5, deep, at + d);
        o.frequency.exponentialRampToValueAtTime(40, at + d + 0.2);
      }
    }
    heart = setTimeout(heartbeat, 2300);
  };

  let last = 0,
    index = -1;
  return {
    master,
    boom,
    mood(i) {
      if (i == index) return;
      index = i;
      const m = MOODS[i % MOODS.length],
        now = ac.currentTime;
      for (const [k, o] of [...body, ...bows]) o.frequency.setTargetAtTime(m.root * k, now, 1.8);
      strings.gain.cancelScheduledValues(now);
      strings.gain.setTargetAtTime(0, now, 1);
      // the strings take most of a minute to arrive
      if (m.strings) strings.gain.setTargetAtTime(m.strings * 0.5, now + 6, 16);
      beat = m.beat ?? 0;
      if (!heart) heartbeat();
      current?.stop();
      drone(m);
    },
    note(i = 0, v = 0.07) {
      const at = ac.currentTime;
      if (at - last < 0.06) return;
      last = at;
      // small repeated steps click like a counter; the rest are low, soft strikes
      if (v <= 0.045) return puff(v * 5, 0.03, ticks, at);
      const f = NOTES[((i % 8) + 8) % 8],
        l = Math.min(0.12, v) * 3;
      tone(f, l, 1.9, touch, at);
      tone(f * 2.003, l * 0.45, 1.3, touch, at);
      tone(f * 3.01, l * 0.16, 0.8, touch, at);
      tone(f * 4.02, l * 0.07, 0.5, touch, at);
      puff(l * 0.25, 0.05, muffled, at);
    },
    // a tone that seems to climb for ever, then the fall
    travel(ms) {
      const at = ac.currentTime,
        s = ms / 1000,
        out = gain(0, filter('lowpass', 1400, 0.3, bus(0.4, 0.8)));
      out.gain.setValueAtTime(0.0001, at);
      out.gain.exponentialRampToValueAtTime(0.5, at + s * 0.85);
      out.gain.setTargetAtTime(0, at + s * 0.88, 0.08);
      for (let k = 0; k < 5; k++) {
        const o = ac.createOscillator(),
          g = gain(0, out),
          f = 55 * 2 ** k;
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, at);
        o.frequency.exponentialRampToValueAtTime(f * 2, at + s);
        // loud in the middle octaves, silent at the ends: the ear loses track
        const loud = (x) => 0.22 * Math.exp(-((x - 2.2) ** 2) / 1.6);
        g.gain.setValueAtTime(loud(k), at);
        g.gain.linearRampToValueAtTime(loud(k + 1), at + s);
        o.connect(g);
        o.start(at);
        o.stop(at + s + 0.6);
      }
      const n = ac.createBufferSource(),
        sweep = filter('bandpass', 150, 0.9, out);
      n.buffer = hiss;
      n.loop = true;
      n.connect(gain(0.35, sweep));
      sweep.frequency.setValueAtTime(150, at);
      sweep.frequency.exponentialRampToValueAtTime(1500, at + s);
      n.start(at);
      n.stop(at + s + 0.5);
      boom(0.9, at + s * 0.9);
    },
  };
}

// ---------- the one the page plays ----------
const VOLUME = 0.7;
let ac = null,
  play = null,
  on = false,
  mood0 = 0;
const loaded = {};
const load = (name) =>
  (loaded[name] ??= fetch(`./sounds/${name}.mp3`)
    .then((r) => r.arrayBuffer())
    .then((b) => ac.decodeAudioData(b)));

export const soundOn = () => on;
const fade = (to, time) => play?.master.gain.setTargetAtTime(to, ac.currentTime, time);
// resolves to false when the browser refuses to play
export async function setSound(q) {
  on = q;
  soundKey.setAttribute('aria-pressed', q);
  try {
    if (q && !ac) {
      ac = new AudioContext();
      play = build(ac, load);
      play.mood(mood0);
    }
    if (!ac) return true;
    fade(q ? VOLUME : 0, q ? 1.2 : 0.3);
    if (!q) return true;
    // a blocked context never settles, so it gets a second to answer
    await Promise.race([ac.resume(), new Promise((ok) => setTimeout(ok, 1000))]);
    if (ac.state == 'running' || !on) return true;
  } catch {
    ac = play = null; // no audio on this device: the exhibition goes on in silence
  }
  on = false;
  soundKey.setAttribute('aria-pressed', false);
  return false;
}
export const hush = () => {
  fade(0, 0.25);
  setTimeout(() => {
    if (ac && !document.documentElement.classList.contains('in-show')) ac.suspend();
  }, 1500);
};
export const wakeSound = () => {
  if (!ac || !on) return;
  ac.resume();
  fade(VOLUME, 1.2);
};
export const mood = (i) => {
  mood0 = i;
  play?.mood(i);
};
export const note = (i, v) => on && play?.note(i, v);
export const travelSound = (ms) => on && play?.travel(ms);
export const boom = (v) => on && play?.boom(v);
document.addEventListener('visibilitychange', () => {
  if (ac && on) document.hidden ? ac.suspend() : ac.resume();
});
