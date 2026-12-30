// Frostline Curling — match flow and input. You skip Crimson against the
// Aurora AI (or a friend on the same keyboard): aim with the mouse, choose
// your curl, charge the weight, deliver, then sweep your stone home.
// Ends, hammer, scoring and the win/lose flow all live here.
'use strict';
window.FC = window.FC || {};

(function () {
  const S = FC.SHEET;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const rng = FC.makeRng(Number(params.get('seed')) || (Date.now() % 1000000007));

  const G = {
    state: 'title', mode: 'ai', totalEnds: FC.DEFAULT_ENDS, end: 1,
    scores: [0, 0], endScores: [[], []], hammer: 1, currentTeam: 0,
    stones: [], stonesThrown: [0, 0], delivered: null,
    aimAngle: 0, curlDir: -1, power: 0.37, chargeDir: 1,
    sweeping: false, humanSweeping: false,
    brush: { x: 0, y: 0, angle: 0, visible: false },
    trail: [], particles: [], stoneTrack: [],
    message: null, buttons: [], mouse: { x: -99, y: -99 },
    muted: false, aiTimer: 0, aiPlan: null, settleTimer: 0,
    lastEndText: '', matchEndText: '', frozen: false, nextStoneId: 1,
    keys: {}, mouseDown: false,
  };
  window.__frostline = G;

  function isHuman(team) { return G.mode === '2p' || team === 0; }
  function say(text, team, seconds) {
    G.message = { text, team, until: performance.now() / 1000 + (seconds || 2.2) };
  }

  function makeStone(team, x, y) {
    return {
      id: G.nextStoneId++, team, x, y, vx: 0, vy: 0,
      angle: rng() * Math.PI * 2, curlDir: -1, spin: 0,
      out: false, touched: false,
    };
  }

  // ---------- match flow ----------
  function newMatch(mode, ends) {
    G.mode = mode; G.totalEnds = ends; G.end = 1;
    G.scores = [0, 0]; G.endScores = [[], []];
    G.hammer = 1; // Azure holds last stone in the first end; Crimson leads off.
    setupEnd();
    say('End 1 — Crimson to deliver', 0, 2.4);
  }

  function setupEnd() {
    G.stones = []; G.stonesThrown = [0, 0];
    G.trail = []; G.particles = []; G.stoneTrack = [];
    G.currentTeam = 1 - G.hammer;
    nextStone();
  }

  function nextStone() {
    if (G.stonesThrown[0] >= FC.STONES_PER_END && G.stonesThrown[1] >= FC.STONES_PER_END) {
      finishEnd(); return;
    }
    if (G.stonesThrown[G.currentTeam] >= FC.STONES_PER_END) G.currentTeam = 1 - G.currentTeam;
    const st = makeStone(G.currentTeam, S.hackX, S.hackY);
    G.stones.push(st);
    G.delivered = st;
    G.aimAngle = Math.atan2(S.houseY - S.hackY, S.houseX - S.hackX);
    G.curlDir = G.currentTeam === 0 ? -1 : 1;
    G.power = 0.37; G.chargeDir = 1;
    G.stoneTrack = [];
    if (isHuman(G.currentTeam)) {
      G.state = 'aim';
    } else {
      G.state = 'ai';
      G.aiTimer = 1.15;
      G.aiPlan = FC.ai.planShot({
        stones: G.stones.filter(s => s !== st), team: G.currentTeam,
        stonesLeft: FC.STONES_PER_END - G.stonesThrown[G.currentTeam],
        scoreDiff: G.scores[G.currentTeam] - G.scores[1 - G.currentTeam],
        end: G.end, totalEnds: G.totalEnds, rng,
      });
      G.aimAngle = G.aiPlan.angle;
      G.curlDir = G.aiPlan.curlDir;
      G.power = (G.aiPlan.power - FC.PHYS.minPowerSpeed) /
        (FC.PHYS.maxPowerSpeed - FC.PHYS.minPowerSpeed);
    }
    setButtons();
  }

  function deliver(angle, speed, curlDir) {
    const st = G.delivered;
    st.vx = Math.cos(angle) * speed;
    st.vy = Math.sin(angle) * speed;
    st.curlDir = curlDir;
    st.touched = false;
    G.stonesThrown[G.currentTeam]++;
    G.state = 'slide';
    G.settleTimer = 0;
    G.stoneTrack = [{ x: st.x, y: st.y }];
    FC.audio.unlock(); FC.audio.release();
    setButtons();
  }

  function finishDelivery() {
    const st = G.delivered;
    FC.physics.cullOutOfBounds(G.stones);
    if (st && !st.out && !st.touched && st.x < S.hogX) {
      st.out = true;
      say('Hogged! Short of the hog line', G.currentTeam, 2.0);
    } else if (st && st.out) {
      say('Through the house and out!', G.currentTeam, 1.8);
    } else if (st && FC.dist(st.x, st.y, S.houseX, S.houseY) < 34) {
      say('Right on the button!', G.currentTeam, 2.0);
    }
    G.brush.visible = false;
    G.sweeping = false;
    FC.audio.setSlide(0, false);
    G.currentTeam = 1 - G.currentTeam;
    nextStone();
  }

  function scoreEnd() {
    const inHouse = G.stones
      .filter(st => !st.out)
      .map(st => ({ st, d: FC.dist(st.x, st.y, S.houseX, S.houseY) }))
      .filter(e => e.d <= S.houseR + FC.STONE_R)
      .sort((a, b) => a.d - b.d);
    if (!inHouse.length) return { team: -1, points: 0 };
    const team = inHouse[0].st.team;
    const oppBest = (inHouse.find(e => e.st.team !== team) || { d: Infinity }).d;
    const points = inHouse.filter(e => e.st.team === team && e.d < oppBest).length;
    return { team, points };
  }

  function finishEnd() {
    const { team, points } = scoreEnd();
    G.endScores[0][G.end - 1] = team === 0 ? points : 0;
    G.endScores[1][G.end - 1] = team === 1 ? points : 0;
    if (team >= 0) {
      G.scores[team] += points;
      G.hammer = 1 - team; // scoring team gives up last stone
      G.lastEndText = FC.TEAMS[team].name + ' scores ' + points + (points === 1 ? ' point' : ' points');
    } else {
      G.lastEndText = 'Blank end — no score';
      // Hammer stays where it is on a blank.
    }
    const tied = G.scores[0] === G.scores[1];
    if (G.end >= G.totalEnds && tied) {
      G.totalEnds++; // extra end to break the tie
      G.lastEndText += ' · extra end!';
    }
    if (G.end >= G.totalEnds) {
      G.state = 'matchEnd';
      const winner = G.scores[0] > G.scores[1] ? 0 : 1;
      G.matchEndText = G.mode === 'ai'
        ? (winner === 0 ? 'You out-skipped the Aurora AI. The sheet is yours!'
                        : 'The Aurora AI takes this one — run it back?')
        : FC.TEAMS[winner].name + ' takes the bragging rights tonight.';
      FC.audio.fanfare();
      burst(S.houseX, S.houseY, 90);
    } else {
      G.state = 'endScore';
      FC.audio.score(team === 0 || G.mode === '2p');
    }
    G.delivered = null;
    setButtons();
  }

  function burst(x, y, n) {
    const cols = ['rgba(255,209,102,', 'rgba(87,182,255,', 'rgba(255,90,110,', 'rgba(61,220,151,'];
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2, sp = 60 + rng() * 260;
      G.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
        r: 2 + rng() * 3.4, life: 0.9 + rng() * 0.8, col: cols[i % cols.length],
      });
    }
  }

  // ---------- buttons ----------
  function setButtons() {
    G.buttons = [];
    if (G.state === 'title') {
      G.buttons = [
        { id: 'vsai', x: 112, y: 492, w: 262, h: 60, label: '▶  VS AURORA AI', sub: 'You skip Crimson', primary: true },
        { id: '2p', x: 392, y: 492, w: 262, h: 60, label: '2 PLAYERS', sub: 'Same keyboard & mouse' },
        { id: 'ends', x: 252, y: 562, w: 262, h: 38, label: 'Match length: ' + G.totalEnds + ' ends' },
      ];
    } else if (G.state === 'endScore') {
      G.buttons = [{ id: 'next', x: (FC.W - 300) / 2, y: 470, w: 300, h: 56,
        label: 'END ' + (G.end + 1) + '  ▶', sub: FC.TEAMS[1 - G.hammer].name + ' to deliver first', primary: true }];
    } else if (G.state === 'matchEnd') {
      G.buttons = [
        { id: 'again', x: (FC.W - 300) / 2, y: 478, w: 300, h: 56, label: '↻  PLAY AGAIN', primary: true },
        { id: 'menu', x: (FC.W - 300) / 2, y: 544, w: 300, h: 44, label: 'Change mode' },
      ];
    }
  }

  function pressButton(id) {
    FC.audio.unlock(); FC.audio.click();
    if (id === 'vsai') newMatch('ai', G.totalEnds);
    else if (id === '2p') newMatch('2p', G.totalEnds);
    else if (id === 'ends') {
      G.totalEnds = G.totalEnds === 2 ? 4 : G.totalEnds === 4 ? 8 : 2;
      setButtons();
    } else if (id === 'next') {
      G.end++; setupEnd();
      say('End ' + G.end + ' — ' + FC.TEAMS[G.currentTeam].name + ' to deliver', G.currentTeam, 2.2);
    } else if (id === 'again') newMatch(G.mode, G.totalEnds);
    else if (id === 'menu') toTitle();
  }

  function toTitle() {
    G.state = 'title'; G.end = 1; G.scores = [0, 0];
    G.endScores = [[], []]; G.hammer = 1; G.currentTeam = 0;
    G.stonesThrown = [3, 3]; G.trail = []; G.particles = []; G.stoneTrack = [];
    G.stones = [
      makeStone(1, S.houseX - 12, S.houseY - 16),
      makeStone(0, S.houseX + 44, S.houseY + 30),
      makeStone(1, S.houseX - 62, S.houseY + 52),
      makeStone(0, S.houseX - 196, S.houseY - 34),
      makeStone(1, S.houseX + 96, S.houseY - 58),
    ];
    G.delivered = null; G.message = null;
    setButtons();
  }

  // ---------- update ----------
  function update(dt, time) {
    // Trail and particles always breathe, even on overlays.
    for (const p of G.trail) p.life -= dt * (G.frozen ? 0.04 : 0.5);
    G.trail = G.trail.filter(p => p.life > 0);
    for (const p of G.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt;
    }
    G.particles = G.particles.filter(p => p.life > 0);
    if (G.frozen) return;

    if (G.state === 'charge') {
      G.power += G.chargeDir * dt * 0.82;
      if (G.power >= 1) { G.power = 1; G.chargeDir = -1; }
      if (G.power <= 0.04) { G.power = 0.04; G.chargeDir = 1; }
    } else if (G.state === 'ai') {
      G.aiTimer -= dt;
      if (G.aiTimer <= 0 && G.aiPlan) {
        say(G.aiPlan.call, G.currentTeam, 1.7);
        deliver(G.aiPlan.angle, G.aiPlan.power, G.aiPlan.curlDir);
      }
    } else if (G.state === 'slide') {
      const st = G.delivered;
      const human = isHuman(G.currentTeam);
      G.humanSweeping = human;
      G.sweeping = human
        ? (G.keys[' '] || G.mouseDown)
        : FC.ai.wantsSweep(st, G.aiPlan ? G.aiPlan.kind : 'draw');
      const events = FC.physics.step(G.stones, st, G.sweeping, dt);
      for (const ev of events) {
        FC.audio.clack(ev.strength);
        for (let i = 0; i < 4 + ev.strength * 10; i++) {
          const a = rng() * Math.PI * 2, sp = 30 + rng() * 130 * ev.strength;
          G.particles.push({ x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            r: 1.4 + rng() * 2, life: 0.35 + rng() * 0.3, col: 'rgba(220,242,255,' });
        }
        if (ev.strength > 0.45) say('CRACK! What a hit!', G.currentTeam, 1.4);
      }
      FC.physics.cullOutOfBounds(G.stones);
      const sp = FC.physics.speedOf(st);
      FC.audio.setSlide(sp, G.sweeping && sp > 0);
      // Brush rides just ahead of the stone; sweeping lays the polished trail.
      if (sp > 0) {
        const dirx = st.vx / sp, diry = st.vy / sp;
        G.brush.x = st.x + dirx * (FC.STONE_R + 17);
        G.brush.y = st.y + diry * (FC.STONE_R + 17);
        G.brush.angle = Math.atan2(diry, dirx);
        G.brush.visible = true;
        if (G.sweeping) {
          G.trail.push({ x: G.brush.x, y: G.brush.y, angle: G.brush.angle,
            sway: Math.sin(time * 26) * 7, life: 1 });
          if (G.trail.length > 240) G.trail.shift();
          if (rng() < 0.75) {
            G.particles.push({ x: G.brush.x + (rng() - 0.5) * 34, y: G.brush.y + (rng() - 0.5) * 34,
              vx: (rng() - 0.5) * 60, vy: (rng() - 0.5) * 60,
              r: 1.2 + rng() * 2, life: 0.4, col: 'rgba(200,240,255,' });
          }
        }
        const last = G.stoneTrack[G.stoneTrack.length - 1];
        if (!last || FC.dist(st.x, st.y, last.x, last.y) > 14) {
          G.stoneTrack.push({ x: st.x, y: st.y });
        }
      } else {
        G.brush.visible = false;
      }
      if (!FC.physics.anyMoving(G.stones)) {
        G.settleTimer += dt;
        if (G.settleTimer > 0.55) finishDelivery();
      } else G.settleTimer = 0;
    }
  }

  // ---------- input ----------
  function canvasPos(ev) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * FC.W / r.width,
      y: (ev.clientY - r.top) * FC.H / r.height,
    };
  }
  function buttonAt(p) {
    return G.buttons.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  }
  function startCharge() {
    if (G.state !== 'aim') return;
    G.state = 'charge'; G.power = 0.04; G.chargeDir = 1;
    FC.audio.unlock();
  }
  function releaseCharge() {
    if (G.state !== 'charge') return;
    const speed = FC.lerp(FC.PHYS.minPowerSpeed, FC.PHYS.maxPowerSpeed, G.power);
    deliver(G.aimAngle, speed, G.curlDir);
  }

  canvas.addEventListener('mousemove', ev => {
    G.mouse = canvasPos(ev);
    if (G.state === 'aim') {
      const a = Math.atan2(G.mouse.y - S.hackY, G.mouse.x - S.hackX);
      G.aimAngle = FC.clamp(a, -0.17, 0.17);
    }
  });
  canvas.addEventListener('mousedown', ev => {
    G.mouse = canvasPos(ev);
    const b = buttonAt(G.mouse);
    if (b) { pressButton(b.id); return; }
    G.mouseDown = true;
    startCharge();
  });
  window.addEventListener('mouseup', () => {
    G.mouseDown = false;
    releaseCharge();
  });
  window.addEventListener('keydown', ev => {
    const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(ev.key)) ev.preventDefault();
    if (ev.repeat && ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
    G.keys[key] = true;
    FC.audio.unlock();
    if (key === 'm') { G.muted = FC.audio.toggleMute(); return; }
    if (key === 'r' && G.state !== 'title') { newMatch(G.mode, G.totalEnds); return; }
    if (G.state === 'aim' || G.state === 'charge') {
      if (ev.key === 'ArrowLeft') G.aimAngle = FC.clamp(G.aimAngle - 0.0045, -0.17, 0.17);
      if (ev.key === 'ArrowRight') G.aimAngle = FC.clamp(G.aimAngle + 0.0045, -0.17, 0.17);
      if (key === 'a') G.curlDir = -1;
      if (key === 'd') G.curlDir = 1;
    }
    if (ev.key === ' ' || ev.key === 'Enter') {
      if (G.state === 'title' && ev.key === 'Enter') pressButton('vsai');
      else if (G.state === 'endScore') pressButton('next');
      else if (G.state === 'matchEnd' && ev.key === 'Enter') pressButton('again');
      else if (ev.key === ' ') startCharge();
    }
  });
  window.addEventListener('keyup', ev => {
    const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    G.keys[key] = false;
    if (ev.key === ' ') releaseCharge();
  });

  // ---------- screenshot scenes (?shot=cover|aim|takeout|score) ----------
  // Real game states, frozen mid-action, so screenshots are deterministic.
  function shotStone(team, x, y, angle) {
    const st = makeStone(team, x, y);
    if (angle !== undefined) st.angle = angle;
    G.stones.push(st);
    return st;
  }
  function layTrail(points) {
    G.trail = points.map((p, i) => ({
      x: p[0], y: p[1], angle: p[2] || 0.06,
      sway: Math.sin(i * 1.7) * 7, life: 0.35 + 0.65 * (i / points.length),
    }));
  }
  function setupShot(name) {
    G.frozen = true;
    G.mode = 'ai'; G.totalEnds = 4;
    if (name === 'aim') {
      G.state = 'aim'; G.end = 2; G.scores = [2, 2]; G.hammer = 1;
      G.currentTeam = 0; G.stonesThrown = [2, 3];
      shotStone(1, S.houseX - 16, S.houseY - 22, 0.4);
      shotStone(0, S.houseX + 52, S.houseY + 34, 2.2);
      shotStone(1, S.houseX - 74, S.houseY + 58, 1.1);
      shotStone(0, S.houseX - 208, S.houseY - 40, 2.8);
      shotStone(1, S.houseX + 104, S.houseY - 66, 0.9);
      G.delivered = shotStone(0, S.hackX, S.hackY, 0.2);
      G.aimAngle = 0.074; G.curlDir = -1; G.power = 0.395;
      say('Draw to the button!', 0, 999);
    } else if (name === 'takeout') {
      G.state = 'slide'; G.end = 4; G.scores = [5, 5]; G.hammer = 0;
      G.currentTeam = 0; G.stonesThrown = [6, 5];
      shotStone(1, S.houseX - 8, S.houseY - 10, 0.7);
      shotStone(0, S.houseX + 58, S.houseY + 42, 2.4);
      shotStone(1, S.houseX - 88, S.houseY + 64, 1.6);
      shotStone(0, S.houseX - 188, S.houseY + 66, 0.2);
      shotStone(1, S.houseX + 118, S.houseY - 30, 2.9);
      const st = shotStone(0, S.houseX - 128, S.houseY - 34, 0.5);
      st.vx = 430; st.vy = 62; G.delivered = st;
      G.brush = { x: st.x + 36, y: st.y + 6, angle: 0.14, visible: true };
      G.sweeping = true; G.humanSweeping = true;
      layTrail([[560, 356], [620, 350], [680, 346], [740, 344], [800, 346], [852, 352]]);
      G.stoneTrack = [[300, 386], [430, 372], [560, 360], [700, 350], [820, 354], [884, 362]];
      burst(S.houseX - 60, S.houseY - 22, 16);
      say('Take it out!', 0, 999);
    } else if (name === 'score') {
      G.state = 'endScore'; G.end = 3; G.scores = [6, 4]; G.hammer = 1;
      G.currentTeam = 1; G.stonesThrown = [6, 6];
      G.endScores = [[2, 0, 2], [0, 2, 0]];
      G.lastEndText = 'Crimson scores 2 points';
      shotStone(0, S.houseX - 10, S.houseY - 14, 0.3);
      shotStone(0, S.houseX + 46, S.houseY + 30, 2.1);
      shotStone(1, S.houseX - 70, S.houseY + 56, 1.3);
      shotStone(1, S.houseX + 102, S.houseY - 52, 2.7);
      shotStone(0, S.houseX - 200, S.houseY - 44, 0.8);
      shotStone(1, S.houseX - 168, S.houseY + 74, 1.9);
    } else { // cover: mid-end, sweeping a draw into a busy house
      G.state = 'slide'; G.end = 3; G.scores = [4, 3]; G.hammer = 0;
      G.currentTeam = 0; G.stonesThrown = [5, 4];
      G.endScores = [[2, 0], [0, 3]];
      shotStone(1, S.houseX - 14, S.houseY - 18, 0.6);
      shotStone(0, S.houseX + 54, S.houseY + 36, 2.3);
      shotStone(1, S.houseX - 68, S.houseY + 60, 1.2);
      shotStone(0, S.houseX - 196, S.houseY - 38, 2.9);
      shotStone(1, S.houseX - 164, S.houseY + 78, 0.1);
      shotStone(0, S.houseX + 108, S.houseY - 62, 1.8);
      shotStone(1, S.houseX + 30, S.houseY - 96, 2.6);
      const st = shotStone(0, 742, 438, 0.9);
      st.vx = 238; st.vy = -26; G.delivered = st;
      G.brush = { x: st.x + 38, y: st.y - 5, angle: -0.11, visible: true };
      G.sweeping = true; G.humanSweeping = true;
      layTrail([[452, 404], [512, 410], [572, 418], [632, 426], [690, 432], [742, 434], [780, 433]]);
      G.stoneTrack = [[240, 394], [360, 398], [480, 406], [600, 418], [700, 430], [742, 438]];
      say('Sweep! Sweep! Sweep!', 0, 999);
    }
    setButtons();
  }

  // ---------- boot + loop ----------
  const shot = params.get('shot');
  if (shot) setupShot(shot); else toTitle();

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    update(dt, now / 1000);
    FC.render.drawScene(ctx, G, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  console.log('Frostline Curling ready');
})();
