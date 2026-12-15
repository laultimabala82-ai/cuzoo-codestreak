// Pruebas de navegador (Playwright): M1 navegación, M2 persistencia, M4 cero llamadas a modelos, M5 búsqueda, M6 rendimiento.
// Uso: node test/e2e.mjs [url]   (el servidor debe estar en marcha: python3 server.py)
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdtempSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
// servidor propio con registro de eventos aislado: la prueba no depende de ~/.cuzoo
const HOME = mkdtempSync(join(tmpdir(), "cuzoo-e2e-")), PORT = 8791, URL_ = `http://127.0.0.1:${PORT}/`;
const srv = spawn("python3", [new URL("../server.py", import.meta.url).pathname, "--port", String(PORT)], { env: { ...process.env, CUZOO_HOME: HOME }, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1200));
const emit = (o) => appendFileSync(join(HOME, "events.jsonl"), JSON.stringify(o) + "\n");
let fails = 0;
const ok = (c, m) => { console.log(`${c ? "PASS" : "FAIL"}  ${m}`); if (!c) fails++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
const page = await ctx.newPage();
const errors = [], reqs = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("request", (r) => reqs.push(new URL(r.url())));
await page.goto(URL_);
await page.waitForFunction(() => window.__officeReady);

// M1 — visitar cada sala y planta y volver
const rooms = await page.evaluate(() => window.__office.rooms()), floors = await page.evaluate(() => window.__office.floors());
let visited = 0, backOk = true;
for (const f of floors) {
  await page.evaluate((id) => window.__office.go({ type: "floor", id }), f);
  for (const r of await page.evaluate((id) => window.__office.building().floors.find((x) => x.id === id).rooms.map((x) => x.id), f)) {
    await page.evaluate((id) => window.__office.go({ type: "room", id }), r); visited++;
    const nav = await page.evaluate(() => window.__office.nav());
    await page.evaluate(() => window.__office.back());
    const after = await page.evaluate(() => window.__office.nav());
    if (after.length !== nav.length - 1 || after.at(-1).type !== "floor") backOk = false;
  }
  await page.evaluate(() => window.__office.back());
}
const top = await page.evaluate(() => window.__office.nav());
ok(visited === rooms.length, `M1 visita ${visited}/${rooms.length} salas en ${floors.length} plantas`);
ok(backOk && top.length === 1 && top[0].type === "building", "M1 cada sala vuelve a su planta y al final se regresa al edificio");
// Navegación por clic real: edificio → planta → sala → Esc, Esc
await page.goto(URL_); await page.waitForFunction(() => window.__officeReady); await page.waitForTimeout(1200);
const pos = await page.evaluate(() => { const o = window.__office, r = o.building().room("hep-prog"), c = o.renderer().cam, W = innerWidth, H = innerHeight; return { x: (r.x + 20 - c.x) * c.z + W / 2, y: (r.y + 40 - c.y) * c.z + H / 2 }; });
await page.mouse.click(pos.x, pos.y); await page.waitForTimeout(900);
ok((await page.evaluate(() => window.__office.nav())).at(-1).type === "floor", "M1 clic en una sala del edificio entra a la planta");
let esc = 0; while ((await page.evaluate(() => window.__office.nav())).length > 1 && esc < 3) { await page.keyboard.press("Escape"); esc++; await page.waitForTimeout(250); }
ok((await page.evaluate(() => window.__office.nav())).length === 1 && esc <= 2, `M1 Esc regresa al edificio (${esc} pulsaciones)`);

// M2 — un CLAWD por empleado del registro
const m2 = await page.evaluate(async () => { const o = window.__office, reg = await (await fetch("/api/registry")).json(), ids = reg.employees.map((e) => e.id), actors = [...o.renderer().actors.keys()];
  return { ids: ids.length, actors: actors.length, same: ids.every((i) => actors.includes(i)) && actors.every((i) => ids.includes(i)), seats: Object.keys(o.store.st.seats).length }; });
ok(m2.ids === 128 && m2.actors === 128 && m2.same, `M2 CLAWD=${m2.actors} coinciden con el registro (${m2.ids}) por id`);
// personalizar → recargar → persiste apariencia y asiento
const before = await page.evaluate(() => { const o = window.__office, a = o.looks()["HP-022"]; a.body = "#123456"; a.hat = "crown"; o.store.st.look = o.looks(); o.store.persist(); return { look: { ...a }, seat: o.store.st.seats["HP-022"] }; });
await page.reload(); await page.waitForFunction(() => window.__officeReady);
const after = await page.evaluate(() => ({ look: window.__office.looks()["HP-022"], seat: window.__office.store.st.seats["HP-022"] }));
ok(JSON.stringify(before.look) === JSON.stringify(after.look) && JSON.stringify(before.seat) === JSON.stringify(after.seat), "M2 recargar conserva apariencia y estación de trabajo");
await page.evaluate(() => { localStorage.clear(); });

// M3/M4 — sin datos todo es 'unknown'; un evento real cambia SOLO a su empleado; un desconectado no trabaja
await page.reload(); await page.waitForFunction(() => window.__officeReady); await page.waitForTimeout(600);
const all = () => page.evaluate(() => Object.fromEntries(Object.entries(window.__office.states()).map(([k, v]) => [k, v.state + "/" + v.provenance])));
const s0 = await all();
ok(Object.values(s0).every((v) => v === "unknown/unknown"), "M3 sin eventos los 128 son 'unknown' (sin procedencia): ausencia de datos ≠ inactivo");
emit({ t: Date.now() - 500, ev: "assign", id: "HP-022", task: "Probar login", session: "e2e" });
await page.waitForFunction(() => window.__office.states()["HP-022"].state === "working", null, { timeout: 6000 });
const s1 = await all(), changed = Object.keys(s1).filter((k) => s1[k] !== s0[k]);
ok(changed.length === 1 && changed[0] === "HP-022" && s1["HP-022"] === "working/verified", "M4 un evento real actualiza solo a HP-022 (working/verified)");
emit({ t: Date.now() - 100, ev: "status", id: "HP-022", state: "disconnected" });
await page.waitForFunction(() => window.__office.states()["HP-022"].state === "disconnected", null, { timeout: 6000 });
const anim = await page.evaluate(() => window.__office.renderer().actors.get("HP-022").st.state);
ok(anim === "disconnected", "M3 un empleado desconectado nunca figura como trabajando");
emit({ t: Date.now() - 50, ev: "meeting", ids: ["HP-001", "HP-014"], room: "hep-meet", title: "Revisión", until: Date.now() + 600000 });
await page.waitForFunction(() => window.__office.states()["HP-001"].state === "meeting", null, { timeout: 6000 });
const mp = await page.waitForFunction(() => { const a = window.__office.renderer().actors.get("HP-001"), r = window.__office.building().room("hep-meet"); return a.x >= r.x && a.x <= r.x + r.w && !a.walking; }, null, { timeout: 20000 }).then(() => true, () => false);
ok(mp, "M3 la reunión registrada lleva a sus asistentes a la sala de reuniones");

// M5 — buscar un empleado lleva a su escritorio y abre su ficha
await page.reload(); await page.waitForFunction(() => window.__officeReady); await page.waitForTimeout(800);
await page.keyboard.press("/"); await page.keyboard.type("larranaga"); await page.waitForTimeout(150);
await page.keyboard.press("Enter"); await page.waitForTimeout(1500);
const m5 = await page.evaluate(() => { const o = window.__office, n = o.nav().at(-1); return { nav: n, card: o.cardOpen(), text: document.getElementById("card").textContent }; });
ok(m5.nav.type === "desk" && m5.nav.emp === "HP-022" && m5.card === "HP-022", "M5 búsqueda → escritorio de HP-022 y ficha abierta");
ok(m5.text.includes("Sofía Larrañaga") && m5.text.includes("sin datos") && m5.text.includes("registrado"), "M5 ficha con procedencia y 'sin datos' donde falta información");
await page.keyboard.press("Escape");
await page.click("#ovbtn"); await page.waitForTimeout(200);
const ov = await page.evaluate(() => ({ t: document.getElementById("overview").textContent, n: window.__office.reg().employees.length }));
ok(ov.t.includes("128") && ov.n === 128 && ov.t.includes("Tareas pendientes"), "M5 resumen refleja el registro (128 empleados)");

// Galería de animaciones: todas dibujan algo
await page.keyboard.press("g"); await page.waitForTimeout(600);
const gal = await page.evaluate(() => [...document.querySelectorAll("#gallery canvas")].map((c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 120 && d[i] > d[i + 2]) n++; return n; }));
ok(gal.length >= 25 && gal.every((n) => n > 40), `Galería: ${gal.length} animaciones, todas dibujan al CLAWD`);
await page.keyboard.press("g");

// M4 — cero llamadas externas y solo sondeo local mientras se anima y navega
reqs.length = 0;
await page.evaluate(() => window.__office.toggleSim(true));
for (let i = 0; i < 6; i++) { await page.evaluate((i) => window.__office.go({ type: "room", id: window.__office.rooms()[i + 1] }), i); await page.waitForTimeout(400); }
const ext = reqs.filter((u) => u.hostname !== "127.0.0.1"), api = reqs.filter((u) => u.pathname.startsWith("/api/"));
ok(ext.length === 0 && reqs.every((u) => u.pathname.startsWith("/api/") || u.pathname.startsWith("/js/") || u.pathname.startsWith("/data/")), `M4 sin llamadas externas (${reqs.length} peticiones locales, ${api.length} de sondeo)`);
// M4 — con la fuente caída se conserva el último dato con su hora
await page.evaluate(() => window.__office.toggleSim(false));
await page.route("**/api/**", (r) => r.abort());
await page.waitForTimeout(4500);
const off = await page.evaluate(() => ({ s: document.getElementById("sync").textContent, n: window.__office.reg().employees.length }));
ok(/sin conexión/.test(off.s) && off.n === 128, `M4 fuente caída: "${off.s}" y 128 empleados conservados`);
await page.unroute("**/api/**");

// M6 — rendimiento con los 128 CLAWD (simulación, hora laboral, cámara en movimiento)
await page.evaluate(() => { const o = window.__office; o.toggleSim(true); o.clock.setHour(11); o.go({ type: "building" }); });
const perf = await page.evaluate(async () => { const o = window.__office, R = o.renderer(); let frames = 0, t0 = performance.now(), worst = 0, last = t0; const dt = [];
  await new Promise((res) => { function f(t) { frames++; dt.push(t - last); last = t; if (t - t0 < 4000) { R.zoomAt(700, 450, frames % 2 ? 1.04 : 1 / 1.04); requestAnimationFrame(f); } else res(); } requestAnimationFrame(f); });
  dt.sort((a, b) => a - b); return { fps: frames / 4, p95: dt[Math.floor(dt.length * 0.95)], ms: R.stats.ms }; });
console.log(`      rendimiento medido: ${perf.fps.toFixed(1)} fps con cámara en movimiento, p95 ${perf.p95.toFixed(1)} ms, coste de dibujo ${perf.ms.toFixed(2)} ms/frame`);
ok(perf.fps >= 30 && perf.ms < 12, "M6 fps estable ≥30 y dibujo <12 ms/frame con 128 CLAWD (umbral fijado tras medir)");
ok(errors.length === 0, `sin errores de página${errors.length ? ": " + errors[0] : ""}`);
await page.screenshot({ path: process.env.SHOT ?? "/tmp/office-final.png" });
await browser.close(); srv.kill();
console.log(fails ? `\n${fails} comprobaciones FALLARON` : "\nTodas las comprobaciones pasan");
process.exit(fails ? 1 : 0);
