// Frostline Curling — the Aurora AI skip. It reads the house the way a skip
// does: take out the shot stone when behind, draw to the button when the
// house is open, guard a lead late in the end, and freeze onto its own stone.
'use strict';
window.FC = window.FC || {};

FC.ai = (function () {
  const S = FC.SHEET;

  function houseStones(stones, team) {
    return stones
      .filter(st => !st.out && (team === undefined || st.team === team))
      .map(st => ({ st, d: FC.dist(st.x, st.y, S.houseX, S.houseY) }))
      .filter(e => e.d <= S.houseR + FC.STONE_R)
      .sort((a, b) => a.d - b.d);
  }

  // Plan one delivery. ctx: {stones, team, stonesLeft (incl. this one),
  // scoreDiff (AI minus opponent), end, totalEnds, rng}
  // Returns {angle, power, curlDir, kind, call} where call is the skip's shout.
  function planShot(ctx) {
    const { stones, team, rng } = ctx;
    const mine = houseStones(stones, team);
    const theirs = houseStones(stones, 1 - team);
    const shotStone = houseStones(stones)[0];
    const iAmShot = shotStone && shotStone.st.team === team;
    const lastStone = ctx.stonesLeft === 1;
    const curlDir = rng() < 0.5 ? -1 : 1;

    let kind, call, angle, power;

    if (theirs.length && !iAmShot && (theirs[0].d < 92 || lastStone || rng() < 0.72)) {
      // Take-out: drive straight at their best stone, firm weight. Aim a
      // touch wide of centre so our stone rolls toward the middle.
      const target = theirs[0].st;
      kind = 'takeout'; call = 'Take it out!';
      angle = Math.atan2(target.y - S.hackY, target.x - S.hackX);
      const dist = FC.dist(S.hackX, S.hackY, target.x, target.y);
      power = FC.clamp(430 + dist * 0.11, 452, 540);
      if (theirs[0].d < 40) power += 14; // button stone: hit it hard
    } else if (iAmShot && ctx.scoreDiff > 0 && ctx.stonesLeft <= 3 && rng() < 0.65) {
      // Guard the lead: park a stone on the centre line in front of the house.
      kind = 'guard'; call = 'Guard it!';
      const gx = S.houseX - 235 - rng() * 40;
      const gy = S.houseY + (rng() - 0.5) * 46;
      const sol = FC.physics.solveDraw(gx, gy, curlDir);
      angle = sol.angle; power = sol.power;
    } else if (mine.length && iAmShot && rng() < 0.4) {
      // Freeze: draw in tight behind / beside our shot stone.
      kind = 'freeze'; call = 'Freeze to it!';
      const t = mine[0].st;
      const sol = FC.physics.solveDraw(t.x - 30, t.y + (rng() < 0.5 ? -26 : 26), curlDir);
      angle = sol.angle; power = sol.power;
    } else {
      // Draw to the button, favouring the side away from trouble.
      kind = 'draw'; call = theirs.length ? 'Draw around it!' : 'Draw to the button!';
      const tx = S.houseX + (rng() - 0.5) * 34;
      const ty = S.houseY + (rng() - 0.5) * 44;
      const sol = FC.physics.solveDraw(tx, ty, curlDir);
      angle = sol.angle; power = sol.power;
    }

    // Execution error: a good club skip, not a robot. Take-outs are steadier
    // on line, draws wander a little more in weight.
    const lineErr = FC.gauss(rng) * (kind === 'takeout' ? 0.0035 : 0.0052);
    const weightErr = FC.gauss(rng) * (kind === 'takeout' ? 7 : 10.5);
    return {
      angle: angle + lineErr,
      power: FC.clamp(power + weightErr, FC.PHYS.minPowerSpeed, FC.PHYS.maxPowerSpeed),
      curlDir, kind, call,
    };
  }

  // Should the sweepers work? Sweep a draw that is dying short of the house,
  // ease off a take-out that is already flying.
  function wantsSweep(stone, kind) {
    const sp = FC.physics.speedOf(stone);
    if (sp <= 0) return false;
    const remaining = FC.dist(stone.x, stone.y, S.houseX, S.houseY);
    const reach = (sp * sp) / (2 * FC.PHYS.friction);
    if (kind === 'takeout') return reach < remaining * 0.92;
    return reach < remaining * 1.04 && stone.x > S.hogX - 60;
  }

  return { planShot, wantsSweep, houseStones };
})();
