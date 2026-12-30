// Frostline Curling — shared constants: sheet geometry, teams, physics tuning.
// Everything is drawn in a fixed 1280x720 design space and scaled by CSS.
'use strict';
window.FC = window.FC || {};

FC.W = 1280;
FC.H = 720;

// The sheet, seen from above. Stones are delivered from the hack on the left
// toward the house on the right.
FC.SHEET = {
  left: 56, right: 1224, top: 128, bottom: 664,
  hackX: 168, hackY: 396,
  hogX: 448,            // a delivered stone that stops short of here is removed
  houseX: 1012, houseY: 396,
  houseR: 148,          // outer (12-foot) ring radius
  rings: [148, 104, 60, 24],
  backX: 1184,          // stones fully past here are out of play
  centreY: 396,
};

FC.STONE_R = 17;
FC.STONES_PER_END = 6;  // per team
FC.DEFAULT_ENDS = 4;

FC.TEAMS = [
  { id: 0, name: 'Crimson', short: 'CRI', handle: '#d92638', handleDark: '#8f1220',
    glow: 'rgba(255,70,90,', banner: '#ff5a6e' },
  { id: 1, name: 'Azure', short: 'AZU', handle: '#1f7fe0', handleDark: '#0d4d8f',
    glow: 'rgba(70,170,255,', banner: '#57b6ff' },
];

// Ice physics, in design pixels and seconds. A draw to the button needs
// roughly sqrt(2 * FRICTION * 844) ≈ 320 px/s; a firm take-out is ~520.
FC.PHYS = {
  friction: 61,          // sliding deceleration, px/s^2
  sweepFriction: 51,     // while the brush is working the ice ahead of the stone
  curl: 3400,            // lateral acceleration scale: curl / (speed + 90)
  sweepCurlFactor: 0.42, // sweeping also holds the stone straighter
  restitution: 0.93,     // stone-on-stone bounciness
  stopSpeed: 4.5,
  minPowerSpeed: 175,
  maxPowerSpeed: 565,
};

FC.POWER_ZONES = [
  { upTo: 0.34, label: 'GUARD' },
  { upTo: 0.62, label: 'DRAW' },
  { upTo: 0.82, label: 'HIT & ROLL' },
  { upTo: 1.01, label: 'TAKE-OUT' },
];

FC.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
FC.lerp = function (a, b, t) { return a + (b - a) * t; };
FC.dist = function (ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.hypot(dx, dy); };

// Small deterministic RNG so screenshot scenes and AI noise are reproducible.
FC.makeRng = function (seed) {
  let s = (seed >>> 0) || 1;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
FC.gauss = function (rng) {
  let u = 0, v = 0;
  while (!u) u = rng();
  while (!v) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
