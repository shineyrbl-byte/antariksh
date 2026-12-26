// Three flights. Real units (metres, seconds, kilograms), with time sped up during the launch.
export const R = 6371000, G0 = 9.81, FAST = 8, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DRY1 = 25000, S2 = 120000, S2DRY = 15000, rad = Math.PI / 180;
export const STAGES = [{ thrust: 7.6e6, isp: 300, fuel: 405000 }, { thrust: 0.98e6, isp: 345, fuel: 105000 }];
export const newLaunch = () => ({ h: 0, down: 0, vx: 0, vy: 0, pitch: 0, stage: 0, fuel: STAGES[0].fuel, on: false, t: 0, stress: 0, off: 0, end: null, why: '' }); // pitch: degrees from straight up
export const mass = (s) => (s.stage === 0 ? DRY1 + S2 + s.fuel : S2DRY + s.fuel);
const air = (h) => 1.225 * Math.exp(-h / 8000);
export const pressure = (s) => 0.5 * air(s.h) * (s.vx ** 2 + s.vy ** 2);
export function perigee(s) { const r = R + s.h, mu = G0 * R * R, v2 = s.vx ** 2 + s.vy ** 2, E = v2 / 2 - mu / r; if (E >= 0) return Infinity; const a = -mu / (2 * E), e = Math.sqrt(Math.max(0, 1 - (r * s.vx) ** 2 / (mu * a))); return a * (1 - e) - R; }
// The pitch a careful flight computer would choose now.
export function guide(s) {
  if (s.stage === 0) return s.h < 800 ? 0 : Math.min(66, 66 * ((s.h - 800) / 62000) ** 0.55);
  const g = G0 * (R / (R + s.h)) ** 2 - s.vx ** 2 / (R + s.h), a = STAGES[1].thrust / mass(s), up = clamp((185000 - s.h) * 0.00016 - s.vy * 0.02, -6, 8) + g; return clamp(Math.acos(clamp(up / a, -0.2, 0.92)) / rad, 20, 100);
}
export function launchStep(s, real, turn) {
  if (s.end) return s; if (!s.on) return s; s.pitch = clamp(s.pitch + turn * 26 * real, -40, 130); s.off += Math.abs(s.pitch - guide(s)) * real; const n = 8, dt = (real * FAST) / n;
  for (let i = 0; i < n && !s.end; i++) {
    const E = STAGES[s.stage], m = mass(s), burn = s.fuel > 0, r = R + s.h, v = Math.hypot(s.vx, s.vy), q = pressure(s), drag = (q * 10 * 0.35) / m, a = burn ? E.thrust / m : 0;
    let ax = a * Math.sin(s.pitch * rad) - (v ? (drag * s.vx) / v : 0), ay = a * Math.cos(s.pitch * rad) - (v ? (drag * s.vy) / v : 0) - G0 * (R / r) ** 2 + s.vx ** 2 / r; if (s.h <= 0 && ay < 0) ay = 0;
    s.vx += ax * dt; s.vy += ay * dt; s.h += s.vy * dt; s.down += (s.vx * dt * R) / r; s.t += dt; if (burn) s.fuel = Math.max(0, s.fuel - (E.thrust / (E.isp * G0)) * dt);
    const lean = v > 60 ? Math.abs(s.pitch - Math.atan2(s.vx, s.vy) / rad) : 0; s.stress = clamp(s.stress + ((q * lean) / 420000 - 0.12) * dt * 0.5, 0, 1);
    if (s.stress >= 1) { s.end = 'lost'; s.why = 'You turned too hard in thick air, and the rocket broke up. Small turns until the sky goes dark.'; }
    else if (s.h < 0) { s.end = 'lost'; s.why = 'You came back down. Keep the nose nearer the guide mark.'; } else if (s.stage === 1 && perigee(s) >= 140000) s.end = 'won';
    else if (s.h > 450000) { s.end = 'lost'; s.why = 'You went up, but orbit is about going sideways. Lean over with the guide mark.'; }
    else if (s.stage === 1 && !s.fuel && s.vy < 0 && s.h < 110000) { s.end = 'lost'; s.why = 'Out of fuel before reaching orbit. Lean over sooner to build sideways speed.'; }
  }
  return s;
}
export function separate(s) { if (s.stage !== 0 || s.fuel > 0 || s.end) return false; s.stage = 1; s.fuel = STAGES[1].fuel; return true; }
export const launchStars = (s) => { const avg = s.off / (s.t / FAST); return avg < 6 ? 3 : avg < 13 ? 2 : 1; };
// Docking: x and y are how far off centre you are, z is the distance to the port.
export const newDock = () => ({ x: 7, y: -4.5, z: 60, vx: 0, vy: 0, vz: -0.6, gas: 100, t: 0, end: null, why: '', bumps: 0 });
export const DOCK = { speed: 0.9, off: 0.6 };
export function dockStep(s, dt, i) {
  if (s.end) return s; s.t += dt; const use = (Math.abs(i.x) + Math.abs(i.y) + Math.abs(i.z)) * dt * 1.5, on = s.gas > 0 ? 1 : 0; s.gas = Math.max(0, s.gas - use); s.vx += i.x * 0.9 * dt * on; s.vy += i.y * 0.9 * dt * on; s.vz += i.z * 1.1 * dt * on; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const off = Math.hypot(s.x, s.y);
  if (s.z <= 0) { const v = -s.vz; if (off < DOCK.off && v <= DOCK.speed && Math.hypot(s.vx, s.vy) < 0.5) { s.end = 'won'; s.z = 0; s.x = s.y = 0; s.hit = v; } else if (v > 2.2) { s.end = 'lost'; s.why = 'You hit the station too fast. Come in slower than a crawl.'; } else { s.z = 0.05; s.vz = Math.abs(s.vz) * 0.6 + 0.25; s.bumps++; s.bumped = true; } }
  if (s.z > 140 || off > 70) { s.end = 'lost'; s.why = 'You drifted away from the station.'; } if (!s.gas && !s.end && s.vz >= -0.02) { s.end = 'lost'; s.why = 'Out of thruster gas. Short taps go a long way.'; } return s;
}
export const dockStars = (s) => 3 - (s.bumps ? 1 : 0) - (s.gas < 45 ? 1 : 0);
// Moon landing: tilt to slide sideways, burn to slow down.
export const PAD = 14, newMoon = () => ({ x: -260, y: 520, vx: 17, vy: -14, tilt: 0, fuel: 100, t: 0, burn: false, end: null, why: '' });
export function moonStep(s, dt, i) {
  if (s.end) return s; s.t += dt; s.tilt = clamp(s.tilt + i.turn * 55 * dt, -60, 60); if (!i.turn) s.tilt *= Math.max(0, 1 - dt * 1.6); s.burn = !!i.burn && s.fuel > 0; if (s.burn) { s.fuel = Math.max(0, s.fuel - 2.1 * dt); s.vx += Math.sin(s.tilt * rad) * 5 * dt; s.vy += Math.cos(s.tilt * rad) * 5 * dt; } s.vy -= 1.62 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
  if (s.y <= 0) { s.y = 0; s.hit = Math.hypot(s.vx, s.vy); const ok = s.vy > -3.6 && Math.abs(s.vx) < 2.2 && Math.abs(s.tilt) < 14; s.end = ok ? 'won' : 'lost'; if (!ok) s.why = s.vy <= -3.6 ? 'Too fast straight down. Start burning earlier.' : Math.abs(s.vx) >= 2.2 ? 'You were still sliding sideways. Tilt against the slide.' : 'You landed on one leg. Let go of the tilt before you touch.'; s.burn = false; }
  if (Math.abs(s.x) > 900 || s.y > 1100) { s.end = 'lost'; s.why = 'You flew off the map. The Moon is the other way.'; } return s;
}
export const moonStars = (s) => 1 + (Math.abs(s.x) < PAD ? 1 : 0) + (s.vy > -2 ? 1 : 0);
