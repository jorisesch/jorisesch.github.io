'use strict';

// These comparisons use results from Galileo. Each link replays the selected input in
// the full Playground, so this page never needs to download a maths engine.
const byId = id => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const pauseIcon = 'M4 3H8V17H4Z M12 3H16V17H12Z';
const playIcon = 'M5 2L18 10 5 18Z';

function motionButton(button, active, label) {
  button.title = label;
  button.setAttribute('aria-label', label);
  button.querySelector('path').setAttribute('d', active ? pauseIcon : playIcon);
}

const examples = [
  {
    topic: 'AI verification',
    title: byId('headline').textContent,
    story: byId('story').textContent,
    prompt: 'Choose a correction to the proposed answer',
    cases: [
      ['Original', byId('input').textContent, byId('result').textContent, byId('hint').textContent],
      ['+ cos(x)', 'simplify(deriv(x*sin(x) + cos(x), x) - x*cos(x))', '0',
       'The derivative of cos(x) is −sin(x). That cancels the extra term, so the correction works for every x.'],
      ['− cos(x)', 'simplify(deriv(x*sin(x) - cos(x), x) - x*cos(x))', '2*sin(x)',
       'Subtracting cos(x) adds another sin(x) when you differentiate. The error doubles.']
    ]
  },
  {
    topic: 'Spacetime',
    title: 'Is a black hole’s horizon a singularity?',
    story: 'Some terms in the Schwarzschild metric blow up at the event horizon. Galileo computes the Kretschmann scalar, a measure of spacetime curvature that stays the same in every coordinate system.',
    prompt: 'Compare the curvature at the horizon with other spacetime calculations',
    cases: [
      ['Black hole', 'kretschmann(metric.schwarzschild)', '12*r_s^2/r^6',
       'The curvature grows without bound as r approaches zero. Choose At horizon to see what happens at the Schwarzschild radius r_s.'],
      ['At horizon', 'subs(kretschmann(metric.schwarzschild), r, r_s)', '12/r_s^4',
       'At the horizon, r equals r_s. The result is finite. The apparent singularity there comes from the choice of coordinates.'],
      ['Flat space', 'kretschmann(metric.minkowski)', '0',
       'For comparison, the same calculation gives zero everywhere in flat Minkowski spacetime.']
    ]
  },
  {
    topic: 'Unknown functions',
    title: 'Can you differentiate a function you haven’t defined yet?',
    story: 'Imagine a square whose side changes over time. Call its length a(t). Even without a formula for the side, Galileo can tell you how fast the area changes.',
    prompt: 'Choose a power of the changing side length',
    cases: [
      ['Square', 'deriv(a(t)^2, t)', '2*a(t)*d(a, t)',
       'The area changes at twice the side length times the rate at which that side grows. Galileo writes that rate as d(a, t).'],
      ['Cube', 'deriv(a(t)^3, t)', '3*a(t)^2*d(a, t)',
       'For the volume of a cube, the multiplier is three times the area of one face.'],
      ['Power n', 'deriv(a(t)^n, t)', 'n*a(t)^(n-1)*d(a, t)',
       'Even the exponent can stay symbolic. For a constant n, the chain rule covers all these cases in one expression.']
    ]
  },
  {
    topic: 'Number theory',
    title: 'Is this 21-digit number prime?',
    story: 'The exponent 67 is prime. Does that make 2⁶⁷ − 1 prime too? Galileo keeps every digit of the number and can split it into its prime factors.',
    prompt: 'Choose a step in the calculation',
    cases: [
      ['Evaluate', '2^67 - 1', '147573952589676412927',
       'All 21 digits are exact. Choose Factor to see whether this number has any divisors besides one and itself.'],
      ['Factor', 'factor(2^67 - 1)', '[   193707721, 1;\n 761838257287, 1]',
       'Each row gives a prime and its exponent. Both primes occur once, so the original number is composite.'],
      ['Check', '2^67-1 - 193707721*761838257287', '0',
       'The product of the two factors accounts for every digit of the original number.']
    ]
  },
  {
    topic: 'Matrices',
    title: 'Can a shape change without changing its area?',
    story: 'A matrix can rotate, stretch or shear a shape. Its determinant tells you the signed area scale. In Galileo, spaces separate entries and a semicolon starts a new row.',
    prompt: 'Choose a transformation',
    cases: [
      ['Rotate', 'det([cos(t) -sin(t); sin(t) cos(t)])', '1',
       'The answer is one for every angle t. A rotation preserves area.'],
      ['Shear', 'det([1 k; 0 1])', '1',
       'A square becomes a slanted parallelogram. Its area stays the same, however far you slide the top edge.'],
      ['Double', 'det([2 0; 0 2])', '4',
       'Doubling both dimensions multiplies the area by four.']
    ]
  },
  {
    topic: 'Limits',
    title: 'Can zero divided by zero tell you anything?',
    story: 'Each of these fractions is undefined at zero. Approach zero instead and a different number emerges from each expression. Galileo finds the exact limit.',
    prompt: 'Choose the power of x in the denominator',
    cases: [
      ['x', 'limit(sin(x)/x, x, 0)', '1',
       'Close to zero, sin(x) and x shrink at the same rate when the angle is measured in radians.'],
      ['x²', 'limit((1-cos(x))/x^2, x, 0)', '1/2',
       'The first nonzero term of 1 − cos(x) is x²/2. Dividing by x² leaves one half in the limit.'],
      ['x³', 'limit((x-sin(x))/x^3, x, 0)', '1/6',
       'The linear terms cancel, revealing the next term in the series for x − sin(x).']
    ]
  }
];

// GalileoShare's uncompressed, URL-safe session format. No external script is needed.
function playground(code) {
  const bytes = new TextEncoder().encode(JSON.stringify([code]));
  const data = btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
  return 'https://cascala.github.io/igalileo/playground/#s=u' + data.length.toString(36) + '.' + data;
}

function setupExamples() {
  const section = byId('examples');
  const select = byId('example');
  const choices = byId('choices');
  const rotate = byId('rotate');
  const selections = examples.map(() => 0);
  const dots = examples.map(({topic}, i) => {
    select.add(new Option(topic, i));
    const dot = document.createElement('button');
    dot.title = topic;
    dot.setAttribute('aria-label', topic + ', example ' + (i + 1) + ' of ' + examples.length);
    dot.setAttribute('aria-controls', 'headline');
    dot.onclick = () => navigate(i);
    byId('dots').append(dot);
    return dot;
  });

  function choose(i) {
    selections[select.selectedIndex] = i;
    const [,code,value,hint] = examples[select.selectedIndex].cases[i];
    for (const [n,button] of [...choices.children].entries()) {
      button.setAttribute('aria-pressed', String(i === n));
    }
    byId('input').textContent = code;
    byId('result').textContent = value;
    byId('hint').textContent = hint;
    byId('open').href = playground(code);
  }
  function show(n) {
    const i = (n + examples.length) % examples.length;
    const item = examples[i];
    select.selectedIndex = i;
    dots.forEach((dot, j) => {
      if (i === j) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    byId('headline').textContent = item.title;
    byId('story').textContent = item.story;
    choices.setAttribute('aria-label', item.prompt);
    choices.replaceChildren(...item.cases.map(([label], j) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.setAttribute('aria-controls', 'input result hint');
      button.addEventListener('click', () => choose(j));
      return button;
    }));
    choose(selections[i]);
  }
  // Give visitors a full reading interval when they reach the examples.
  let automatic = !reducedMotion.matches;
  let visible = false;
  let hovering = false;
  let timer;
  function schedule() {
    clearTimeout(timer);
    if (!automatic || !visible || hovering || document.hidden) return;
    timer = setTimeout(() => {
      show(select.selectedIndex + 1);
      schedule();
    }, 10000);
  }
  function setRotation(on) {
    automatic = on;
    motionButton(rotate, on, on ? 'Pause automatic rotation' : 'Start automatic rotation');
    section.querySelectorAll('[aria-live]').forEach(el => el.setAttribute('aria-live', on ? 'off' : 'polite'));
    schedule();
  }
  function navigate(i) {
    setRotation(false);
    show(i);
  }
  byId('next').onclick = () => navigate(select.selectedIndex + 1);
  byId('prev').onclick = () => navigate(select.selectedIndex - 1);
  select.onchange = () => navigate(select.selectedIndex);
  rotate.onclick = () => setRotation(!automatic);
  for (const name of ['focusin', 'pointerdown']) {
    section.addEventListener(name, e => {
      if (!rotate.contains(e.target)) setRotation(false);
    });
  }
  const cell = section.querySelector('.cell');
  cell.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') { hovering = true; schedule(); }
  });
  cell.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.35;
    schedule();
  }, {threshold: 0.35}).observe(section);
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) setRotation(false);
  });
  setRotation(automatic);
  show(0);
  select.hidden = choices.hidden = section.querySelector('.controls').hidden = false;
}

function setupPlayer() {
  const song = byId('song');
  const button = byId('play');
  const error = byId('audioError');
  const g = byId('waveform').getContext('2d');
  // Amplitude peaks from the recording. The waveform doubles as a progress indicator.
  const peaks = [25, 11, 19, 15, 5, 20, 6, 24, 7, 27, 9, 23, 13, 13, 17, 5, 22, 6, 26, 9, 25, 11, 18, 15, 6, 20, 10, 28, 12, 27, 13, 27, 17, 17, 19, 13, 26, 13, 26, 12, 30, 16, 21, 18, 14, 24, 13, 25, 11, 31, 14, 24, 17, 16, 21, 14, 23, 13, 30, 13, 25, 15, 14, 5, 5, 4, 4, 5, 5, 4, 6, 5, 4, 4, 3];
  function render() {
    const playing = !song.paused && !song.ended;
    const duration = song.duration || 16.058;
    const time = song.ended ? 0 : song.currentTime;
    button.querySelector('span').textContent = playing ? 'Pause' : time ? 'Resume' : 'Play sample';
    button.querySelector('path').setAttribute('d', playing ? pauseIcon : playIcon);
    byId('elapsed').textContent = '0:' + String(Math.max(0, Math.round(duration - time))).padStart(2, '0');
    g.clearRect(0, 0, 600, 68);
    peaks.forEach((peak, i) => {
      g.fillStyle = i / peaks.length < time / duration ? '#ba381e' : '#899394';
      g.fillRect(i * 8, 34 - peak, 5, peak * 2);
    });
  }
  button.onclick = () => {
    if (!song.paused) return song.pause();
    error.hidden = true;
    song.play().catch(err => {
      if (err.name === 'AbortError') return;
      error.textContent = 'Sample unavailable. Please try again.';
      error.hidden = false;
    });
  };
  for (const event of ['timeupdate', 'play', 'pause', 'ended']) song.addEventListener(event, render);
  render();
  button.parentElement.hidden = false;
}

function setupPreview() {
  const song = byId('song');
  const preview = byId('preview');
  const motion = byId('motion');
  const zoom = byId('zoom');
  const player = byId('player');
  const instrument = player.parentElement;
  const dialog = instrument.querySelector('dialog');
  let animate = !reducedMotion.matches && !navigator.connection?.saveData;

  // The one-bar GIF is silent. The sample uses a single clock for picture and sound.
  function updatePreview() {
    const synced = song.videoWidth > 0 && !song.ended && (song.currentTime > 0 || !song.paused);
    const showVideo = synced && animate;
    preview.hidden = showVideo;
    if (!showVideo) {
      const src = animate ? zoom.getAttribute('href') : preview.dataset.still;
      if (preview.getAttribute('src') !== src) preview.src = src;
    }
    motion.hidden = showVideo;
    motionButton(motion, animate, animate ? 'Pause animation' : 'Show animation');
  }
  preview.onerror = () => {
    if (animate) {
      animate = false;
      updatePreview();
    }
  };
  const nearby = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    nearby.disconnect();
    updatePreview();
  }, {rootMargin: '240px 0px'});
  nearby.observe(instrument);
  motion.onclick = () => { animate = !animate; updatePreview(); };
  reducedMotion.addEventListener('change', () => {
    animate = !reducedMotion.matches;
    if (preview.hasAttribute('src')) updatePreview();
  });
  for (const event of ['loadeddata', 'playing', 'seeked', 'pause', 'ended', 'error']) {
    song.addEventListener(event, updatePreview);
  }

  if (!dialog.showModal) return;
  // Keep the same media element and play position in the expanded view.
  function movePlayer(parent, before = null) {
    if (parent.moveBefore) parent.moveBefore(player, before);
    else parent.insertBefore(player, before);
  }
  zoom.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (dialog.open) return dialog.close();
    instrument.style.height = instrument.offsetHeight + 'px';
    movePlayer(dialog);
    zoom.setAttribute('aria-label', 'Shrink GRV-8 player');
    dialog.showModal();
  };
  byId('closeImg').onclick = () => dialog.close();
  dialog.onclose = () => {
    movePlayer(instrument, dialog);
    instrument.style.height = '';
    zoom.setAttribute('aria-label', 'Enlarge GRV-8 player');
    zoom.focus({preventScroll:true});
  };
}
setupExamples();
setupPlayer();
setupPreview();
