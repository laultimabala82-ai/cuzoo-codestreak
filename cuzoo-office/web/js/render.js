// Renderizador canvas: capas estáticas cacheadas + capa dinámica con ritmo controlado. Sin red, sin modelo.
import { DESK, HEAD, SLAB, SKY, GROUND } from "./building.js";
import { hash } from "./appearance.js";
import { mk, clawd, CW, OY, screen, PROPS, DECOR, DYN_DECOR, shade } from "./sprites.js";
import { animationFor, activityOf, WORKING, daylight } from "./sim.js";
import { poseOf, pickAnim } from "./anims.js";

export const STATE_COLOR = { working: "#3ddc84", collaborating: "#2dd4bf", meeting: "#a78bfa", researching: "#38bdf8", waiting: "#facc15", resting: "#60a5fa", inactive: "#94a3b8", disconnected: "#ef4444", unavailable: "#fb923c", unknown: "#9ca3af", outdated: "#9ca3af" };
const FONT = { C: ["0111", "1000", "1000", "1000", "0111"], U: ["1001", "1001", "1001", "1001", "0110"], Z: ["1111", "0001", "0110", "1000", "1111"], O: ["0110", "1001", "1001", "1001", "0110"] };
const lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], Math.max(0, Math.min(1, t))))), rgb = (a) => `rgb(${a[0]},${a[1]},${a[2]})`;
const CONF = ["#ff4d6d", "#ffd43b", "#4dabf7", "#51cf66", "#b388ff", "#ff9f1c"];
const GLYPH = { z: ["111", "001", "010", "100", "111"], heart: ["01010", "11111", "11111", "01110", "00100"], plus: ["010", "111", "010"] };

export function createRenderer(canvas, { building: B, def, looks, getState, getEmp, simFlag, nowMs = Date.now }) {
  const ctx = canvas.getContext("2d");
  const cam = { x: B.width / 2, y: B.height / 2, z: 1 }, tgt = { ...cam };
  const stats = { fps: 0, frames: 0, ms: 0, frameMs: 0, moving: false };
  let W = 0, H = 0, dpr = 1, back, front, hover = null, selected = null, last = 0, lastDraw = 0, fpsT = 0, running = true, dragging = false, nowTs = 0;
  const actors = new Map(), windows = [], dyn = [], stars = Array.from({ length: 70 }, (_, i) => [hash("s" + i) % 1500 - 200, hash("t" + i) % (SKY + 30), hash("p" + i) % 100]);
  const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const glyph = (c, g, x, y, col) => { c.fillStyle = col; g.forEach((row, ry) => [...row].forEach((v, rx) => v === "1" && c.fillRect(x + rx, y + ry, 1, 1))); };

  // ---------- capas estáticas ----------
  function floorStrip(b, th, x, y, w) {
    const h = 12;
    if (th.floorKind === "checker") for (let i = 0; i * 6 < w; i++) for (let j = 0; j < 2; j++) px(b, x + i * 6, y + j * 6, Math.min(6, w - i * 6), 6, (i + j) % 2 ? th.floor : th.floor2);
    else if (th.floorKind === "carpet") { px(b, x, y, w, h, th.floor); for (let i = 0; i < w; i += 4) px(b, x + i, y + (i % 8 ? 2 : 6), 1, 1, th.floor2); px(b, x, y, w, 1, th.floor2); }
    else { for (let i = 0; i * 14 < w; i++) px(b, x + i * 14, y, Math.min(14, w - i * 14), h, i % 2 ? th.floor : th.floor2); for (let i = 0; i * 14 < w; i++) px(b, x + i * 14, y, 1, h, "rgba(0,0,0,.18)"); }
  }
  function buildLayers() {
    windows.length = 0; dyn.length = 0;
    const pad = 4, w = B.width + pad * 2, h = B.height;
    [back] = mk(w, h); [front] = mk(w, h);
    const b = back.getContext("2d"), f = front.getContext("2d");
    b.translate(pad, 0); f.translate(pad, 0);
    const top = B.floors[0].y;
    px(b, -3, top - 4, B.width + 6, B.height - top - GROUND + 4, "#1a1d29");
    px(b, -3, top - 6, B.width + 6, 3, "#ffb703"); px(b, -3, top - 3, B.width + 6, 1, "#fb8500");     // cornisa dorada
    for (let x = 4; x < B.width; x += 24) px(b, x, top - 12, 10, 6, ["#ff4d6d", "#4dabf7", "#ffd43b", "#51cf66"][(x / 24 | 0) % 4]); // banderines del tejado
    px(b, B.width - 30, 6, 2, top - 12, "#566"); px(b, B.width - 31, 4, 5, 3, "#ff4d6d");
    for (const fl of B.floors) {
      const th = def.themes[fl.theme];
      for (const r of fl.rooms) {
        const wallH = r.h - HEAD - 12;
        px(b, r.x, r.y + HEAD, r.w, wallH, th.wall);                                                  // papel pintado a rayas
        for (let xx = r.x + 4; xx < r.x + r.w; xx += 12) px(b, xx, r.y + HEAD, 5, wallH, "rgba(255,255,255,.09)");
        px(b, r.x, r.y + r.h - 12 - 14, r.w, 14, th.wall2); px(b, r.x, r.y + r.h - 12 - 14, r.w, 1, "rgba(255,255,255,.35)"); // zócalo
        floorStrip(b, th, r.x, r.y + r.h - 12, r.w);
        if (r.type !== "elevator") { px(b, r.x + 6, r.y + r.h - 10, r.w - 12, 7, th.rug); for (let xx = r.x + 8; xx < r.x + r.w - 8; xx += 6) px(b, xx, r.y + r.h - 8, 2, 2, "rgba(255,255,255,.5)"); }  // alfombra
        px(b, r.x, r.y, r.w, HEAD, shade(th.wall2, 0.85)); px(b, r.x, r.y + HEAD - 2, r.w, 2, th.accent);   // cabecera
        px(b, r.x + r.w - 1, r.y, 1, r.h, "rgba(0,0,0,.4)"); px(b, r.x, r.y, 1, r.h, "rgba(255,255,255,.12)");
        px(b, r.x + r.w / 2 - 10, r.y + HEAD, 20, 2, "#fff7c2"); px(b, r.x + r.w / 2 - 2, r.y + HEAD - 0, 4, 1, "#fff");          // lámpara de techo
        if (r.type === "elevator") { px(b, r.x + 5, r.y + HEAD + 4, r.w - 10, r.h - HEAD - 16, "#aab4c8"); px(b, r.x + 5, r.y + HEAD + 4, r.w - 10, 2, "#dfe6f2"); px(b, r.x + r.w / 2 - 1, r.y + HEAD + 4, 2, r.h - HEAD - 16, "#5b6478"); px(b, r.x + r.w / 2 - 6, r.y + HEAD + 8 - 6, 12, 2, th.accent); }
        const items = r.decor ?? [];
        if (items.includes("window")) for (let x = r.x + 10; x + 22 < r.x + r.w - 6; x += 44) { px(b, x - 2, r.y + HEAD + 3, 22, 14, "#fff7ec"); windows.push({ x, y: r.y + HEAD + 5, w: 18, h: 10 }); }
        const floorY = r.y + r.h - 12; let rx = r.x + r.w - 6, n = 0;
        for (const it of items) {
          const d = DECOR[it]; if (!d || it === "window") continue;
          if (it === "bunting" || it === "clock" || it === "balloons") { dyn.push({ name: it, x: r.x, y: r.y, w: r.w, h: r.h, id: r.id }); continue; }
          if (r.type === "dept" && ++n > 2) break;
          if (it === "table") { d[2](b, r.x + (r.w - d[0]) / 2, floorY - 2); continue; }
          rx -= d[0] + 4; if (rx < r.x + 4) break;
          d[2](b, rx, floorY); if (DYN_DECOR.has(it)) dyn.push({ name: it, x: rx, y: floorY, id: r.id });
        }
        for (const dk of r.desks ?? []) {
          px(b, dk.x + 6, dk.y + 8, 20, 14, "#39406a"); px(b, dk.x + 7, dk.y + 8, 18, 3, "#4c558a");            // respaldo de la silla
          px(f, dk.x + 1, dk.y + 18, 40, 7, "#e9b57c"); px(f, dk.x + 1, dk.y + 18, 40, 1, "#f7d3a6"); px(f, dk.x + 1, dk.y + 25, 40, 2, "#b9824a");
          px(f, dk.x + 3, dk.y + 27, 2, 7, "#8a6038"); px(f, dk.x + 37, dk.y + 27, 2, 7, "#8a6038");
          px(f, dk.x + 29, dk.y + 5, 13, 11, "#2a2f45"); px(f, dk.x + 34, dk.y + 16, 3, 2, "#2a2f45"); px(f, dk.x + 29, dk.y + 5, 13, 1, th.accent);
          (PROPS[dk.props[0]] ?? PROPS.mug)(f, dk.x + 4, dk.y + 19); (PROPS[dk.props[1]] ?? PROPS.mug)(f, dk.x + 16, dk.y + 19);
        }
      }
      if (fl.w < B.width) { px(b, fl.w, fl.y, B.width - fl.w, fl.h, shade(th.wall, 0.5)); px(b, fl.w, fl.y + fl.h - 12, B.width - fl.w, 12, shade(th.floor, 0.5)); px(b, fl.w, fl.y, B.width - fl.w, HEAD, "rgba(0,0,0,.35)"); for (let x = fl.w + 10; x < B.width - 8; x += 14) px(b, x, fl.y + fl.h - 14, 7, 2, "#9ca3af"); } // expansión libre
      px(b, 0, fl.y + fl.h, B.width, SLAB, "#2b2f45"); px(b, 0, fl.y + fl.h, B.width, 1, "rgba(255,255,255,.2)");
    }
  }

  // ---------- actores ----------
  const slotCols = (r) => Math.max(1, Math.floor((r.w - 24) / 22));
  const slotPos = (room, j) => { const cols = slotCols(room); return { x: room.x + 12 + (j % cols) * 22, y: room.y + room.h - 14 - 32 - Math.floor(j / cols) * 6, room: room.id, floor: room.floor, stand: true }; };
  function targetOf(e, st) {
    const d = B.desk(e.id), seat = { x: d.x + 2, y: d.y - 10, room: d.room, floor: B.room(d.room).floor, seat: true };
    const room = (id) => B.room(id), meetId = st.room && room(st.room) ? st.room : { HEPHA: "hep-meet", CREW: "crew-meet", ENTERTAINMENT: "ent-meet" }[e.division];
    if (st.state === "meeting" && room(meetId)) return { room: meetId, slot: true };
    if (st.state === "resting") return { room: "lounge", slot: true };
    if (st.state === "inactive") return { ...seat, away: true };
    return seat;
  }
  function assign(states) {
    const used = {};
    for (const e of getEmp()) {
      const st = states[e.id] ?? { state: "unknown" }, t = targetOf(e, st);
      let a = actors.get(e.id);
      if (!a) { a = { id: e.id, x: 0, y: 0, alpha: 1, pose: "sit", t: null, st, floor: null, seed: (hash(e.id) % 1000) / 1000, dir: 1, react: null }; actors.set(e.id, a); }
      a.st = st;
      if (t.slot) { const r = B.room(t.room), cap = slotCols(r) * 3, j = used[t.room] = (used[t.room] ?? -1) + 1; a.t = j >= cap ? { ...targetOf(e, { state: "unknown" }), away: true } : slotPos(r, j); }
      else a.t = t;
      if (a.floor === null) { a.x = a.t.x; a.y = a.t.y; a.floor = a.t.floor; }
    }
  }
  function stepActors(dt) {
    let moving = false;
    for (const a of actors.values()) {
      const t = a.t; if (!t) continue;
      if (t.floor !== a.floor) { a.alpha -= dt * 3; moving = true; if (a.alpha <= 0) { a.alpha = 0; a.floor = t.floor; a.x = t.x; a.y = t.y; } continue; }
      const dx = t.x - a.x, dy = t.y - a.y, dist = Math.hypot(dx, dy);
      if (dist > 0.6) { const s = Math.min(dist, 110 * dt); a.x += (dx / dist) * s; a.y += (dy / dist) * s; moving = true; a.walking = true; if (Math.abs(dx) > 0.5) a.dir = dx > 0 ? 1 : -1; } else { a.x = t.x; a.y = t.y; a.walking = false; }
      a.alpha = Math.min(1, a.alpha + dt * 3);
      a.pose = a.walking ? "walk" : t.seat ? "sit" : "stand";
    }
    return moving;
  }

  // ---------- cámara ----------
  const inset = () => (W > 760 ? 150 : 0);
  const fit = (r, pad = 24) => { const z = Math.max(0.2, Math.min((W - inset() - pad * 2) / r.w, (H - pad * 2 - 56) / r.h)); return { x: r.x + r.w / 2 - inset() / 2 / z, y: r.y + r.h / 2 + 12 / z, z }; };
  function look(r, pad) { Object.assign(tgt, fit(r, pad)); stats.moving = true; }
  const api = {
    stats, cam, building: () => B, actors,
    showBuilding() { look({ x: 0, y: 0, w: B.width, h: B.height }, 20); },
    showFloor(id) { const f = B.floors.find((x) => x.id === id); look({ x: -6, y: f.y - 14, w: f.w + 12, h: f.h + 28 }, 20); },
    showRoom(id) { const r = B.room(id); look({ x: r.x, y: r.y - 6, w: r.w, h: r.h + 12 }, 28); },
    showDesk(id) { const d = B.desk(id); look({ x: d.x - 36, y: d.y - 24, w: 120, h: 84 }, 10); selected = id; },
    select(id) { selected = id; }, setHover(id) { hover = id; },
    poke(id, anim = "love", ms = 2200) { const a = actors.get(id); if (a) a.react = { anim, until: performance.now() + ms }; },
    zoomAt(sx, sy, f) { const w = api.toWorld(sx, sy); tgt.z = Math.max(0.25, Math.min(10, tgt.z * f)); tgt.x = w.x - (sx - W / 2) / tgt.z; tgt.y = w.y - (sy - H / 2) / tgt.z; stats.moving = true; },
    pan(dx, dy) { tgt.x -= dx / cam.z; tgt.y -= dy / cam.z; cam.x = tgt.x; cam.y = tgt.y; },
    toWorld: (sx, sy) => ({ x: (sx - W / 2) / cam.z + cam.x, y: (sy - H / 2) / cam.z + cam.y }),
    screenOf(id) { const a = actors.get(id); return a ? { x: (a.x + 14 - cam.x) * cam.z + W / 2, y: (a.y + 22 - cam.y) * cam.z + H / 2 } : null; },
    roomAt(wx, wy) { return B.rooms.find((r) => wx >= r.x && wx < r.x + r.w && wy >= r.y && wy < r.y + r.h) ?? null; },
    empAt(wx, wy) { let best = null; for (const a of actors.values()) if (a.alpha > 0.5 && !a.t?.away && wx >= a.x + 2 && wx < a.x + CW - 2 && wy >= a.y + 6 && wy < a.y + 34) if (!best || a.y > best.y) best = a; return best?.id ?? null; },
    setStates: assign, rebuild() { buildLayers(); }, setDragging(v) { dragging = v; },
    resize() { dpr = Math.min(2, window.devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; ctx.imageSmoothingEnabled = false; stats.moving = true; },
    stop() { running = false; }, camSnap() { Object.assign(cam, tgt); },
  };

  // ---------- efectos de partículas (puramente visuales) ----------
  function fx(kind, ax, ay, ts, seed) {
    const c = ctx, t = ts / 1000;
    if (kind === "zzz") for (let k = 0; k < 3; k++) { const ph = (t / 0.9 + k * 0.7) % 2.1; c.globalAlpha = 1 - ph / 2.1; glyph(c, GLYPH.z, ax + 22 + ph * 5, ay + OY - 4 - ph * 11, ["#cdb4ff", "#b794ff", "#9d7bff"][k]); }
    else if (kind === "notes") for (let k = 0; k < 2; k++) { const ph = (t / 0.75 + k * 0.5) % 1.5, nx = ax + (k ? 0 : 26) + (k ? -1 : 1) * ph * 5, ny = ay + OY + 2 - ph * 14, col = k ? "#ff6bd6" : "#4dd0e1"; c.globalAlpha = 1 - ph / 1.5; px(c, nx, ny, 3, 2, col); px(c, nx + 2, ny - 5, 1, 6, col); px(c, nx + 2, ny - 5, 3, 1, col); }
    else if (kind === "hearts") for (let k = 0; k < 2; k++) { const ph = (t / 0.8 + k * 0.7) % 1.8; c.globalAlpha = 1 - ph / 1.8; glyph(c, GLYPH.heart, ax + 8 + k * 11 + Math.sin(ph * 5) * 2, ay + OY - 4 - ph * 12, k ? "#ff8fa3" : "#ff4d6d"); }
    else if (kind === "confetti") for (let i = 0; i < 16; i++) { c.globalAlpha = 1; px(c, ax + 14 + Math.sin(i * 12.9) * 22 + Math.sin(t * 3 + i) * 2, ay + OY - 14 + ((t * 28 + i * 9.7) % 40), 2, i % 2 ? 3 : 2, CONF[i % 6]); }
    else if (kind === "sparkles") for (let k = 0; k < 3; k++) { const ph = (t * 1.6 + k * 0.33 + seed) % 1; if (ph < 0.6) { c.globalAlpha = 1 - ph / 0.6; glyph(c, GLYPH.plus, ax + 3 + k * 10, ay + OY - 6 - (k % 2) * 4, ["#fff3b0", "#ffd43b", "#ff9ee8"][k]); } }
    else if (kind === "bulb") { c.globalAlpha = 1; px(c, ax + 11, ay + OY - 14, 6, 6, "#ffe066"); px(c, ax + 13, ay + OY - 8, 2, 2, "#999"); px(c, ax + 9, ay + OY - 16, 1, 2, "#ffe066"); px(c, ax + 18, ay + OY - 16, 1, 2, "#ffe066"); px(c, ax + 13, ay + OY - 17, 2, 1, "#ffe066"); }
    else if (kind === "sweat") { c.globalAlpha = 1; px(c, ax + 22, ay + OY - 1 + ((t * 8) % 5), 2, 3, "#6ec6ff"); }
    else if (kind === "steam") for (let k = 0; k < 2; k++) { const ph = (t / 0.9 + k * 0.5) % 1.4; c.globalAlpha = (1 - ph / 1.4) * 0.8; px(c, ax + 22 + k * 3 + Math.sin(ph * 6) * 1.2, ay + OY - 3 - ph * 8, 1, 3, "#fff"); }
    else if (kind === "code") for (let k = 0; k < 3; k++) { const ph = (t * 1.2 + k * 0.33 + seed) % 1; c.globalAlpha = 1 - ph; px(c, ax + 30 + k * 3, ay + OY - 2 - ph * 14, 2, 2, ["#7ee787", "#79c0ff", "#ffa657"][k]); }
    else if (kind === "chat") { c.globalAlpha = 1; px(c, ax + 15, ay + OY - 14, 12, 8, "#fff"); px(c, ax + 17, ay + OY - 6, 2, 2, "#fff"); for (let k = 0; k < 3; k++) if (((t * 3) | 0) % 4 > k - 0) px(c, ax + 17 + k * 3, ay + OY - 11, 2, 2, "#3b4a6b"); }
    c.globalAlpha = 1;
  }

  // ---------- exterior ----------
  function exterior(ts, h, day) {
    const gW = B.width + 700, gx = -350, gy = B.height - GROUND, t = ts / 1000;
    px(ctx, gx, gy, gW, 10, rgb(mix([24, 60, 40], [92, 200, 106], day))); px(ctx, gx, gy + 10, gW, GROUND - 10, rgb(mix([28, 30, 44], [70, 76, 100], day)));
    px(ctx, gx, gy + GROUND, gW, 600, rgb(mix([20, 16, 24], [110, 74, 48], day)));
    for (let x = gx; x < gx + gW; x += 16) px(ctx, x, gy + 16, 8, 2, "#ffd43b");
    for (let x = gx + 6; x < gx + gW; x += 22) px(ctx, x, gy + 2 + (x % 3), 2, 3, rgb(mix([18, 90, 50], [60, 160, 70], day)));
    for (const tx of [-60, -150, B.width + 40, B.width + 140]) { px(ctx, tx, gy - 18, 5, 18, "#7b4a2b"); px(ctx, tx - 12, gy - 40, 29, 24, rgb(mix([20, 80, 50], [60, 190, 90], day))); px(ctx, tx - 6, gy - 46, 17, 8, rgb(mix([24, 96, 56], [90, 210, 110], day))); for (let k = 0; k < 4; k++) px(ctx, tx - 9 + k * 7, gy - 34 + (k % 2) * 8, 2, 2, ["#ff6b6b", "#ffd43b", "#ff9ee8", "#fff"][k]); }
    for (const [i, col] of ["#ef476f", "#118ab2", "#ffd166"].entries()) { const cx = ((t * (14 + i * 6) + i * 340) % (B.width + 500)) - 250; px(ctx, cx, gy + 11, 22, 5, col); px(ctx, cx + 4, gy + 8, 12, 4, col); px(ctx, cx + 5, gy + 9, 4, 2, "#bfe9ff"); px(ctx, cx + 3, gy + 15, 3, 2, "#111"); px(ctx, cx + 16, gy + 15, 3, 2, "#111"); }
    for (const sx of [-30, B.width + 20]) { px(ctx, sx, gy - 34, 2, 34, "#566"); px(ctx, sx - 4, gy - 36, 10, 3, "#ffe08a"); }
    // pájaros y globo aerostático
    ctx.fillStyle = day > 0.3 ? "#2b2d42" : "#0006";
    for (let i = 0; i < 4; i++) { const bx = ((t * (22 + i * 5) + i * 260) % (B.width + 400)) - 200, by = 8 + i * 9 + Math.sin(t * 2 + i) * 3, f = ((t * 6 + i) | 0) % 2; if (day > 0.3) { px(ctx, bx, by + f, 3, 1, "#2b2d42"); px(ctx, bx + 3, by + 1 - f, 3, 1, "#2b2d42"); px(ctx, bx + 6, by + f, 3, 1, "#2b2d42"); } }
    const bx = ((t * 5 + 200) % (B.width + 500)) - 250, by = 14 + Math.sin(t * 0.7) * 5;
    px(ctx, bx, by, 18, 14, "#ff6b6b"); px(ctx, bx + 3, by - 3, 12, 3, "#ff9ee8"); px(ctx, bx + 6, by, 6, 14, "#ffd43b"); px(ctx, bx + 4, by + 14, 10, 1, "#7b4a2b"); px(ctx, bx + 6, by + 15, 6, 4, "#a8744a");
  }

  // ---------- dibujo ----------
  function draw(ts) {
    const t0 = performance.now(), h = api.hour ?? 12, day = daylight(h), dark = 1 - day;
    nowTs = ts;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
    const twil = Math.max(0, 1 - Math.abs(day - 0.35) * 3.2);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgb(mix([8, 10, 44], [36, 132, 255], Math.pow(day, 0.7)))); g.addColorStop(0.7, rgb(mix(mix([30, 34, 86], [150, 214, 255], day), [255, 140, 120], twil * 0.6))); g.addColorStop(1, rgb(mix([40, 40, 100], [206, 240, 255], day)));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const z = cam.z; ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cam.x * z), dpr * (H / 2 - cam.y * z));
    const tick = Math.floor(ts / 125), emps = getEmp();
    if (dark > 0.2) for (const [sx, sy, p] of stars) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, (dark - 0.2) * 1.4) * (0.5 + 0.5 * Math.sin(ts / 400 + p))})`; ctx.fillRect(sx, sy - 24, 1 + (p % 7 === 0), 1 + (p % 7 === 0)); }
    const sunA = ((h - 6) / 12) * Math.PI, sx = B.width / 2 - Math.cos(sunA) * B.width * 0.62, sy = SKY - Math.sin(sunA) * 74 + 30;
    if (h >= 5.5 && h <= 18.5) { ctx.fillStyle = "rgba(255,226,120,.3)"; ctx.fillRect(sx - 12, sy - 12, 24, 24); for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4 + ts / 4000; px(ctx, sx + Math.cos(an) * 14 - 1, sy + Math.sin(an) * 14 - 1, 2, 2, "#ffe08a"); } px(ctx, sx - 7, sy - 7, 14, 14, "#ffd43b"); px(ctx, sx - 5, sy - 5, 10, 10, "#fff1a8"); }
    else { const ma = (((h + 6) % 24) / 12) * Math.PI, mx = B.width / 2 - Math.cos(ma) * B.width * 0.62, my = SKY - Math.sin(ma) * 74 + 30; px(ctx, mx - 6, my - 6, 12, 12, "#eef2ff"); px(ctx, mx - 2, my - 3, 3, 3, "#cfd6ee"); px(ctx, mx + 1, my + 1, 2, 2, "#cfd6ee"); }
    const cloud = mix([200, 210, 255], [255, 255, 255], day); ctx.fillStyle = `rgba(${cloud.join(",")},${0.35 + 0.55 * day})`;
    for (let i = 0; i < 6; i++) { const cx = ((ts / 1000) * (3 + i) + i * 260) % (B.width + 500) - 250, cy = 6 + (i % 3) * 8; ctx.fillRect(cx, cy, 36, 7); ctx.fillRect(cx + 8, cy - 4, 18, 5); ctx.fillRect(cx + 22, cy - 2, 14, 4); }
    exterior(ts, h, day);
    ctx.drawImage(back, -4, 0);
    // cristales: cielo de día, luz cálida de noche en salas ocupadas
    const occ = {};
    for (const e of emps) { const a = actors.get(e.id); if (!a) continue; const st = a.st.state; if (a.t && !a.t.away && (WORKING.has(st) || st === "meeting")) occ[a.t.room] = (occ[a.t.room] ?? 0) + 1; }
    const paneDay = rgb(mix([20, 28, 70], [120, 200, 255], day)), roomOfWin = (w) => B.rooms.find((r) => w.x >= r.x && w.x < r.x + r.w && w.y >= r.y && w.y < r.y + r.h);
    for (const w of windows) { const lit = dark > 0.4 && occ[roomOfWin(w)?.id]; ctx.fillStyle = lit ? "#ffd98a" : paneDay; ctx.fillRect(w.x, w.y, w.w, w.h); ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.fillRect(w.x + 2, w.y + 1, 5, 1); ctx.fillStyle = "#fff7ec"; ctx.fillRect(w.x + 8, w.y, 2, w.h); ctx.fillRect(w.x, w.y + 4, w.w, 1); }
    // decoración animada
    const clockMs = nowMs();
    for (const d of dyn) {
      if (d.name === "bunting") { for (let x = d.x + 4; x < d.x + d.w - 8; x += 9) { const sag = Math.sin(((x - d.x) / d.w) * Math.PI) * 5; px(ctx, x, d.y + HEAD + 3 + sag, 7, 1, "#fff"); px(ctx, x + 1, d.y + HEAD + 4 + sag, 5, 3, CONF[(x / 9 | 0) % 6]); px(ctx, x + 2, d.y + HEAD + 7 + sag, 3, 1, CONF[(x / 9 | 0) % 6]); if (((ts / 300 | 0) + (x / 9 | 0)) % 5 === 0) px(ctx, x + 3, d.y + HEAD + 3 + sag, 1, 1, "#fffbe6"); } }
      else if (d.name === "clock") { const cx = d.x + d.w / 2 + 40, cy = d.y + HEAD + 12, hr = ((clockMs % 86400000) / 3600000), mn = (hr % 1) * 60; px(ctx, cx - 6, cy - 6, 12, 12, "#2b2d42"); px(ctx, cx - 5, cy - 5, 10, 10, "#fff"); const hx = Math.sin((hr % 12) / 12 * 6.283) * 3, hy = -Math.cos((hr % 12) / 12 * 6.283) * 3, mx = Math.sin(mn / 60 * 6.283) * 4, my = -Math.cos(mn / 60 * 6.283) * 4; px(ctx, cx + hx - 0.5, cy + hy - 0.5, 1.5, 1.5, "#2b2d42"); px(ctx, cx + mx - 0.5, cy + my - 0.5, 1, 1, "#e63946"); px(ctx, cx, cy, 1, 1, "#2b2d42"); }
      else if (d.name === "fishtank") { for (let k = 0; k < 3; k++) { const fx2 = d.x + 3 + ((ts / (40 + k * 18) + k * 9) % 22), fy = d.y - 17 + k * 4 + Math.sin(ts / 300 + k) * 1; px(ctx, fx2, fy, 4, 2, ["#ff9f1c", "#ff4d6d", "#ffd43b"][k]); px(ctx, fx2 + (k % 2 ? -1 : 4), fy, 1, 2, ["#ff9f1c", "#ff4d6d", "#ffd43b"][k]); } for (let k = 0; k < 3; k++) { const ph = (ts / 900 + k * 0.4) % 1.2; px(ctx, d.x + 5 + k * 8, d.y - 5 - ph * 14, 1, 1, "rgba(255,255,255,.8)"); } }
      else if (d.name === "lavalamp") { for (let k = 0; k < 2; k++) px(ctx, d.x + 2, d.y - 15 + ((Math.sin(ts / 900 + k * 2) + 1) * 4 + k * 4), 4, 4, k ? "#ff6bd6" : "#ffb347"); }
      else if (d.name === "balloons") { for (let k = 0; k < 4; k++) { const bx2 = d.x + d.w - 22 + (k % 2) * 8 + Math.sin(ts / 700 + k) * 1.2, by2 = d.y + HEAD + 10 + Math.sin(ts / 900 + k * 1.7) * 3 + (k > 1 ? 7 : 0); px(ctx, bx2, by2, 6, 7, CONF[k]); px(ctx, bx2 + 1, by2 + 1, 2, 2, "rgba(255,255,255,.6)"); px(ctx, bx2 + 3, by2 + 7, 1, 10, "#fff"); } }
    }
    // actores: sentados → frente de mesa → pantallas → de pie/caminando
    const seated = [], standing = [];
    for (const e of emps) { const a = actors.get(e.id); if (!a || a.alpha <= 0 || a.t?.away) continue; (a.pose === "sit" && !a.walking ? seated : standing).push([e, a]); }
    const drawActor = ([e, a]) => {
      const st = a.st, off = st.state === "disconnected", recent = st.state === "unknown" && st.provenance === "historical" && st.summary !== undefined && st.since && Date.now() - st.since < 8000;
      if (e.id === hover && !a.walking && (!a.react || ts > a.react.until)) a.react = { anim: "wave", until: ts + 350 };
      const anim = pickAnim({ base: animationFor(e, st.state), state: st.state, ts, seed: a.seed, walking: a.walking, react: a.react, recentDone: recent }), p = poseOf(anim, ts, a.seed);
      a.anim = anim; a.fx = p.fx;
      const spr = clawd(looks[e.id], p, a.pose !== "sit");
      ctx.globalAlpha = a.alpha * (off ? 0.32 : 1);
      if (a.pose !== "sit") { ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(Math.round(a.x) + 5, Math.round(a.y) + 31, 18, 2); }
      if (a.dir < 0 && a.pose !== "sit") { ctx.save(); ctx.translate(Math.round(a.x) + CW, Math.round(a.y)); ctx.scale(-1, 1); ctx.drawImage(spr, 0, 0); ctx.restore(); } else ctx.drawImage(spr, Math.round(a.x), Math.round(a.y));
      ctx.globalAlpha = 1;
    };
    seated.forEach(drawActor);
    ctx.drawImage(front, -4, 0);
    for (const r of B.rooms) for (const dk of r.desks ?? []) {
      const a = actors.get(dk.id), st = a?.st ?? { state: "unknown" }, here = a && a.t?.seat && !a.t.away && a.alpha > 0.9 && !a.walking;
      const mode = !here ? "off" : WORKING.has(st.state) ? "on" : st.state === "unknown" || st.state === "outdated" ? "unk" : st.state === "waiting" ? "dim" : "off";
      screen(ctx, dk.x + 30, dk.y + 6, mode, WORKING.has(st.state) ? activityOf(dk.e) : "", tick);
    }
    standing.sort((p, q) => p[1].y - q[1].y).forEach(drawActor);
    for (const [, a] of [...seated, ...standing]) if (a.fx) fx(a.fx, Math.round(a.x), Math.round(a.y), ts, a.seed);
    // neón del tejado
    { const top = B.floors[0].y, pulse = 0.5 + 0.5 * Math.sin(ts / 500), col = `hsl(${170 + 130 * pulse},90%,62%)`; px(ctx, B.width / 2 - 60, 8, 116, 30, "#0b0e16"); px(ctx, B.width / 2 - 60, 8, 116, 1, col);
      for (const [i, ch] of [..."CUZOO"].entries()) glyph(ctx, FONT[ch].flatMap((r) => [r, r, r, r]).map((r) => [...r].flatMap((v) => [v, v, v, v]).join("")), B.width / 2 - 54 + i * 22, 13, col); void top; }
    // luz ambiental: noche suave y salas ocupadas
    if (dark > 0.05) {
      const top = B.floors[0].y - 6; ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = rgb(mix([255, 255, 255], [118, 112, 190], dark)); ctx.fillRect(-4, top, B.width + 8, B.height - top - GROUND);
      ctx.globalCompositeOperation = "lighter";
      for (const r of B.rooms) if (occ[r.id]) { const gr = ctx.createLinearGradient(0, r.y, 0, r.y + r.h); gr.addColorStop(0, `rgba(255,214,150,${0.06 * dark})`); gr.addColorStop(1, `rgba(255,190,110,${0.2 * dark})`); ctx.fillStyle = gr; ctx.fillRect(r.x, r.y, r.w, r.h); }
      ctx.globalCompositeOperation = "source-over";
    }
    for (const r of B.rooms) if (r.type === "meeting" && occ[r.id]) { ctx.fillStyle = "#ff4d6d"; ctx.fillRect(r.x + r.w - 9, r.y + 4, 6, 6); ctx.fillStyle = "#fff"; ctx.fillRect(r.x + r.w - 7, r.y + 6, 2, 2); }
    // ---------- capa en pantalla: etiquetas y marcadores ----------
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const S = (wx, wy) => [(wx - cam.x) * z + W / 2, (wy - cam.y) * z + H / 2];
    ctx.textBaseline = "top";
    for (const r of B.rooms) {
      const [x, y] = S(r.x, r.y), w = r.w * z; if (x > W || y > H || x + w < 0) continue;
      const fs = Math.max(9, Math.min(15, 5.2 * z)); ctx.font = `700 ${fs}px system-ui,sans-serif`;
      const label = r.type === "elevator" ? "↕" : r.name; if (ctx.measureText(label).width > w - 6 && z < 1.6) continue;
      ctx.fillStyle = "#ffffff"; ctx.fillText(label, x + 4, y + 2 * z, w - 8);
      if (r.type === "dept" && z >= 1.2) { ctx.font = `600 ${Math.max(8, fs - 3)}px system-ui`; ctx.fillStyle = "#ffe9a8"; const txt = `${r.desks.length}`; ctx.fillText(txt, x + w - ctx.measureText(txt).width - 6, y + 2 * z); }
    }
    for (const e of emps) {
      const a = actors.get(e.id); if (!a || a.t?.away) continue; const [x, y] = S(a.x, a.y); if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
      const st = a.st, col = STATE_COLOR[st.state], sim = st.provenance === "simulated", r = Math.min(6, Math.max(2, 1.7 * z));
      if (z >= 0.55) { const cx = x + 26 * z, cy = y + (OY - 2) * z; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); if (sim) { ctx.lineWidth = Math.max(1, z * .5); ctx.strokeStyle = col; ctx.stroke(); } else { ctx.fillStyle = col; ctx.fill(); }
        if (z >= 1.4 && (st.state === "unknown" || st.state === "outdated")) { ctx.fillStyle = "#cbd5e1"; ctx.font = `700 ${Math.max(8, 4.2 * z)}px system-ui`; ctx.fillText(st.state === "unknown" ? "?" : "⏱", cx + r + 2, cy - r); }
        if (z >= 1.4 && st.state === "disconnected") { ctx.fillStyle = "#ef4444"; ctx.font = `700 ${Math.max(8, 4.2 * z)}px system-ui`; ctx.fillText("✕", cx + r + 2, cy - r); } }
      if (e.id === selected || e.id === hover) { ctx.strokeStyle = e.id === selected ? "#fff" : "#ffd166"; ctx.lineWidth = 2; ctx.strokeRect(x + 1 * z, y + 6 * z, 26 * z, 28 * z); }
      if (z >= 2.4 && a.t?.seat) { ctx.font = `600 ${Math.min(13, 3.6 * z)}px system-ui`; ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.fillText(e.name.split(" ")[0], x + 14 * z, y + 46 * z); ctx.textAlign = "left"; }
    }
    if (simFlag()) { ctx.fillStyle = "rgba(180,83,9,.92)"; ctx.fillRect(W - 232, H - 30, 224, 22); ctx.fillStyle = "#fff"; ctx.font = "700 12px system-ui"; ctx.fillText("SIMULACIÓN · no es actividad real", W - 224, H - 25); }
    stats.ms = stats.ms * 0.9 + (performance.now() - t0) * 0.1;
  }

  function loop(ts) {
    if (!running) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (ts - last) / 1000); last = ts;
    const k = 1 - Math.exp(-dt * 7);
    cam.x = lerp(cam.x, tgt.x, k); cam.y = lerp(cam.y, tgt.y, k); cam.z = Math.exp(lerp(Math.log(cam.z), Math.log(tgt.z), k));
    const camMoving = Math.abs(cam.x - tgt.x) + Math.abs(cam.y - tgt.y) > 0.3 || Math.abs(cam.z - tgt.z) > 0.002;
    if (!camMoving && stats.moving) { Object.assign(cam, tgt); stats.moving = false; draw(ts); stats.frames++; lastDraw = ts; }
    const actorMoving = stepActors(dt);
    if (document.hidden) return;
    if (camMoving || actorMoving || dragging || ts - lastDraw >= 66) { stats.frameMs = ts - lastDraw; lastDraw = ts; draw(ts); stats.frames++; }   // reposo: ~15 fps (animaciones a 8 pasos/s)
    if (ts - fpsT >= 1000) { stats.fps = stats.frames; stats.frames = 0; fpsT = ts; }
  }
  api.start = () => { api.resize(); buildLayers(); api.camSnap(); requestAnimationFrame(loop); };
  api.draw = (ts = performance.now()) => draw(ts);
  void nowTs; void lerp;
  return api;
}
