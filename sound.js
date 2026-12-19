'use strict';

(() => {
  // Each row is an editable eight-step pattern. Pitch and timbre vary across bars.
  const patches = [
    { bpm:116, rows:['10001010','00100010','01010101','11011011'],
      riff:[0,12,0,7,0,10,12,7], roots:[0,-3,-5,-2] },
    { bpm:178, rows:['11011001','00100010','10101011','11101111'],
      riff:[0,0,1,0,0,6,5,1], roots:[0,0,-2,0] },
    { bpm:138, rows:['10010010','00100010','01110111','10111101'],
      riff:[0,7,12,15,19,15,12,7], roots:[0,5,-2,3] }
  ];
  const tracks = ['Kick','Snare','Hat','Riff'];
  const colors = ['#c3ff00','#fe784e','#61e1ee','#b69aff'];
  const pads = [];
  const grid = document.querySelector('#sequencer');
  const controls = document.querySelectorAll('[data-play]');
  const select = document.querySelector('#preset');
  const tempo = document.querySelector('#tempo');
  const bpmOut = document.querySelector('#bpm');
  let pattern, clock, bus, noise, timer, nextTime, step, beat;
  let playing = false;
  let epoch = 0;

  tracks.forEach((track, row) => {
    const name = document.createElement('span');
    name.className = 'track-name';
    name.textContent = track;
    grid.append(name);
    pads[row] = [];
    for (let col = 0; col < 8; col++) {
      const pad = document.createElement('button');
      pad.className = 'pad';
      pad.setAttribute('aria-label', track + ' step ' + (col + 1));
      pad.style.setProperty('--pad', colors[row]);
      pad.addEventListener('click', () => {
        pattern[row][col] = !pattern[row][col];
        pad.setAttribute('aria-pressed', String(pattern[row][col]));
      });
      pads[row].push(pad);
      grid.append(pad);
    }
  });

  function loadPattern() {
    const patch = patches[select.selectedIndex];
    pattern = patch.rows.map((row, r) => [...row].map((value, c) => {
      pads[r][c].setAttribute('aria-pressed', String(value === '1'));
      return value === '1';
    }));
    step = 0;
    tempo.value = patch.bpm;
    bpmOut.value = patch.bpm + ' BPM';
  }
  select.addEventListener('change', loadPattern);
  document.querySelector('#reset-beat').addEventListener('click', loadPattern);
  tempo.addEventListener('input', () => { bpmOut.value = tempo.value + ' BPM'; });
  loadPattern();

  function setup() {
    clock = new (window.AudioContext || window.webkitAudioContext)();
    bus = clock.createGain();
    bus.gain.value = 0;
    const limiter = clock.createDynamicsCompressor();
    limiter.threshold.value = -13;
    limiter.knee.value = 8;
    limiter.ratio.value = 5;
    limiter.attack.value = .004;
    limiter.release.value = .14;
    bus.connect(limiter).connect(clock.destination);
    noise = clock.createBuffer(1, Math.ceil(clock.sampleRate * .25), clock.sampleRate);
    const channel = noise.getChannelData(0);
    for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
  }
  function note(t, duration, level, type, frequency, endFrequency, cutoff) {
    const envelope = clock.createGain();
    envelope.gain.setValueAtTime(.0001, t);
    envelope.gain.exponentialRampToValueAtTime(level, t + .005);
    envelope.gain.exponentialRampToValueAtTime(.0001, t + duration);
    envelope.connect(bus);
    let source;
    if (type === 'noise') {
      source = clock.createBufferSource();
      source.buffer = noise;
    } else {
      source = clock.createOscillator();
      source.type = type;
      source.frequency.setValueAtTime(frequency, t);
      if (endFrequency) source.frequency.exponentialRampToValueAtTime(endFrequency, t + duration * .39);
    }
    if (cutoff) {
      const filter = clock.createBiquadFilter();
      filter.type = type === 'noise' ? 'highpass' : 'lowpass';
      filter.frequency.setValueAtTime(cutoff, t);
      if (type !== 'noise') filter.frequency.exponentialRampToValueAtTime(200, t + duration * .6);
      source.connect(filter).connect(envelope);
    } else source.connect(envelope);
    source.start(t);
    source.stop(t + duration + .015);
  }
  function synth(t, col, bar, length) {
    const mode = select.selectedIndex;
    const patch = patches[mode];
    const semitones = patch.roots[bar % 4] + patch.riff[col];
    const hz = (mode === 2 ? 110 : 55) * 2 ** (semitones / 12);
    if (mode === 1) {
      // Close doubled saws and a fifth for a short palm-muted power chord.
      for (const interval of [.995, 1.005, 1.5, 2]) {
        note(t, length * 1.9, .23, 'sawtooth', hz * interval, null, 2100);
      }
      note(t, .04, .08, 'noise', null, null, 1200);
    } else if (mode === 2) {
      note(t, length * 1.5, .24, 'square', hz, null, 3300);
      note(t, length, .12, 'triangle', hz * 2);
    } else {
      note(t, length * 2.6, .48, 'triangle', hz);
      note(t, length * 2, .23, 'sawtooth', hz * 2.005, null, col % 3 ? 740 : 1800);
      if (col === 3 || col === 7) {
        note(t, length * 3, .14, 'sine', hz * 4);
        note(t + length * .75, length * 2, .08, 'sine', hz * 4);
      }
    }
  }
  function schedule() {
    if (!playing || document.hidden) return;
    const length = 30 / Number(tempo.value);
    // Recover from a suspended tab without replaying all missed beats.
    if (nextTime < clock.currentTime) nextTime = clock.currentTime + .01;
    while (nextTime < clock.currentTime + .095) {
      const t = nextTime, col = step % 8, bar = Math.floor(step / 8);
      if (pattern[0][col]) {
        note(t, .33, .99, 'sine', 155, 39);
        note(t, .025, .12, 'noise', null, null, 3400);
      }
      if (pattern[1][col]) {
        note(t, .19, .55, 'noise', null, null, 1300);
        note(t, .14, .43, 'triangle', 230, 150);
      }
      if (pattern[2][col]) note(t, col === 7 ? .16 : .073, .24, 'noise', null, null, 6750);
      if (pattern[3][col]) synth(t, col, bar, length);
      const version = epoch;
      setTimeout(() => {
        if (!playing || version !== epoch) return;
        for (const row of pads) {
          row[beat]?.classList.remove('playing');
          row[col].classList.add('playing');
        }
        beat = col;
      }, Math.max(0, (t - clock.currentTime) * 1000));
      nextTime += length;
      step++;
    }
  }
  function setStatus(on) {
    playing = on;
    for (const button of controls) {
      const site = button.classList.contains('sound-btn');
      button.setAttribute('aria-pressed', String(on));
      button.querySelector('[data-status]').textContent = site ? (on ? 'on' : 'off') : (on ? 'Stop' : 'Play');
      if (!site) button.setAttribute('aria-label', on ? 'Stop groovebox' : 'Play groovebox');
    }
  }
  function stop() {
    epoch++;
    clearInterval(timer);
    if (bus) bus.gain.setTargetAtTime(0, clock.currentTime, .008);
    for (const row of pads) row[beat]?.classList.remove('playing');
    setStatus(false);
  }
  async function toggle() {
    if (playing) return stop();
    const version = ++epoch;
    try {
      if (!clock) setup();
      setStatus(true);
      await clock.resume();
      if (!playing || version !== epoch) return;
      step = 0;
      nextTime = clock.currentTime + .03;
      bus.gain.setTargetAtTime(.34, clock.currentTime, .01);
      schedule();
      timer = setInterval(schedule, 28);
    } catch {
      stop();
      window.showNotice('Audio unavailable. Check your browser’s sound settings.');
    }
  }
  for (const button of controls) button.addEventListener('click', toggle);
  document.addEventListener('visibilitychange', () => {
    if (!playing) return;
    if (document.hidden) clock.suspend().catch(stop);
    else clock.resume().catch(stop);
  });
  window.addEventListener('pagehide', stop);
})();
