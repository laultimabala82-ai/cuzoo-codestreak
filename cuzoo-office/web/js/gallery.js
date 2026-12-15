// Galería de animaciones del CLAWD: vista previa viva de todo el catálogo (tecla G). Solo visual.
import { ANIM_NAMES, poseOf } from "./anims.js";
import { clawd, CW, CH } from "./sprites.js";

export function openGallery(box, look) {
  box.textContent = "";
  const x = document.createElement("button"); x.className = "x"; x.textContent = "✕"; x.onclick = () => closeGallery(box);
  const h = document.createElement("h3"); h.textContent = `Galería de animaciones (${ANIM_NAMES.length})`;
  const grid = document.createElement("div"); grid.className = "gal"; box.append(x, h, grid);
  const cells = ANIM_NAMES.map((n, i) => { const d = document.createElement("div"), c = document.createElement("canvas"), l = document.createElement("span"); c.width = CW; c.height = CH; l.textContent = n; d.append(c, l); grid.append(d); return { n, ctx: c.getContext("2d"), seed: i / ANIM_NAMES.length }; });
  box.hidden = false;
  const tick = (ts) => { if (box.hidden) return; for (const c of cells) { c.ctx.clearRect(0, 0, CW, CH); c.ctx.fillStyle = "#0e1220"; c.ctx.fillRect(0, 0, CW, CH); c.ctx.drawImage(clawd(look, poseOf(c.n, ts, c.seed), true), 0, 0); } box._t = setTimeout(() => requestAnimationFrame(tick), 100); };
  requestAnimationFrame(tick);
}
export function closeGallery(box) { box.hidden = true; clearTimeout(box._t); }
