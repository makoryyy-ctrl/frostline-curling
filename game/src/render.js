// Frostline Curling — rendering. A top-down aurora-night sheet: pebbled ice,
// glowing house rings, granite stones with coloured handles, a working brush
// that leaves a polished trail, and a broadcast-style scoreboard. All art is
// drawn in code; there are no image assets.
'use strict';
window.FC = window.FC || {};

FC.render = (function () {
  const S = FC.SHEET, R = FC.STONE_R;
  let iceLayer = null, arenaLayer = null;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- pre-rendered arena backdrop: night sky, aurora, pines, floodlights
  function buildArena() {
    const c = document.createElement('canvas'); c.width = FC.W; c.height = FC.H;
    const ctx = c.getContext('2d');
    const sky = ctx.createLinearGradient(0, 0, 0, FC.H);
    sky.addColorStop(0, '#0b1e38'); sky.addColorStop(0.45, '#0d2a47');
    sky.addColorStop(1, '#071426');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, FC.W, FC.H);
    const rng = FC.makeRng(20261229);
    for (let i = 0; i < 260; i++) { // stars
      ctx.fillStyle = 'rgba(220,240,255,' + (0.25 + rng() * 0.75) + ')';
      const r = rng() < 0.08 ? 1.7 : 1;
      ctx.beginPath(); ctx.arc(rng() * FC.W, rng() * 150, r, 0, 7); ctx.fill();
    }
    // Aurora ribbons across the top of the arena.
    const ribbons = [
      { y: 26, amp: 20, col: 'rgba(64,255,178,', a: 0.30, w: 46 },
      { y: 52, amp: 26, col: 'rgba(64,200,255,', a: 0.22, w: 58 },
      { y: 14, amp: 14, col: 'rgba(178,120,255,', a: 0.18, w: 34 },
    ];
    for (const rb of ribbons) {
      for (let pass = 0; pass < 3; pass++) {
        ctx.beginPath();
        for (let x = -40; x <= FC.W + 40; x += 16) {
          const y = rb.y + Math.sin(x / 210 + rb.y) * rb.amp + Math.sin(x / 67) * 6;
          if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rb.col + (rb.a / (pass + 1)) + ')';
        ctx.lineWidth = rb.w * (1 - pass * 0.28);
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
    // Floodlight glows in the corners.
    for (const [gx, gy] of [[60, 40], [1220, 40], [60, 690], [1220, 690]]) {
      const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, 330);
      g.addColorStop(0, 'rgba(200,230,255,0.20)');
      g.addColorStop(1, 'rgba(200,230,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, FC.W, FC.H);
    }
    // Pine silhouettes along the bottom edge.
    ctx.fillStyle = '#04101f';
    for (let x = -10; x < FC.W + 20; x += 26 + rng() * 22) {
      const h = 26 + rng() * 30, w = 15 + rng() * 10;
      ctx.beginPath();
      ctx.moveTo(x, FC.H); ctx.lineTo(x + w / 2, FC.H - h); ctx.lineTo(x + w, FC.H);
      ctx.closePath(); ctx.fill();
    }
    return c;
  }

  // ---- pre-rendered sheet: ice, pebble, lines, house, boards
  function buildIce() {
    const c = document.createElement('canvas'); c.width = FC.W; c.height = FC.H;
    const ctx = c.getContext('2d');
    const rng = FC.makeRng(987654);
    // Wooden side boards with a dusting of snow.
    for (const by of [S.top - 22, S.bottom + 4]) {
      const wood = ctx.createLinearGradient(0, by, 0, by + 18);
      wood.addColorStop(0, '#7a5230'); wood.addColorStop(0.5, '#96683c'); wood.addColorStop(1, '#5f3d22');
      ctx.fillStyle = wood;
      roundRect(ctx, S.left - 26, by, (S.right - S.left) + 52, 18, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(40,22,8,0.55)'; ctx.lineWidth = 1;
      for (let x = S.left - 26; x < S.right + 26; x += 92) {
        ctx.beginPath(); ctx.moveTo(x, by + 1); ctx.lineTo(x, by + 17); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(240,248,255,0.85)';
      for (let i = 0; i < 130; i++) {
        const x = S.left - 24 + rng() * (S.right - S.left + 48);
        ctx.fillRect(x, by + rng() * 5, 3 + rng() * 9, 1.6);
      }
    }
    // Ice slab.
    const ice = ctx.createLinearGradient(S.left, S.top, S.right, S.bottom);
    ice.addColorStop(0, '#dceef8'); ice.addColorStop(0.35, '#eef7fc');
    ice.addColorStop(0.72, '#e2f0f9'); ice.addColorStop(1, '#d4e8f4');
    ctx.save();
    roundRect(ctx, S.left, S.top, S.right - S.left, S.bottom - S.top, 14);
    ctx.fillStyle = ice; ctx.fill();
    ctx.clip();
    // Long skating streaks.
    for (let i = 0; i < 90; i++) {
      const y = S.top + rng() * (S.bottom - S.top);
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.05 + rng() * 0.10) + ')';
      ctx.lineWidth = 1 + rng() * 3;
      ctx.beginPath();
      ctx.moveTo(S.left + rng() * 300, y);
      ctx.lineTo(S.left + 500 + rng() * 680, y + (rng() - 0.5) * 14);
      ctx.stroke();
    }
    // Pebbled texture.
    for (let i = 0; i < 5200; i++) {
      const x = S.left + rng() * (S.right - S.left);
      const y = S.top + rng() * (S.bottom - S.top);
      ctx.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(150,190,220,0.28)';
      ctx.beginPath(); ctx.arc(x, y, 0.9 + rng() * 1.1, 0, 7); ctx.fill();
    }
    // Aurora sheen reflected in the ice.
    const sheen = ctx.createLinearGradient(0, S.top, 0, S.bottom);
    sheen.addColorStop(0, 'rgba(80,255,190,0.10)');
    sheen.addColorStop(0.5, 'rgba(80,180,255,0.04)');
    sheen.addColorStop(1, 'rgba(160,120,255,0.08)');
    ctx.fillStyle = sheen; ctx.fillRect(S.left, S.top, S.right - S.left, S.bottom - S.top);

    // The delivery-end house, faded, around the hack — a real sheet has two.
    ctx.save();
    ctx.globalAlpha = 0.34;
    S.rings.forEach((r, i) => {
      ctx.beginPath(); ctx.arc(S.hackX, S.hackY, r, 0, 7);
      ctx.fillStyle = ['#2b6fd6', '#f4f9fd', '#d92638', '#f4f9fd'][i]; ctx.fill();
    });
    ctx.restore();
    // Painted wordmark under the ice at centre sheet.
    ctx.save();
    ctx.translate(640, S.centreY + 128);
    ctx.fillStyle = 'rgba(43,111,214,0.13)';
    ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('F R O S T L I N E', 0, 0);
    ctx.restore();

    // House rings, outside in: blue, white, red, white button.
    const ringCols = ['#2b6fd6', '#f4f9fd', '#d92638', '#f4f9fd'];
    S.rings.forEach((r, i) => {
      ctx.beginPath(); ctx.arc(S.houseX, S.houseY, r, 0, 7);
      ctx.fillStyle = ringCols[i]; ctx.fill();
      ctx.strokeStyle = 'rgba(20,50,90,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    });
    // Ring sheen + labels.
    const hg = ctx.createRadialGradient(S.houseX - 60, S.houseY - 70, 20, S.houseX, S.houseY, S.houseR);
    hg.addColorStop(0, 'rgba(255,255,255,0.30)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath(); ctx.arc(S.houseX, S.houseY, S.houseR, 0, 7);
    ctx.fillStyle = hg; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('12 FT', S.houseX, S.houseY - S.rings[0] + 20);
    ctx.fillStyle = 'rgba(160,20,35,0.85)';
    ctx.fillText('4 FT', S.houseX, S.houseY - S.rings[2] + 18);

    // Lines: centre, hog, tee, back, hack.
    ctx.strokeStyle = 'rgba(43,111,214,0.55)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(S.left + 8, S.centreY); ctx.lineTo(S.right - 8, S.centreY); ctx.stroke();
    ctx.strokeStyle = 'rgba(217,38,56,0.85)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(S.hogX, S.top + 6); ctx.lineTo(S.hogX, S.bottom - 6); ctx.stroke();
    ctx.strokeStyle = 'rgba(43,111,214,0.6)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(S.houseX, S.top + 6); ctx.lineTo(S.houseX, S.bottom - 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S.backX, S.top + 6); ctx.lineTo(S.backX, S.bottom - 6); ctx.stroke();
    ctx.fillStyle = 'rgba(30,70,120,0.75)';
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('HOG LINE', S.hogX, S.top + 22);
    ctx.fillText('TEE LINE', S.houseX, S.bottom - 12);
    ctx.fillText('BACK LINE', S.backX, S.top + 22);
    // The hack: two footholds the deliverer pushes from.
    ctx.fillStyle = '#33506e';
    roundRect(ctx, S.hackX - 26, S.hackY - 15, 30, 9, 3); ctx.fill();
    roundRect(ctx, S.hackX - 26, S.hackY + 6, 30, 9, 3); ctx.fill();
    ctx.fillStyle = 'rgba(30,70,120,0.75)';
    ctx.fillText('HACK', S.hackX - 8, S.hackY - 26);
    // Centre cross at the button.
    ctx.strokeStyle = 'rgba(20,50,90,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(S.houseX - 13, S.houseY); ctx.lineTo(S.houseX + 13, S.houseY);
    ctx.moveTo(S.houseX, S.houseY - 13); ctx.lineTo(S.houseX, S.houseY + 13);
    ctx.stroke();
    ctx.restore();
    // Slab edge.
    roundRect(ctx, S.left, S.top, S.right - S.left, S.bottom - S.top, 14);
    ctx.strokeStyle = 'rgba(160,210,245,0.8)'; ctx.lineWidth = 2; ctx.stroke();
    return c;
  }

  // ---- stones
  const speckleCache = {};
  function speckles(id) {
    if (!speckleCache[id]) {
      const rng = FC.makeRng(5000 + id * 131);
      speckleCache[id] = Array.from({ length: 46 }, () => {
        const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * (R - 3);
        return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.7 + rng() * 1.5, light: rng() < 0.5 };
      });
    }
    return speckleCache[id];
  }

  function drawStone(ctx, st, highlight) {
    const team = FC.TEAMS[st.team];
    // Shadow.
    ctx.beginPath();
    ctx.ellipse(st.x + 3, st.y + 6, R + 1, R * 0.82, 0, 0, 7);
    ctx.fillStyle = 'rgba(18,42,70,0.30)'; ctx.fill();
    if (highlight) {
      ctx.beginPath(); ctx.arc(st.x, st.y, R + 7 + Math.sin(performance.now() / 180) * 1.6, 0, 7);
      ctx.strokeStyle = team.glow + '0.85)'; ctx.lineWidth = 3; ctx.stroke();
    }
    // Granite body.
    const body = ctx.createRadialGradient(st.x - 6, st.y - 7, 3, st.x, st.y, R + 2);
    body.addColorStop(0, '#c9d4dd'); body.addColorStop(0.55, '#93a5b4');
    body.addColorStop(0.85, '#6d8091'); body.addColorStop(1, '#52687c');
    ctx.beginPath(); ctx.arc(st.x, st.y, R, 0, 7);
    ctx.fillStyle = body; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(st.x, st.y, R, 0, 7); ctx.clip();
    for (const sp of speckles(st.id)) {
      ctx.fillStyle = sp.light ? 'rgba(255,255,255,0.35)' : 'rgba(38,56,74,0.35)';
      ctx.beginPath(); ctx.arc(st.x + sp.x, st.y + sp.y, sp.r, 0, 7); ctx.fill();
    }
    ctx.restore();
    // Running band + top dish.
    ctx.beginPath(); ctx.arc(st.x, st.y, R - 0.5, 0, 7);
    ctx.strokeStyle = 'rgba(30,48,66,0.65)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(st.x, st.y, R * 0.62, 0, 7);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.5; ctx.stroke();
    // Coloured handle, rotated with the stone.
    ctx.save();
    ctx.translate(st.x, st.y); ctx.rotate(st.angle);
    ctx.fillStyle = team.handleDark;
    roundRect(ctx, -R * 0.62, -4.5, R * 1.24, 9, 4.5); ctx.fill();
    const hg = ctx.createLinearGradient(0, -5, 0, 5);
    hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.25, team.handle); hg.addColorStop(1, team.handleDark);
    ctx.fillStyle = hg;
    roundRect(ctx, -R * 0.62, -5.5, R * 1.24, 8, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(R * 0.42, 0, 2.1, 0, 7); ctx.fill();
    ctx.restore();
    // Specular kiss.
    ctx.beginPath(); ctx.ellipse(st.x - 6, st.y - 8, 6, 3.4, -0.6, 0, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
  }

  // ---- brush + its polished trail
  function drawTrail(ctx, trail) {
    for (const p of trail) {
      const a = FC.clamp(p.life, 0, 1);
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.angle);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 30);
      g.addColorStop(0, 'rgba(120,205,250,' + (0.75 * a) + ')');
      g.addColorStop(0.6, 'rgba(90,180,240,' + (0.45 * a) + ')');
      g.addColorStop(1, 'rgba(190,230,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, 0, 40, 19, 0, 0, 7); ctx.fill();
      // Bristle streaks inside the polished patch.
      ctx.strokeStyle = 'rgba(30,110,190,' + (0.55 * a) + ')';
      ctx.lineWidth = 1.4;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-22, i * 5);
        ctx.quadraticCurveTo(0, i * 5 + p.sway, 24, i * 5);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawBrush(ctx, brush, team, time) {
    if (!brush.visible) return;
    const sway = Math.sin(time * 26) * 13;
    const x = brush.x + Math.cos(brush.angle + Math.PI / 2) * sway * 0.35;
    const y = brush.y + Math.sin(brush.angle + Math.PI / 2) * sway * 0.35;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(brush.angle);
    // Shaft angling back toward the sweeper.
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-118, -64); ctx.stroke();
    ctx.strokeStyle = '#b57e47'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-8, -1); ctx.lineTo(-118, -65); ctx.stroke();
    // Head with bristles scrubbing the ice.
    ctx.fillStyle = 'rgba(18,42,70,0.28)';
    ctx.beginPath(); ctx.ellipse(2, 7, 30, 11, 0, 0, 7); ctx.fill();
    const head = ctx.createLinearGradient(0, -11, 0, 11);
    head.addColorStop(0, FC.TEAMS[team].handle);
    head.addColorStop(1, FC.TEAMS[team].handleDark);
    ctx.fillStyle = head;
    roundRect(ctx, -13, -27, 26, 54, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.6;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(10, i * 6);
      ctx.lineTo(24 + Math.abs(Math.sin(time * 26 + i)) * 5, i * 6 + sway * 0.22);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.save(); ctx.rotate(Math.PI / 2); ctx.fillText('SWEEP', 0, 3.5); ctx.restore();
    ctx.restore();
  }

  function drawParticles(ctx, particles) {
    for (const p of particles) {
      ctx.fillStyle = p.col + FC.clamp(p.life, 0, 1) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
  }

  // ---- HUD
  function drawHammerIcon(ctx, x, y, scale, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.rotate(-0.5);
    ctx.fillStyle = col;
    roundRect(ctx, -3, -2, 6, 22, 3); ctx.fill();          // handle
    roundRect(ctx, -13, -13, 26, 12, 3); ctx.fill();        // head
    ctx.restore();
  }

  function drawScoreboard(ctx, G) {
    const bw = 620, bx = (FC.W - bw) / 2, by = 14, bh = 92;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
    const panel = ctx.createLinearGradient(0, by, 0, by + bh);
    panel.addColorStop(0, 'rgba(16,38,64,0.94)');
    panel.addColorStop(1, 'rgba(9,24,44,0.94)');
    ctx.fillStyle = panel;
    roundRect(ctx, bx, by, bw, bh, 14); ctx.fill();
    ctx.restore();
    roundRect(ctx, bx, by, bw, bh, 14);
    ctx.strokeStyle = 'rgba(140,205,255,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.textAlign = 'center';
    FC.TEAMS.forEach((team, i) => {
      const cx = bx + (i === 0 ? 150 : bw - 150);
      const active = G.state !== 'title' && G.currentTeam === i &&
        ['aim', 'charge', 'slide', 'ai'].includes(G.state);
      if (active) {
        ctx.fillStyle = team.glow + '0.16)';
        roundRect(ctx, cx - 128, by + 7, 256, bh - 14, 11); ctx.fill();
        ctx.strokeStyle = team.glow + '0.8)'; ctx.lineWidth = 2;
        roundRect(ctx, cx - 128, by + 7, 256, bh - 14, 11); ctx.stroke();
      }
      ctx.fillStyle = team.banner;
      ctx.font = '800 21px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(team.name.toUpperCase(), cx, by + 30);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(String(G.scores[i]), cx, by + 68);
      // Hammer badge.
      if (G.hammer === i) {
        drawHammerIcon(ctx, cx + (i === 0 ? -92 : 92), by + 34, 0.95, '#ffd166');
        ctx.fillStyle = '#ffd166';
        ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('HAMMER', cx + (i === 0 ? -92 : 92), by + 66);
      }
      // Stones remaining this end, as mini handles.
      const left = FC.STONES_PER_END - G.stonesThrown[i];
      for (let k = 0; k < FC.STONES_PER_END; k++) {
        const px = cx - (FC.STONES_PER_END - 1) * 11 + k * 22;
        ctx.beginPath(); ctx.arc(px, by + bh - 10, 5.5, 0, 7);
        ctx.fillStyle = k < left ? team.handle : 'rgba(255,255,255,0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
      }
    });
    // Centre: end indicator.
    ctx.fillStyle = '#bfe0ff';
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('END', FC.W / 2, by + 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(G.end + ' / ' + G.totalEnds, FC.W / 2, by + 66);
    ctx.fillStyle = 'rgba(191,224,255,0.8)';
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(G.mode === 'ai' ? 'YOU vs AURORA AI' : '2 PLAYERS · LOCAL', FC.W / 2, by + 84);

    // Wordmark, top-left; sound hint, top-right.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 30px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('FROSTLINE', 30, 52);
    ctx.fillStyle = '#8fd8ff';
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('C U R L I N G', 32, 76);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(210,235,255,0.85)';
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(G.muted ? 'M — sound off' : 'M — sound on', FC.W - 30, 44);
    ctx.fillText('R — restart match', FC.W - 30, 66);
  }

  function drawBottomBar(ctx, G) {
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(215,238,255,0.92)';
    ctx.font = '600 14.5px "Segoe UI", system-ui, sans-serif';
    let hint = '';
    if (G.state === 'aim') hint = 'Mouse / ← → aim · A / D curl';
    else if (G.state === 'charge') hint = 'Release to deliver!';
    else if (G.state === 'slide') hint = G.humanSweeping
      ? 'Hold SPACE or mouse to SWEEP — sweeping carries the stone farther and straighter'
      : 'Stone away…';
    else if (G.state === 'ai') hint = 'Aurora AI is reading the house…';
    ctx.fillText(hint, 30, FC.H - 16);

    // Curl indicator, bottom-right.
    if (['aim', 'charge'].includes(G.state)) {
      const cx = FC.W - 118, cy = FC.H - 26;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(215,238,255,0.9)';
      ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('CURL', cx, cy - 12);
      ctx.font = '900 20px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = G.curlDir < 0 ? '#ffd166' : 'rgba(255,255,255,0.35)';
      ctx.fillText('◀', cx - 34, cy + 8);
      ctx.fillStyle = G.curlDir > 0 ? '#ffd166' : 'rgba(255,255,255,0.35)';
      ctx.fillText('▶', cx + 34, cy + 8);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(G.curlDir < 0 ? 'in-turn' : 'out-turn', cx, cy + 8);
    }
  }

  function drawPowerMeter(ctx, G) {
    if (!['aim', 'charge', 'ai'].includes(G.state)) return;
    const w = 520, x = (FC.W - w) / 2, y = S.bottom + 16, h = 20;
    ctx.save();
    ctx.fillStyle = 'rgba(8,22,40,0.78)';
    roundRect(ctx, x - 12, y - 24, w + 24, h + 40, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(140,205,255,0.4)'; ctx.lineWidth = 1;
    roundRect(ctx, x - 12, y - 24, w + 24, h + 40, 10); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#bfe0ff';
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('WEIGHT', x, y - 9);
    // Zone bands.
    const zoneCols = ['#57b6ff', '#3ddc97', '#ffd166', '#ff5a6e'];
    let prev = 0;
    FC.POWER_ZONES.forEach((z, i) => {
      const zx = x + prev * w, zw = (Math.min(z.upTo, 1) - prev) * w;
      ctx.fillStyle = zoneCols[i] + '55';
      ctx.fillRect(zx, y, zw, h);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(z.label, zx + zw / 2, y + h + 14);
      prev = z.upTo;
    });
    // Fill.
    const p = FC.clamp(G.power, 0, 1);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#57b6ff'); grad.addColorStop(0.55, '#3ddc97');
    grad.addColorStop(0.8, '#ffd166'); grad.addColorStop(1, '#ff5a6e');
    ctx.fillStyle = grad;
    roundRect(ctx, x, y, Math.max(8, p * w), h, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, h, 5); ctx.stroke();
    // Needle.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x + p * w, y - 5); ctx.lineTo(x + p * w - 6, y - 14); ctx.lineTo(x + p * w + 6, y - 14);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawAimPreview(ctx, G) {
    if (!['aim', 'charge', 'ai'].includes(G.state)) return;
    const speed = FC.lerp(FC.PHYS.minPowerSpeed, FC.PHYS.maxPowerSpeed, G.power);
    const pred = FC.physics.predictRest(G.aimAngle, speed, G.curlDir, false);
    ctx.save();
    pred.path.forEach((pt, i) => {
      if (i === 0) return;
      const t = i / pred.path.length;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.6 - t * 2.2, 0, 7);
      ctx.fillStyle = 'rgba(245,140,20,' + (0.98 - t * 0.5) + ')';
      ctx.fill();
    });
    // Rest marker: where this weight and line would finish.
    ctx.beginPath(); ctx.arc(pred.x, pred.y, R + 3, 0, 7);
    ctx.strokeStyle = 'rgba(230,110,10,0.98)'; ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(pred.x, pred.y, 3, 0, 7);
    ctx.fillStyle = '#f58c14'; ctx.fill();
    ctx.restore();
  }

  function drawBanner(ctx, G, time) {
    if (!G.message || time > G.message.until) return;
    const a = FC.clamp((G.message.until - time) / 0.45, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = '900 40px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(G.message.text).width + 64;
    const x = (FC.W - w) / 2, y = S.top + 16;
    ctx.fillStyle = 'rgba(8,22,40,0.82)';
    roundRect(ctx, x, y, w, 58, 14); ctx.fill();
    ctx.strokeStyle = G.message.team !== undefined
      ? FC.TEAMS[G.message.team].glow + '0.9)' : 'rgba(255,209,102,0.9)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, 58, 14); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(G.message.text, FC.W / 2, y + 41);
    ctx.restore();
  }

  function drawButtons(ctx, G) {
    for (const b of G.buttons) {
      const hover = G.mouse.x >= b.x && G.mouse.x <= b.x + b.w &&
                    G.mouse.y >= b.y && G.mouse.y <= b.y + b.h;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = hover ? 16 : 8; ctx.shadowOffsetY = 3;
      const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
      if (b.primary) { g.addColorStop(0, hover ? '#ff7285' : '#e63a4e'); g.addColorStop(1, '#b31b2e'); }
      else { g.addColorStop(0, hover ? '#2a5a8c' : '#1d4468'); g.addColorStop(1, '#122c47'); }
      ctx.fillStyle = g;
      roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
      ctx.restore();
      roundRect(ctx, b.x, b.y, b.w, b.h, 12);
      ctx.strokeStyle = hover ? 'rgba(255,255,255,0.9)' : 'rgba(160,215,255,0.55)';
      ctx.lineWidth = hover ? 2.5 : 1.5; ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + (b.sub ? 27 : b.h / 2 + 7));
      if (b.sub) {
        ctx.fillStyle = 'rgba(215,238,255,0.85)';
        ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(b.sub, b.x + b.w / 2, b.y + 48);
      }
    }
  }

  function panel(ctx, x, y, w, h) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(14,34,58,0.96)');
    g.addColorStop(1, 'rgba(8,20,38,0.96)');
    ctx.fillStyle = g;
    roundRect(ctx, x, y, w, h, 18); ctx.fill();
    ctx.restore();
    roundRect(ctx, x, y, w, h, 18);
    ctx.strokeStyle = 'rgba(140,205,255,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  }

  function drawTitle(ctx, G) {
    ctx.fillStyle = 'rgba(4,12,24,0.42)';
    ctx.fillRect(0, 0, FC.W, FC.H);
    const w = 640, x = 70, y = 150, h = 452;
    panel(ctx, x, y, w, h);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8fd8ff';
    ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('A U R O R A   S H E E T   C H A M P I O N S H I P', x + 42, y + 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 74px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('FROSTLINE', x + 38, y + 124);
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 40px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CURLING', x + 42, y + 170);
    ctx.fillStyle = 'rgba(225,242,255,0.95)';
    ctx.font = '600 17px "Segoe UI", system-ui, sans-serif';
    const lines = [
      'Draw to the button, guard your shot stone, or blast',
      'theirs out of the house. Sweep to carry a stone',
      'farther and hold it straighter — the hammer throws last.',
    ];
    lines.forEach((ln, i) => ctx.fillText(ln, x + 42, y + 208 + i * 25));
    ctx.fillStyle = 'rgba(180,220,250,0.9)';
    ctx.font = '600 14.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Aim: mouse or ← →    Curl: A / D    Charge & deliver: hold + release SPACE', x + 42, y + 300);
    ctx.fillText('Sweep: hold SPACE / mouse while your stone slides    Sound: M', x + 42, y + 324);
    drawButtons(ctx, G);
  }

  function drawEndScore(ctx, G) {
    ctx.fillStyle = 'rgba(4,12,24,0.45)';
    ctx.fillRect(0, 0, FC.W, FC.H);
    const w = 660, x = (FC.W - w) / 2, y = 168, h = 372;
    panel(ctx, x, y, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fd8ff';
    ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('END ' + G.end + ' OF ' + G.totalEnds + '  ·  SCOREBOARD', FC.W / 2, y + 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(G.lastEndText || '', FC.W / 2, y + 90);
    // Per-end table.
    const cols = G.totalEnds;
    const tw = Math.min(560, 120 + cols * 56), tx = (FC.W - tw) / 2, ty = y + 122;
    const colW = (tw - 130) / cols;
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(191,224,255,0.9)';
    ctx.textAlign = 'left'; ctx.fillText('TEAM', tx + 8, ty + 20);
    ctx.textAlign = 'center';
    for (let e = 0; e < cols; e++) ctx.fillText(String(e + 1), tx + 130 + colW * e + colW / 2, ty + 20);
    FC.TEAMS.forEach((team, i) => {
      const ry = ty + 34 + i * 46;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.10)';
      roundRect(ctx, tx, ry, tw, 42, 8); ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = team.banner;
      ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(team.name.toUpperCase(), tx + 12, ry + 28);
      if (G.hammer === i) drawHammerIcon(ctx, tx + 112, ry + 14, 0.72, '#ffd166');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
      for (let e = 0; e < cols; e++) {
        const v = G.endScores[i][e];
        ctx.fillStyle = v === undefined ? 'rgba(255,255,255,0.3)' : '#ffffff';
        ctx.fillText(v === undefined ? '–' : String(v), tx + 130 + colW * e + colW / 2, ry + 29);
      }
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Total  ' + G.scores[0] + ' — ' + G.scores[1] +
      '    ·    ' + FC.TEAMS[G.hammer].name + ' has the hammer', FC.W / 2, ty + 152);
    drawButtons(ctx, G);
  }

  function drawMatchEnd(ctx, G) {
    ctx.fillStyle = 'rgba(4,12,24,0.5)';
    ctx.fillRect(0, 0, FC.W, FC.H);
    const w = 680, x = (FC.W - w) / 2, y = 150, h = 420;
    panel(ctx, x, y, w, h);
    const winner = G.scores[0] === G.scores[1] ? -1 : (G.scores[0] > G.scores[1] ? 0 : 1);
    ctx.textAlign = 'center';
    // Trophy.
    ctx.save(); ctx.translate(FC.W / 2, y + 86);
    const gold = ctx.createLinearGradient(0, -44, 0, 44);
    gold.addColorStop(0, '#ffe9a3'); gold.addColorStop(0.55, '#f5c542'); gold.addColorStop(1, '#c98f16');
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(-34, -42); ctx.lineTo(34, -42); ctx.lineTo(28, 6);
    ctx.quadraticCurveTo(0, 30, -28, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(-42, -24, 15, Math.PI * 0.5, Math.PI * 1.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(42, -24, 15, Math.PI * 1.4, Math.PI * 0.5); ctx.stroke();
    ctx.fillRect(-6, 24, 12, 18); ctx.fillRect(-24, 42, 48, 9);
    ctx.restore();
    ctx.fillStyle = '#8fd8ff';
    ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('FULL TIME · ' + G.totalEnds + ' ENDS', FC.W / 2, y + 168);
    ctx.fillStyle = winner >= 0 ? FC.TEAMS[winner].banner : '#ffffff';
    ctx.font = '900 52px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(winner >= 0 ? FC.TEAMS[winner].name.toUpperCase() + ' WINS!' : 'A DEAD HEAT!',
      FC.W / 2, y + 222);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(G.scores[0] + ' — ' + G.scores[1], FC.W / 2, y + 272);
    ctx.fillStyle = 'rgba(215,238,255,0.9)';
    ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(G.matchEndText || '', FC.W / 2, y + 304);
    drawButtons(ctx, G);
  }

  function drawScene(ctx, G, time) {
    if (!arenaLayer) arenaLayer = buildArena();
    if (!iceLayer) iceLayer = buildIce();
    ctx.drawImage(arenaLayer, 0, 0);
    ctx.drawImage(iceLayer, 0, 0);
    drawTrail(ctx, G.trail);
    // Faint track left by the sliding stone.
    if (G.stoneTrack.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(120,180,225,0.4)';
      ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      G.stoneTrack.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.stroke();
      ctx.restore();
    }
    drawAimPreview(ctx, G);
    // Stones sorted by y so overlaps read naturally.
    const sorted = G.stones.filter(st => !st.out).slice().sort((a, b) => a.y - b.y);
    for (const st of sorted) {
      const isNext = G.state === 'aim' && st === G.delivered;
      drawStone(ctx, st, isNext);
    }
    drawParticles(ctx, G.particles);
    if (G.state === 'slide') drawBrush(ctx, G.brush, G.currentTeam, time);
    drawScoreboard(ctx, G);
    drawPowerMeter(ctx, G);
    drawBottomBar(ctx, G);
    drawBanner(ctx, G, time);
    if (G.state === 'title') drawTitle(ctx, G);
    else if (G.state === 'endScore') drawEndScore(ctx, G);
    else if (G.state === 'matchEnd') drawMatchEnd(ctx, G);
  }

  return { drawScene, drawStone };
})();
