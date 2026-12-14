// Renderizador canvas: capas estáticas cacheadas + capa dinámica con ritmo controlado. Sin red, sin modelo.
import { DESK, PAD, HEAD, SLAB, SKY, GROUND } from "./building.js";
import { hash } from "./appearance.js";
import { mk, clawd, screen, PROPS, DECOR, shade } from "./sprites.js";
import { animationFor, activityOf, WORKING, daylight } from "./sim.js";

export const STATE_COLOR = { working: "#3ddc84", collaborating: "#2dd4bf", meeting: "#a78bfa", researching: "#38bdf8", waiting: "#facc15", resting: "#60a5fa", inactive: "#94a3b8", disconnected: "#ef4444", unavailable: "#fb923c", unknown: "#9ca3af", outdated: "#9ca3af" };
const FONT = { C: ["0111", "1000", "1000", "1000", "0111"], U: ["1001", "1001", "1001", "1001", "0110"], Z: ["1111", "0001", "0110", "1000", "1111"], O: ["0110", "1001", "1001", "1001", "0110"] };
const lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));
const rgb = (a) => `rgb(${a[0]},${a[1]},${a[2]})`;

export function createRenderer(canvas, { building: B, def, looks, getState, getEmp, simFlag }) {
  const ctx = canvas.getContext("2d");
  const cam = { x: B.width / 2, y: B.height / 2, z: 1 }, tgt = { ...cam };
  const stats = { fps: 0, frames: 0, ms: 0, frameMs: 0, moving: false };
  let W = 0, H = 0, dpr = 1, back, front, hover = null, selected = null, last = 0, lastDraw = 0, fpsT = 0, running = true, rev = 0, dragging = false;
  const actors = new Map(), windows = [], stars = Array.from({ length: 60 }, (_, i) => [hash("s" + i) % 1100, hash("t" + i) % (SKY + 20)]);
  const sit = {}; // reservas de sitio en salas compartidas: roomId → [ids]

  // ---------- capas estáticas ----------
  function buildLayers() {
    windows.length = 0;
    const pad = 4, w = B.width + pad * 2, h = B.height;
    [back] = mk(w, h); [front] = mk(w, h);
    const b = back.getContext("2d"), f = front.getContext("2d");
    b.translate(pad, 0); f.translate(pad, 0);
    const top = B.floors[0].y;
    b.fillStyle = "#1a1d29"; b.fillRect(-3, top - 4, B.width + 6, B.height - top - GROUND + 4);        // casco del edificio
    b.fillStyle = "#2b3040"; b.fillRect(-3, top - 6, B.width + 6, 3);
    b.fillStyle = "#0b0e16"; b.fillRect(B.width / 2 - 60, 8, 116, 30); b.fillStyle = "#35d1c0"; b.fillRect(B.width / 2 - 60, 8, 116, 1);
    for (const [i, ch] of [..."CUZOO"].entries()) { const g = FONT[ch], x0 = B.width / 2 - 52 + i * 21; g.forEach((row, ry) => [...row].forEach((v, rx) => v === "1" && (b.fillStyle = "#35d1c0", b.fillRect(x0 + rx * 4, 14 + ry * 4, 4, 4)))); }
    b.fillStyle = "#566"; b.fillRect(B.width - 30, 6, 2, top - 12); b.fillStyle = "#ff4d6d"; b.fillRect(B.width - 31, 4, 4, 3);
    for (const fl of B.floors) {
      const th = def.themes[fl.theme];
      for (const r of fl.rooms) {
        b.fillStyle = th.wall; b.fillRect(r.x, r.y, r.w, r.h);
        b.fillStyle = th.floor; b.fillRect(r.x, r.y + r.h - 12, r.w, 12);
        b.fillStyle = "rgba(0,0,0,.28)"; b.fillRect(r.x, r.y, r.w, HEAD);                        // banda del título
        b.fillStyle = th.accent; b.fillRect(r.x, r.y + HEAD - 1, r.w, 1);
        b.fillStyle = "rgba(0,0,0,.45)"; b.fillRect(r.x + r.w - 1, r.y, 1, r.h);
        if (r.type === "elevator") { b.fillStyle = "#3a4152"; b.fillRect(r.x + 6, r.y + HEAD + 4, r.w - 12, r.h - HEAD - 16); b.fillStyle = "#1e2330"; b.fillRect(r.x + r.w / 2 - 1, r.y + HEAD + 4, 2, r.h - HEAD - 16); b.fillStyle = th.accent; b.fillRect(r.x + r.w / 2 - 6, r.y + HEAD + 8, 12, 2); }
        // decoración: ventanas en la pared, mobiliario a la derecha o centrado
        const items = r.decor ?? [];
        if (items.includes("window")) for (let x = r.x + 10; x + 18 < r.x + r.w - 6; x += 40) { b.fillStyle = "#0b0e16"; b.fillRect(x - 1, r.y + HEAD + 2, 18, 12); windows.push({ x, y: r.y + HEAD + 3, w: 16, h: 10 }); }
        const floorY = r.y + r.h - 10; let rx = r.x + r.w - 6; let n = 0;
        for (const it of items) {
          const d = DECOR[it]; if (!d || it === "window") continue;
          if (r.type === "dept" && ++n > 2) break;
          if (it === "table") { d[2](b, r.x + (r.w - d[0]) / 2, floorY - 2); continue; }
          rx -= d[0] + 4; if (rx < r.x + 4) break;
          d[2](b, rx, floorY);
        }
        // mesas, sillas y objetos
        for (const dk of r.desks ?? []) {
          b.fillStyle = "#222836"; b.fillRect(dk.x + 3, dk.y + 12, 12, 11); b.fillStyle = "#2c3446"; b.fillRect(dk.x + 4, dk.y + 12, 10, 3);   // respaldo de silla
          const g = f;
          g.fillStyle = "#b08050"; g.fillRect(dk.x + 1, dk.y + 19, 28, 7); g.fillStyle = "#8a6038"; g.fillRect(dk.x + 1, dk.y + 26, 28, 2);
          g.fillStyle = "#6b4a2a"; g.fillRect(dk.x + 3, dk.y + 28, 2, 5); g.fillRect(dk.x + 25, dk.y + 28, 2, 5);
          g.fillStyle = "#20242f"; g.fillRect(dk.x + 16, dk.y + 9, 13, 11); g.fillRect(dk.x + 21, dk.y + 20, 3, 2);
          (PROPS[dk.props[0]] ?? PROPS.mug)(g, dk.x + 3, dk.y + 20); (PROPS[dk.props[1]] ?? PROPS.mug)(g, dk.x + 12, dk.y + 20);
        }
        if (r.type === "meeting" || r.type === "lounge") { /* sin escritorios: las personas se colocan de pie */ }
      }
      if (fl.w < B.width) { b.fillStyle = shade(th.wall, 0.55); b.fillRect(fl.w, fl.y, B.width - fl.w, fl.h); b.fillStyle = shade(th.floor, 0.5); b.fillRect(fl.w, fl.y + fl.h - 12, B.width - fl.w, 12); b.fillStyle = "rgba(0,0,0,.35)"; b.fillRect(fl.w, fl.y, B.width - fl.w, HEAD); b.fillStyle = "#6b7280"; for (let x = fl.w + 10; x < B.width - 8; x += 14) b.fillRect(x, fl.y + fl.h - 14, 7, 2); } // espacio de expansión libre
      b.fillStyle = "#0e1017"; b.fillRect(0, fl.y + fl.h, B.width, SLAB);
    }
    b.fillStyle = "#1c3a24"; b.fillRect(-pad, B.height - GROUND, B.width + 2 * pad, GROUND);
    b.fillStyle = "#294d30"; for (let x = 0; x < B.width; x += 14) b.fillRect(x, B.height - GROUND, 7, 3);
    b.fillStyle = "#4a3a2a"; b.fillRect(B.width / 2 - 20, B.height - GROUND, 40, 5);
    rev++;
  }

  // ---------- actores ----------
  const slotPos = (room, j, stand) => ({ x: room.x + 14 + (j % Math.max(1, Math.floor((room.w - 28) / 18))) * 18, y: room.y + room.h - 12 - 20 - Math.floor(j / Math.max(1, Math.floor((room.w - 28) / 18))) * 6, room: room.id, floor: room.floor, stand: true });
  function targetOf(e, st) {
    const d = B.desk(e.id), seat = { x: d.x + 2, y: d.y + 4, room: d.room, floor: B.room(d.room).floor, seat: true };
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
      if (!a) { a = { id: e.id, x: 0, y: 0, alpha: 1, pose: "sit", t: null, st, floor: null }; actors.set(e.id, a); }
      a.st = st;
      if (t.slot) {
        const r = B.room(t.room), cap = Math.floor((r.w - 28) / 18) * 3, j = used[t.room] = (used[t.room] ?? -1) + 1;
        if (j >= cap) { a.t = { ...targetOf(e, { state: "unknown" }), away: true }; } else a.t = slotPos(r, j, true);
      } else a.t = t;
      if (a.floor === null) { a.x = a.t.x; a.y = a.t.y; a.floor = a.t.floor; }
    }
  }
  function stepActors(dt) {
    let moving = false;
    for (const a of actors.values()) {
      const t = a.t; if (!t) continue;
      if (t.floor !== a.floor) { a.alpha -= dt * 3; moving = true; if (a.alpha <= 0) { a.alpha = 0; a.floor = t.floor; a.x = t.x; a.y = t.y; } continue; }
      const dx = t.x - a.x, dy = t.y - a.y, dist = Math.hypot(dx, dy);
      if (dist > 0.6) { const s = Math.min(dist, 70 * dt); a.x += (dx / dist) * s; a.y += (dy / dist) * s; moving = true; a.walking = true; } else { a.x = t.x; a.y = t.y; a.walking = false; }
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
    showDesk(id) { const d = B.desk(id); look({ x: d.x - 40, y: d.y - 24, w: 110, h: 84 }, 10); selected = id; },
    select(id) { selected = id; }, setHover(id) { hover = id; },
    zoomAt(sx, sy, f) { const w = api.toWorld(sx, sy); tgt.z = Math.max(0.25, Math.min(10, tgt.z * f)); tgt.x = w.x - (sx - W / 2) / tgt.z; tgt.y = w.y - (sy - H / 2) / tgt.z; stats.moving = true; },
    pan(dx, dy) { tgt.x -= dx / cam.z; tgt.y -= dy / cam.z; cam.x = tgt.x; cam.y = tgt.y; },
    toWorld: (sx, sy) => ({ x: (sx - W / 2) / cam.z + cam.x, y: (sy - H / 2) / cam.z + cam.y }),
    screenOf(id) { const a = actors.get(id); return a ? { x: (a.x + 8 - cam.x) * cam.z + W / 2, y: (a.y + 8 - cam.y) * cam.z + H / 2 } : null; },
    roomAt(wx, wy) { return B.rooms.find((r) => wx >= r.x && wx < r.x + r.w && wy >= r.y && wy < r.y + r.h) ?? null; },
    empAt(wx, wy) { let best = null; for (const a of actors.values()) if (a.alpha > 0.5 && !a.t?.away && wx >= a.x && wx < a.x + 16 && wy >= a.y && wy < a.y + 20) if (!best || a.y > best.y) best = a; return best?.id ?? null; },
    setStates: assign, rebuild() { buildLayers(); }, setDragging(v) { dragging = v; },
    resize() { dpr = Math.min(2, window.devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; ctx.imageSmoothingEnabled = false; stats.moving = true; },
    stop() { running = false; }, camSnap() { Object.assign(cam, tgt); },
  };

  // ---------- dibujo ----------
  function draw(ts) {
    const t0 = performance.now(), h = api.hour ?? 12, day = daylight(h), dark = 1 - day;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
    const sky = mix([6, 10, 34], [118, 196, 255], Math.pow(day, 0.7)); ctx.fillStyle = rgb(sky); ctx.fillRect(0, 0, W, H);
    const z = cam.z; ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cam.x * z), dpr * (H / 2 - cam.y * z));
    const tick = Math.floor(ts / 140);
    if (dark > 0.25) { ctx.fillStyle = `rgba(255,255,255,${(dark - 0.25) * 1.2})`; for (const [sx, sy] of stars) ctx.fillRect(sx - 40, sy - 20, 1, 1); }
    const sunA = ((h - 6) / 12) * Math.PI, sx = B.width / 2 - Math.cos(sunA) * B.width * 0.62, sy = SKY - Math.sin(sunA) * 70 + 30;
    if (h >= 6 && h <= 18) { ctx.fillStyle = "#ffe08a"; ctx.fillRect(sx - 6, sy - 6, 12, 12); } else { const ma = (((h + 6) % 24) / 12) * Math.PI, mx = B.width / 2 - Math.cos(ma) * B.width * 0.62, my = SKY - Math.sin(ma) * 70 + 30; ctx.fillStyle = "#dfe6f5"; ctx.fillRect(mx - 5, my - 5, 10, 10); }
    ctx.fillStyle = `rgba(255,255,255,${0.15 + 0.5 * day})`; for (let i = 0; i < 4; i++) { const cx = ((ts / 1000) * 4 + i * 300) % (B.width + 200) - 100; ctx.fillRect(cx, 8 + i * 6, 34, 6); ctx.fillRect(cx + 8, 4 + i * 6, 18, 4); }
    ctx.drawImage(back, -4, 0);
    // cristales: reflejan el cielo
    const pane = rgb(mix([14, 20, 50], [140, 205, 255], day)); for (const w of windows) { ctx.fillStyle = pane; ctx.fillRect(w.x, w.y, w.w, w.h); ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.fillRect(w.x + 2, w.y + 1, 4, 1); ctx.fillStyle = "#0b0e16"; ctx.fillRect(w.x + 7, w.y, 2, w.h); ctx.fillRect(w.x, w.y + 4, w.w, 1); }
    const occ = {}, emps = getEmp();
    for (const e of emps) { const a = actors.get(e.id); if (!a) continue; const st = a.st.state; if (a.t && !a.t.away && (WORKING.has(st) || st === "meeting")) occ[a.t.room] = (occ[a.t.room] ?? 0) + 1; }
    // actores sentados → frente de mesa → pantallas → de pie/caminando
    const seated = [], standing = [];
    for (const e of emps) { const a = actors.get(e.id); if (!a || a.alpha <= 0 || a.t?.away) continue; (a.pose === "sit" && !a.walking ? seated : standing).push([e, a]); }
    const blinkOf = (id) => (ts + (hash(id) % 4000)) % 4300 < 140;
    const drawActor = ([e, a]) => {
      const st = a.st, off = st.state === "disconnected", animKind = animationFor(e, st.state), anim = off ? "none" : a.walking ? "none" : animKind;
      const spr = clawd(looks[e.id], a.pose === "walk" ? "walk" : a.pose, anim !== "none" && anim !== "idle" && anim !== "rest" ? tick % 4 : 0, blinkOf(e.id) || st.state === "resting", anim);
      ctx.globalAlpha = a.alpha * (off ? 0.3 : 1); ctx.drawImage(spr, Math.round(a.x), Math.round(a.y)); ctx.globalAlpha = 1;
    };
    seated.forEach(drawActor);
    ctx.drawImage(front, -4, 0);
    for (const r of B.rooms) for (const dk of r.desks ?? []) {
      const a = actors.get(dk.id), st = a?.st ?? { state: "unknown" }, here = a && a.t?.seat && !a.t.away && a.alpha > 0.9 && !a.walking;
      const mode = !here ? "off" : WORKING.has(st.state) ? "on" : st.state === "unknown" || st.state === "outdated" ? "unk" : st.state === "waiting" ? "dim" : "off";
      screen(ctx, dk.x + 17, dk.y + 10, mode, WORKING.has(st.state) ? activityOf(dk.e) : "", tick);
    }
    standing.sort((p, q) => p[1].y - q[1].y).forEach(drawActor);
    // luz ambiental: noche + salas ocupadas
    if (dark > 0.05) {
      const top = B.floors[0].y - 6; ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = rgb(mix([255, 255, 255], [70, 80, 140], dark * 0.9)); ctx.fillRect(-4, top, B.width + 8, B.height - top - GROUND);
      ctx.globalCompositeOperation = "lighter";
      for (const r of B.rooms) if (occ[r.id]) { const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, `rgba(255,214,150,${0.05 * dark})`); g.addColorStop(1, `rgba(255,190,110,${0.16 * dark})`); ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h); }
      ctx.globalCompositeOperation = "source-over";
    }
    // salas ocupadas por una reunión: marca de "ocupada"
    for (const r of B.rooms) if (r.type === "meeting" && occ[r.id]) { ctx.fillStyle = "#a78bfa"; ctx.fillRect(r.x + r.w - 8, r.y + 4, 5, 5); }
    // ---------- capa en pantalla: etiquetas y marcadores ----------
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const S = (wx, wy) => [(wx - cam.x) * z + W / 2, (wy - cam.y) * z + H / 2];
    ctx.textBaseline = "top";
    for (const r of B.rooms) {
      const [x, y] = S(r.x, r.y), w = r.w * z; if (x > W || y > H || x + w < 0) continue;
      const fs = Math.max(9, Math.min(15, 5.2 * z)); ctx.font = `700 ${fs}px system-ui,sans-serif`;
      const label = r.type === "elevator" ? "↕" : r.name; if (ctx.measureText(label).width > w - 6 && z < 1.6) continue;
      ctx.fillStyle = "#e9edf7"; ctx.fillText(label, x + 4, y + 2 * z, w - 8);
      if (r.type === "dept" && z >= 1.2) { ctx.font = `600 ${Math.max(8, fs - 3)}px system-ui`; ctx.fillStyle = "#9aa6bd"; const txt = `${r.desks.length}`; ctx.fillText(txt, x + w - ctx.measureText(txt).width - 6, y + 2 * z); }
    }
    for (const e of emps) {
      const a = actors.get(e.id); if (!a || a.t?.away) continue; const [x, y] = S(a.x, a.y); if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
      const st = a.st, col = STATE_COLOR[st.state], sim = st.provenance === "simulated", r = Math.min(6, Math.max(2, 1.7 * z));
      if (z >= 0.55) { const cx = x + 8 * z, cy = y - 1.5 * z; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); if (sim) { ctx.lineWidth = Math.max(1, z * .5); ctx.strokeStyle = col; ctx.stroke(); } else { ctx.fillStyle = col; ctx.fill(); }
        if (z >= 1.4 && (st.state === "unknown" || st.state === "outdated")) { ctx.fillStyle = "#cbd5e1"; ctx.font = `700 ${Math.max(8, 4.2 * z)}px system-ui`; ctx.fillText(st.state === "unknown" ? "?" : "⏱", cx + r + 2, cy - r); }
        if (z >= 1.4 && st.state === "disconnected") { ctx.fillStyle = "#ef4444"; ctx.font = `700 ${Math.max(8, 4.2 * z)}px system-ui`; ctx.fillText("✕", cx + r + 2, cy - r); } }
      if (e.id === selected || e.id === hover) { ctx.strokeStyle = e.id === selected ? "#fff" : "#ffd166"; ctx.lineWidth = 2; ctx.strokeRect(x - 2, y - 3, 20 * z, 24 * z); }
      if (z >= 2.4 && a.t?.seat) { ctx.font = `600 ${Math.min(13, 3.6 * z)}px system-ui`; ctx.fillStyle = "#f1f5f9"; ctx.textAlign = "center"; ctx.fillText(e.name.split(" ")[0], x + 8 * z, y + 29 * z); ctx.textAlign = "left"; }
    }
    if (simFlag()) { ctx.fillStyle = "rgba(180,83,9,.9)"; ctx.fillRect(W - 232, H - 30, 224, 22); ctx.fillStyle = "#fff"; ctx.font = "700 12px system-ui"; ctx.fillText("SIMULACIÓN · no es actividad real", W - 224, H - 25); }
    stats.ms = stats.ms * 0.9 + (performance.now() - t0) * 0.1;
  }

  function loop(ts) {
    if (!running) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (ts - last) / 1000); last = ts;
    const k = 1 - Math.exp(-dt * 7), prev = { ...cam };
    cam.x = lerp(cam.x, tgt.x, k); cam.y = lerp(cam.y, tgt.y, k); cam.z = Math.exp(lerp(Math.log(cam.z), Math.log(tgt.z), k));
    const camMoving = Math.abs(cam.x - tgt.x) + Math.abs(cam.y - tgt.y) > 0.3 || Math.abs(cam.z - tgt.z) > 0.002;
    if (!camMoving && stats.moving) { Object.assign(cam, tgt); stats.moving = false; draw(ts); stats.frames++; lastDraw = ts; }
    const actorMoving = stepActors(dt);
    if (document.hidden) return;
    if (camMoving || actorMoving || dragging || ts - lastDraw >= 83) {      // reposo: 12 fps; en movimiento: tasa completa
      stats.frameMs = ts - lastDraw; lastDraw = ts; draw(ts); stats.frames++;
    }
    if (ts - fpsT >= 1000) { stats.fps = stats.frames; stats.frames = 0; fpsT = ts; }
  }
  api.start = () => { api.resize(); buildLayers(); api.camSnap(); requestAnimationFrame(loop); };
  return api;
}
