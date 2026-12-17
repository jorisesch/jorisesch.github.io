'use strict';

// These comparisons use results from Galileo. Each link replays the selected input in
// the full Playground, so this page never needs to download a maths engine.
const byId = id => document.getElementById(id);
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
  const select = byId('example');
  const choices = byId('choices');
  const selections = examples.map(() => 0);
  examples.forEach(({topic}, i) => select.add(new Option(topic, i)));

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
  const count = n => String(n).padStart(2, '0');
  function show(n) {
    const i = (n + examples.length) % examples.length;
    const item = examples[i];
    select.selectedIndex = i;
    byId('count').textContent = 'Example ' + count(i+1) + ' / ' + count(examples.length);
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
  byId('next').onclick = () => show(select.selectedIndex + 1);
  byId('prev').onclick = () => show(select.selectedIndex - 1);
  select.onchange = () => show(select.selectedIndex);
  show(0);
  select.hidden = choices.hidden = document.querySelector('.arrows').hidden = false;
}

function setupPlayer() {
  const song = byId('song');
  const seek = byId('seek');
  const cues = [...document.querySelectorAll('#cues button')];
  const peaks = [19.2, 16.1, 8.5, 4.5, 14.8, 19.2, 11.5, 5.9, 3.5, 19.9, 15.3, 7.9, 4.5, 16.6, 18.4, 10.7, 5.6, 3.6, 20.6, 14.4, 7.3, 4.0, 17.6, 17.7, 10.0, 5.2, 10.1, 20.3, 13.4, 6.9, 4.0, 18.4, 16.9, 9.3, 5.0, 12.3, 20.0, 12.6, 6.6, 3.8, 19.2, 16.1, 8.7, 4.9, 14.1, 19.4, 11.9, 7.3, 4.5, 20.0, 15.3, 9.0, 7.4, 18.5, 21.5, 13.9, 9.5, 11.3, 20.8, 15.0, 9.8, 10.5, 20.7, 20.8, 12.8, 10.1, 13.2, 20.6, 14.5, 10.0, 10.2, 21.5, 20.2, 11.3, 10.1, 14.7, 20.2, 13.7, 9.1, 10.8, 22.7, 18.7, 12.1, 10.0, 16.2, 19.4, 13.6, 9.1, 10.6, 23.2, 18.3, 10.6, 10.0, 17.1, 18.9, 12.6, 8.7, 11.5, 24.0, 17.1, 10.5, 10.5, 18.1, 17.9, 12.7, 8.8, 12.5, 23.8, 16.2, 10.1, 10.6, 18.7, 17.7, 10.6, 9.7, 15.9, 23.1, 15.4, 10.3, 11.0, 19.3, 16.9, 11.7, 9.4, 10.6, 4.8, 3.9, 3.6, 3.8, 3.6, 3.4, 3.3, 3.3, 3.3, 3.5, 3.5, 3.6, 3.5, 3.4, 3.4, 4.6, 3.5, 4.1, 3.9, 3.1, 3.0, 2.8, 2.6, 2.4, 2.2];
  const canvas = byId('waveform');
  canvas.width = 1200;
  canvas.height = 100;
  const g = canvas.getContext('2d');
  g.scale(2, 2);
  const drop = Number(byId('dropCue').dataset.time);
  const build = Number(byId('buildCue').dataset.time);
  const end = Number(byId('breakCue').dataset.time);
  const pauseIcon = 'M4 3H8V17H4Z M12 3H16V17H12Z';
  const playIcon = 'M5 2L18 10 5 18Z';
  const clock = t => '0:' + String(Math.floor(t)).padStart(2,'0');
  const playing = () => !song.paused && !song.ended;

  function render() {
    const now = song.currentTime;
    const duration = song.duration || Number(seek.max);
    const fraction = now / duration;
    const atDrop = playing() && now >= drop && now < end;
    const atBuild = playing() && now >= build && now < drop;
    byId('dropText').textContent = atDrop ? 'Pause' : 'Play the drop';
    byId('buildPlay').textContent = atBuild ? 'Pause build' : 'Start with the build';
    byId('dropPlay').setAttribute('aria-pressed', String(atDrop));
    byId('buildPlay').setAttribute('aria-pressed', String(atBuild));
    byId('dropIcon').setAttribute('d', atDrop ? pauseIcon : playIcon);
    byId('playIcon').setAttribute('d', playing() ? pauseIcon : playIcon);
    byId('play').setAttribute('aria-label', playing() ? 'Pause First Light' : 'Play First Light');
    byId('elapsed').textContent = clock(now) + ' / ' + clock(duration);
    seek.value = now;
    seek.setAttribute('aria-valuetext', clock(now) + ' of ' + clock(duration));
    const current = cues.filter(c => Number(c.dataset.time) <= now).pop();
    cues.forEach(c => c.setAttribute('aria-pressed', String(c === current && !song.ended && (now>0 || playing()))));
    g.clearRect(0, 0, 600, 50);
    peaks.forEach((v,i) => {
      const t = i / peaks.length;
      const featured = t*duration >= drop && t*duration < end;
      g.fillStyle = t < fraction ? '#ba381e' : (featured ? '#dd7853' : '#818d93');
      g.fillRect(i*4,25-v,2.4,v*2);
    });
    if (fraction>0 && fraction<1) {
      g.fillStyle = '#1b292e';
      g.fillRect(fraction*598,0,2,50);
    }
  }
  function play(t) {
    byId('audioError').hidden = true;
    if (t !== undefined) song.currentTime = t;
    song.play().catch(err => {
      if (err.name === 'AbortError') return;
      byId('audioError').textContent = 'Audio unavailable. Try playing the track again.';
      byId('audioError').hidden = false;
    });
  }
  for (const cue of cues) cue.onclick = () => play(Number(cue.dataset.time));
  byId('play').onclick = () => playing() ? song.pause() : play();
  byId('dropPlay').onclick = () => playing() && song.currentTime >= drop && song.currentTime < end ? song.pause() : play(drop);
  byId('buildPlay').onclick = () => playing() && song.currentTime >= build && song.currentTime < drop ? song.pause() : play(build);
  song.onloadedmetadata = () => {seek.max = song.duration; render();};
  for (const name of ['timeupdate','seeked','play','pause','ended']) song.addEventListener(name, render);
  seek.oninput = () => {
    const t = Number(seek.value);
    if (!song.readyState && song.networkState === 0) song.load();
    song.currentTime = t;
    render();
  };
  render();
  song.controls = false;
  document.querySelector('.deck').hidden = document.querySelector('.listen').hidden = false;
}

const dialog = document.querySelector('dialog');
if (dialog.showModal) {
  byId('zoom').onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    byId('large').replaceChildren(byId('zoom').querySelector('img').cloneNode());
    dialog.showModal();
  };
  byId('closeImg').onclick = () => dialog.close();
}
setupExamples();
setupPlayer();
