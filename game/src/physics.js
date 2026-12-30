// Frostline Curling — stone physics: sliding friction, curl that grows as a
// stone slows, sweeping that eases both, and elastic stone-on-stone collisions.
'use strict';
window.FC = window.FC || {};

FC.physics = (function () {
  const P = FC.PHYS, S = FC.SHEET, R = FC.STONE_R;

  function speedOf(st) { return Math.hypot(st.vx, st.vy); }

  // Advance every moving stone by dt. `sweeping` applies to the delivered
  // stone only. Returns collision events [{strength, x, y}] for sound/sparks.
  function step(stones, delivered, sweeping, dt) {
    const events = [];
    const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / sub;
    for (let k = 0; k < sub; k++) {
      for (const st of stones) {
        if (st.out) continue;
        let sp = speedOf(st);
        if (sp <= 0) continue;
        const swept = sweeping && st === delivered;
        const friction = swept ? P.sweepFriction : P.friction;
        // Curl: lateral acceleration perpendicular to travel, stronger late.
        const curlA = Math.min(10.5, P.curl / (sp + 90)) * (swept ? P.sweepCurlFactor : 1) * st.curlDir;
        const px = -st.vy / sp, py = st.vx / sp;
        st.vx += px * curlA * h;
        st.vy += py * curlA * h;
        sp = speedOf(st);
        const newSp = Math.max(0, sp - friction * h);
        if (newSp < P.stopSpeed && sp < 26) { st.vx = 0; st.vy = 0; }
        else { st.vx *= newSp / sp; st.vy *= newSp / sp; }
        st.x += st.vx * h;
        st.y += st.vy * h;
        st.angle += st.curlDir * h * (0.55 + sp / 320);
        st.spin *= Math.pow(0.4, h);
      }
      // Pairwise collisions (equal masses, restitution along the normal).
      for (let i = 0; i < stones.length; i++) {
        const a = stones[i];
        if (a.out) continue;
        for (let j = i + 1; j < stones.length; j++) {
          const b = stones[j];
          if (b.out) continue;
          const dx = b.x - a.x, dy = b.y - a.y;
          const d2 = dx * dx + dy * dy, min = R * 2;
          if (d2 >= min * min || d2 === 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
          const overlap = (min - d) / 2;
          a.x -= nx * overlap; a.y -= ny * overlap;
          b.x += nx * overlap; b.y += ny * overlap;
          const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
          const along = rvx * nx + rvy * ny;
          if (along < 0) {
            const impulse = -(1 + P.restitution) * along / 2;
            a.vx -= impulse * nx; a.vy -= impulse * ny;
            b.vx += impulse * nx; b.vy += impulse * ny;
            a.touched = b.touched = true;
            const strength = FC.clamp(Math.abs(along) / 330, 0, 1);
            if (strength > 0.03) {
              events.push({ strength, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
              // A struck stone picks up a whisper of the striker's rotation.
              b.curlDir = a.curlDir;
            }
          }
        }
      }
    }
    return events;
  }

  function anyMoving(stones) {
    return stones.some(st => !st.out && speedOf(st) > 0);
  }

  // Stones that leave the sheet (sides or through the back) are out of play.
  function cullOutOfBounds(stones) {
    const removed = [];
    for (const st of stones) {
      if (st.out) continue;
      if (st.y < S.top + R * 0.4 || st.y > S.bottom - R * 0.4 ||
          st.x > S.backX + R || st.x < S.left - R) {
        st.out = true; st.vx = 0; st.vy = 0; removed.push(st);
      }
    }
    return removed;
  }

  // Where would a stone delivered with this angle/power/curl come to rest,
  // ignoring other stones? Used for the aim preview and the AI's planning.
  function predictRest(angle, power, curlDir, sweeping) {
    const st = {
      x: S.hackX, y: S.hackY,
      vx: Math.cos(angle) * power, vy: Math.sin(angle) * power,
      curlDir, angle: 0, spin: 0, out: false,
    };
    const path = [{ x: st.x, y: st.y }];
    for (let t = 0; t < 14 && speedOf(st) > 0; t += 1 / 60) {
      step([st], st, !!sweeping, 1 / 60);
      if (path.length === 0 || FC.dist(st.x, st.y, path[path.length - 1].x, path[path.length - 1].y) > 26) {
        path.push({ x: st.x, y: st.y });
      }
      if (st.x > S.backX + R || st.y < S.top || st.y > S.bottom) break;
    }
    return { x: st.x, y: st.y, path };
  }

  // Solve (angle, power) to rest near a target point for a given curl, by
  // scanning a small grid around the direct line. Good enough for the AI and
  // for showing the player a sensible default aim.
  function solveDraw(tx, ty, curlDir) {
    let best = null;
    const baseAngle = Math.atan2(ty - S.hackY, tx - S.hackX);
    const scan = (a0, a1, aStep, p0, p1, pStep) => {
      for (let angle = a0; angle <= a1; angle += aStep) {
        for (let power = p0; power <= p1; power += pStep) {
          const rest = predictRest(angle, power, curlDir, false);
          const err = FC.dist(rest.x, rest.y, tx, ty);
          if (!best || err < best.err) best = { angle, power, err };
        }
      }
    };
    scan(baseAngle - 0.115, baseAngle + 0.115, 0.0058, 240, 430, 9);
    scan(best.angle - 0.006, best.angle + 0.006, 0.0006, best.power - 10, best.power + 10, 0.5);
    return best;
  }

  return { step, anyMoving, cullOutOfBounds, predictRest, solveDraw, speedOf };
})();
