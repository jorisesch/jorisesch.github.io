'use strict';

// Galileo Playground outputs for the expressions below. Only the camera and
// drawing happen here. The full expressions run in the linked Playground.
const plotCodes = [
  "r = sqrt(x^2 + y^2);\nplot3d(sin(r)/r, x,-10,10, y,-10,10)",
  "parametric3d(sin(t)+2*sin(2*t),\n  cos(t)-2*cos(2*t), -sin(3*t), t,0,2*pi)",
  "animate(2*sin(3*t), sin(4*t),\n        t, 0, 2*pi, 181)"
];

function setupPlots() {
  const canvas = byId('plot');
  const ctx = canvas.getContext('2d');
  const button = byId('plotMotion');
  const labels = [
    'Sombrero. Rings surround a single peak of height one at the center.',
    'Trefoil. One closed curve loops over and under itself at three crossings.',
    'Lissajous curve. A point moves through three horizontal cycles for every four vertical cycles.'
  ];
  const turn = Math.PI * 2;
  let width, height, kind = null, angle, tilt;
  let playing = !reducedMotion.matches, manuallyPaused = false;
  let visible = false, request, last, drag;

  // The mesh has quarter-turn and reflection symmetry. Recreate it once,
  // then paint the faces from back to front in the current view.
  const points = [], faces = [];
  const palette = [
    [-.22,[10,61,75]], [-.11,[34,127,132]], [-.01,[123,188,172]],
    [.1,[244,222,158]], [.27,[253,161,72]], [.62,[248,92,32]], [1,[176,40,14]]
  ];
  function color(z) {
    let i = 1;
    while (palette[i][0] < z) i++;
    const [low,a] = palette[i-1], [high,b] = palette[i];
    return 'rgb(' + a.map((v,j) => Math.round(v+(b[j]-v)*(z-low)/(high-low))) + ')';
  }
  for (let y = -20; y <= 20; y++) {
    for (let x = -20; x <= 20; x++) {
      const i = Math.max(Math.abs(x),Math.abs(y)), j = Math.min(Math.abs(x),Math.abs(y));
      const z = heights[i*(i+1)/2+j]/10000;
      const k = points.length;
      points.push({x:x/20,y:y/20,z});
      if (x > -20 && y > -20) {
        const a = points[k-42], b = points[k-41], c = points[k], d = points[k-1];
        faces.push({a,b,c,d,fill:color((a.z+b.z+c.z+d.z)/4)});
      }
    }
  }

  function surface() {
    const s = Math.sin(angle), c = Math.cos(angle);
    const rise = Math.sin(tilt), up = Math.cos(tilt);
    const top = Math.max(.84*up,1.415*rise), bottom = 1.415*rise + .035;
    const scale = Math.min((width-10)/2.83,(height-10)/(top+bottom));
    ctx.translate(width/2,height/2 + (top-bottom)*scale/2);
    for (const p of points) {
      p.depth = p.x*s + p.y*c;
      p.u = scale*(p.x*c - p.y*s);
      p.v = scale*(p.depth*rise - .84*p.z*up);
    }
    faces.sort((p,q) => p.a.depth-q.a.depth);
    ctx.strokeStyle = 'rgba(13,44,47,.52)';
    ctx.lineWidth = .52;
    ctx.lineJoin = 'round';
    for (const {a,b,c,d,fill} of faces) {
      ctx.beginPath();
      ctx.moveTo(a.u,a.v);
      ctx.lineTo(b.u,b.v);
      ctx.lineTo(c.u,c.v);
      ctx.lineTo(d.u,d.v);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
    }
  }

  // Sweep a circular cross section along the parametric curve. Recompute
  // the facing and lighting of each segment when the camera changes.
  const sides = 18;
  let tube;
  const makeTube = () => knot.map(([x,y,z],i) => {
    const before = knot[(i+knot.length-1)%knot.length], after = knot[(i+1)%knot.length];
    const [dx,dy,dz] = after.map((v,j) => v-before[j]);
    const h = Math.hypot(dx,dy), length = Math.hypot(h,dz);
    return Array.from({length:sides},(_,j) => {
      const u = Math.cos(turn*j/sides), v = Math.sin(turn*j/sides);
      const nx = (-dy*u-dx*dz*v/length)/h, ny = (dx*u-dy*dz*v/length)/h, nz = h*v/length;
      return {x:x+240*nx,y:y+240*ny,z:z+240*nz,nx,ny,nz};
    });
  });

  function trefoil() {
    if (!tube) tube = makeTube();
    const s = Math.sin(angle), c = Math.cos(angle);
    const rise = Math.sin(tilt), up = Math.cos(tilt);
    let low = Infinity, high = -Infinity;
    for (const ring of tube) {
      for (const p of ring) {
        const d = p.x*s+p.y*c, n = p.nx*s+p.ny*c;
        p.u = p.x*c-p.y*s;
        p.v = d*rise-p.z*up;
        p.depth = d*up+p.z*rise;
        p.normal = n*up+p.nz*rise;
        p.light = -.35*(p.nx*c-p.ny*s)-.6*(n*rise-p.nz*up)+.72*p.normal;
        low = Math.min(low,p.v);
        high = Math.max(high,p.v);
      }
    }
    const scale = Math.min((width-18)/6500,(height-12)/(high-low));
    ctx.translate(width/2,(height-(high+low)*scale)/2);
    ctx.scale(scale,scale);
    const mesh = [];
    tube.forEach((ring,i) => {
      const next = tube[(i+1)%tube.length];
      for (let j=0;j<sides;j++) {
        const k = (j+1)%sides;
        const a=ring[j], b=ring[k], c=next[k], d=next[j];
        if (a.normal+b.normal+c.normal+d.normal < -.05) continue;
        mesh.push({a,b,c,d,depth:(a.depth+b.depth+c.depth+d.depth)/4});
      }
    });
    mesh.sort((p,q) => p.depth-q.depth);
    ctx.lineJoin = 'round';
    ctx.lineWidth = .6/scale;
    for (const {a,b,c,d,depth} of mesh) {
      const l = Math.max(0,(a.light+b.light+c.light+d.light)/4);
      const t = .5+.5*Math.tanh((depth-250)/550);
      const base = [18+221*t,108-37*t,117-96*t];
      ctx.fillStyle = ctx.strokeStyle = 'rgb(' +
        base.map(v => Math.round(v*(.46+.67*l)+65*Math.pow(l,11))) + ')';
      ctx.beginPath();
      ctx.moveTo(a.u,a.v);
      ctx.lineTo(b.u,b.v);
      ctx.lineTo(c.u,c.v);
      ctx.lineTo(d.u,d.v);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function trace() {
    const n = path.length, frame = Math.floor(angle/turn*n)%n;
    const scale = Math.min((width-40)/4,(height-32)/2)/1000;
    ctx.translate(width/2,height/2);
    ctx.lineJoin = ctx.lineCap = 'round';
    // The same path and moving point as the Galileo animate figure.
    for (let i=0;i<n;i++) {
      const [x,y] = path[(frame+i)%n], [u,v] = path[(frame+i+1)%n];
      const t = i/n;
      ctx.strokeStyle = t>.85 ? '#e34a19' : 'rgb(' +
        [178-172*t,201-133*t,194-111*t].map(Math.round) + ')';
      ctx.lineWidth = 1.5 + 2.5*t;
      ctx.beginPath();
      ctx.moveTo(x*scale,-y*scale);
      ctx.lineTo(u*scale,-v*scale);
      ctx.stroke();
    }
    const [x,y] = path[frame];
    ctx.beginPath();
    ctx.arc(x*scale,-y*scale,6,0,turn);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fffaf1';
    ctx.stroke();
    ctx.fillStyle = '#d33f15';
    ctx.fill();
  }

  function paint() {
    if (kind === null || !width || !height) return;
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    ctx.clearRect(0,0,width,height);
    [surface, trefoil, trace][kind]();
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(2,Math.max(1.5,window.devicePixelRatio));
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    paint();
  }
  function tick(now) {
    if (now-last >= 1000/30-1) {
      const dt = Math.min(100,now-last)/1000;
      last = now;
      angle = (angle+dt*[.24,.54,turn/6][kind])%turn;
      paint();
    }
    request = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(request);
    motionButton(button,playing,playing ? 'Pause plot' : 'Play plot');
    if (kind === null || !playing || !visible || document.hidden) return;
    last = performance.now();
    request = requestAnimationFrame(tick);
  }
  button.onclick = () => {
    playing = !playing;
    manuallyPaused = !playing;
    sync();
  };
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
  document.addEventListener('visibilitychange',sync);
  reducedMotion.addEventListener('change',() => {
    if (reducedMotion.matches) { playing = false; sync(); }
  });
  function adjust(dx,dy) {
    playing = false;
    angle = ((angle+dx)%turn+turn)%turn;
    tilt = Math.max(.15,Math.min(1.55,tilt+dy));
    sync();
    paint();
  }
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = e;
  };
  canvas.onpointermove = e => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    adjust((e.clientX-drag.clientX)*turn/width,(drag.clientY-e.clientY)*Math.PI/height);
    drag = e;
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onkeydown = e => {
    const delta = {ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];
    if (!delta && e.key !== ' ') return;
    if (kind === 2 && delta && !delta[0]) return;
    e.preventDefault();
    if (delta) adjust(...delta);
    else button.click();
  };

  return i => {
    if (i !== null && i !== kind && !manuallyPaused && !reducedMotion.matches) playing = true;
    kind = i;
    byId('plotBox').hidden = i === null;
    byId('guidance').textContent = i === null ? 'Precomputed with Galileo' :
      i === 2 ? 'Drag to trace' : 'Drag to rotate';
    if (i !== null) {
      canvas.setAttribute('aria-label',labels[i] + ' Use the arrow keys to explore. Space toggles motion.');
      angle = [.65,.03,.45][i];
      tilt = i === 0 ? .35 : 1.12;
      resize();
    }
    sync();
  };
}

// plot3d: one octant of the symmetric 41 × 41 grid, in 1/10000 units.
// Use Galileo's limit(sin(t)/t,t,0) = 1 at the removable singularity.
const heights = [10000,9589,9187,8415,8043,6985,6650,6324,5398,4018,4546,4278,3518,2394,1089,2394,2189,1612,769,-187,-1086,470,329,-65,-629,-1241,-1771,-2102,-1002,-1086,-1313,-1623,-1927,-2131,-2158,-1964,-1892,-1927,-2016,-2117,-2172,-2120,-1918,-1550,-1036,-2172,-2171,-2158,-2107,-1985,-1761,-1419,-965,-431,127,-1918,-1894,-1816,-1674,-1452,-1143,-749,-293,187,638,1002,-1283,-1248,-1143,-965,-714,-396,-29,359,727,1032,1228,1282,-466,-431,-327,-159,65,331,615,886,1110,1251,1279,1179,951,331,359,440,567,727,904,1073,1207,1278,1263,1147,927,618,251,939,955,1002,1073,1154,1228,1276,1277,1214,1073,852,561,221,-133,-462,1251,1255,1267,1280,1283,1263,1207,1102,939,717,443,133,-186,-483,-722,-872,1237,1231,1214,1179,1121,1031,903,731,517,265,-10,-288,-544,-750,-879,-912,-840,939,927,890,826,731,604,443,251,33,-199,-429,-636,-798,-894,-908,-832,-668,-432,458,443,399,325,221,90,-65,-238,-418,-592,-743,-855,-910,-896,-806,-642,-416,-150,126,-79,-93,-133,-199,-288,-395,-514,-636,-750,-842,-900,-911,-864,-756,-587,-369,-118,141,380,568,-544,-554,-582,-627,-685,-750,-814,-869,-905,-912,-879,-801,-674,-500,-288,-53,186,403,576,683,707];

// parametric3d: every third vertex. animate: all frames except the repeated end.
// Both use 1/1000 units. Projections below fit the data to the canvas.
const knot = [[0,-1000,0],[157,-997,-94],[313,-986,-187],[469,-969,-279],[623,-945,-368],[774,-914,-454],[924,-877,-536],[1070,-834,-613],[1212,-784,-685],[1351,-728,-750],[1485,-667,-809],[1614,-600,-861],[1737,-528,-905],[1855,-451,-941],[1967,-370,-969],[2072,-285,-988],[2170,-195,-998],[2262,-103,-1000],[2345,-7,-992],[2422,91,-976],[2490,191,-951],[2550,293,-918],[2602,396,-876],[2646,499,-827],[2681,603,-771],[2707,707,-707],[2725,810,-637],[2734,912,-562],[2735,1012,-482],[2727,1110,-397],[2711,1206,-309],[2687,1298,-218],[2654,1387,-125],[2613,1473,-31],[2565,1553,63],[2509,1630,156],[2446,1701,249],[2376,1766,339],[2299,1826,426],[2216,1880,509],[2127,1927,588],[2032,1968,661],[1932,2001,729],[1827,2028,790],[1719,2047,844],[1606,2059,891],[1489,2063,930],[1370,2059,960],[1249,2047,982],[1125,2027,996],[1000,2000,1000],[874,1965,996],[747,1921,982],[621,1870,960],[495,1812,930],[370,1746,891],[246,1672,844],[124,1592,790],[5,1504,729],[-111,1410,661],[-225,1309,588],[-334,1202,509],[-439,1090,426],[-540,972,339],[-636,849,249],[-727,722,156],[-812,590,63],[-892,454,-31],[-965,316,-125],[-1032,174,-218],[-1093,30,-309],[-1147,-116,-397],[-1194,-263,-482],[-1234,-411,-562],[-1267,-559,-637],[-1293,-707,-707],[-1312,-855,-771],[-1323,-1001,-827],[-1327,-1145,-876],[-1324,-1288,-918],[-1314,-1427,-951],[-1297,-1563,-976],[-1274,-1696,-992],[-1244,-1824,-1000],[-1207,-1948,-998],[-1164,-2067,-988],[-1115,-2180,-969],[-1061,-2287,-941],[-1001,-2388,-905],[-936,-2482,-861],[-867,-2569,-809],[-793,-2649,-750],[-715,-2721,-685],[-633,-2786,-613],[-549,-2842,-536],[-462,-2890,-454],[-372,-2929,-368],[-281,-2960,-279],[-188,-2982,-187],[-94,-2996,-94],[0,-3000,0],[94,-2996,94],[188,-2982,187],[281,-2960,279],[372,-2929,368],[462,-2890,454],[549,-2842,536],[633,-2786,613],[715,-2721,685],[793,-2649,750],[867,-2569,809],[936,-2482,861],[1001,-2388,905],[1061,-2287,941],[1115,-2180,969],[1164,-2067,988],[1207,-1948,998],[1244,-1824,1000],[1274,-1696,992],[1297,-1563,976],[1314,-1427,951],[1324,-1288,918],[1327,-1145,876],[1323,-1001,827],[1312,-855,771],[1293,-707,707],[1267,-559,637],[1234,-411,562],[1194,-263,482],[1147,-116,397],[1093,30,309],[1032,174,218],[965,316,125],[892,454,31],[812,590,-63],[727,722,-156],[636,849,-249],[540,972,-339],[439,1090,-426],[334,1202,-509],[225,1309,-588],[111,1410,-661],[-5,1504,-729],[-124,1592,-790],[-246,1672,-844],[-370,1746,-891],[-495,1812,-930],[-621,1870,-960],[-747,1921,-982],[-874,1965,-996],[-1000,2000,-1000],[-1125,2027,-996],[-1249,2047,-982],[-1370,2059,-960],[-1489,2063,-930],[-1606,2059,-891],[-1719,2047,-844],[-1827,2028,-790],[-1932,2001,-729],[-2032,1968,-661],[-2127,1927,-588],[-2216,1880,-509],[-2299,1826,-426],[-2376,1766,-339],[-2446,1701,-249],[-2509,1630,-156],[-2565,1553,-63],[-2613,1473,31],[-2654,1387,125],[-2687,1298,218],[-2711,1206,309],[-2727,1110,397],[-2735,1012,482],[-2734,912,562],[-2725,810,637],[-2707,707,707],[-2681,603,771],[-2646,499,827],[-2602,396,876],[-2550,293,918],[-2490,191,951],[-2422,91,976],[-2345,-7,992],[-2262,-103,1000],[-2170,-195,998],[-2072,-285,988],[-1967,-370,969],[-1855,-451,941],[-1737,-528,905],[-1614,-600,861],[-1485,-667,809],[-1351,-728,750],[-1212,-784,685],[-1070,-834,613],[-924,-877,536],[-774,-914,454],[-623,-945,368],[-469,-969,279],[-313,-986,187],[-157,-997,94]];
const path = [[0,0],[209,139],[416,276],[618,407],[813,530],[1000,643],[1176,743],[1338,829],[1486,899],[1618,951],[1732,985],[1827,999],[1902,995],[1956,970],[1989,927],[2000,866],[1989,788],[1956,695],[1902,588],[1827,469],[1732,342],[1618,208],[1486,70],[1338,-70],[1176,-208],[1000,-342],[813,-469],[618,-588],[416,-695],[209,-788],[0,-866],[-209,-927],[-416,-970],[-618,-995],[-813,-999],[-1000,-985],[-1176,-951],[-1338,-899],[-1486,-829],[-1618,-743],[-1732,-643],[-1827,-530],[-1902,-407],[-1956,-276],[-1989,-139],[-2000,0],[-1989,139],[-1956,276],[-1902,407],[-1827,530],[-1732,643],[-1618,743],[-1486,829],[-1338,899],[-1176,951],[-1000,985],[-813,999],[-618,995],[-416,970],[-209,927],[0,866],[209,788],[416,695],[618,588],[813,469],[1000,342],[1176,208],[1338,70],[1486,-70],[1618,-208],[1732,-342],[1827,-469],[1902,-588],[1956,-695],[1989,-788],[2000,-866],[1989,-927],[1956,-970],[1902,-995],[1827,-999],[1732,-985],[1618,-951],[1486,-899],[1338,-829],[1176,-743],[1000,-643],[813,-530],[618,-407],[416,-276],[209,-139],[0,0],[-209,139],[-416,276],[-618,407],[-813,530],[-1000,643],[-1176,743],[-1338,829],[-1486,899],[-1618,951],[-1732,985],[-1827,999],[-1902,995],[-1956,970],[-1989,927],[-2000,866],[-1989,788],[-1956,695],[-1902,588],[-1827,469],[-1732,342],[-1618,208],[-1486,70],[-1338,-70],[-1176,-208],[-1000,-342],[-813,-469],[-618,-588],[-416,-695],[-209,-788],[0,-866],[209,-927],[416,-970],[618,-995],[813,-999],[1000,-985],[1176,-951],[1338,-899],[1486,-829],[1618,-743],[1732,-643],[1827,-530],[1902,-407],[1956,-276],[1989,-139],[2000,0],[1989,139],[1956,276],[1902,407],[1827,530],[1732,643],[1618,743],[1486,829],[1338,899],[1176,951],[1000,985],[813,999],[618,995],[416,970],[209,927],[0,866],[-209,788],[-416,695],[-618,588],[-813,469],[-1000,342],[-1176,208],[-1338,70],[-1486,-70],[-1618,-208],[-1732,-342],[-1827,-469],[-1902,-588],[-1956,-695],[-1989,-788],[-2000,-866],[-1989,-927],[-1956,-970],[-1902,-995],[-1827,-999],[-1732,-985],[-1618,-951],[-1486,-899],[-1338,-829],[-1176,-743],[-1000,-643],[-813,-530],[-618,-407],[-416,-276],[-209,-139]];
