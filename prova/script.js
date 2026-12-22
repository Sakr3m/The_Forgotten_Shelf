// La pagina di prova: tre vignette, scelta con un clic, opzioni ai lati, trascinamento ed esportazione.
import { createActor } from "./scene.js";
import { stylize, balloon } from "./effects.js";

const canvas = document.getElementById("pv-canvas");
const ctx = canvas.getContext("2d");
const status = document.getElementById("pv-status");
const textBox = document.getElementById("pv-text");

const panels = [
  { pose: "wave", mood: "happy", shot: "half", balloon: "say", text: "Ehi! Ci sei anche tu?", turn: 0, bx: 0.78, by: 0.25 },
  { pose: "point", mood: "surprised", shot: "full", balloon: "shout", text: "Guarda là!", turn: -0.35, bx: 0.73, by: 0.2 },
  { pose: "hips", mood: "angry", shot: "face", balloon: "think", text: "Non mi ascolta mai...", turn: 0.25, bx: 0.7, by: 0.2 }
];
const page = { style: "manga", read: "rtl" };
let selected = 0;
let draw = null;

// in lettura manga la prima delle due vignette in basso sta a destra
function rects() {
  const low = [{ x: 20, y: 395, w: 482, h: 355 }, { x: 518, y: 395, w: 482, h: 355 }];
  if (page.read === "rtl") low.reverse();
  return [{ x: 20, y: 20, w: 980, h: 359 }, ...low];
}

function renderPanel(i) {
  const p = panels[i], r = rects()[i];
  const c = p.cache || (p.cache = document.createElement("canvas"));
  c.width = r.w; c.height = r.h;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#fff";
  g.fillRect(0, 0, r.w, r.h);
  g.imageSmoothingQuality = "high";
  g.drawImage(draw(p, r.w * 2, r.h * 2), 0, 0, r.w, r.h); // disegnato al doppio e ridotto: linee più pulite
  stylize(g, r.w, r.h, page.style);
}

function paint(withSelection = true) {
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  rects().forEach((r, i) => {
    const p = panels[i];
    ctx.save();
    ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    if (p.cache) ctx.drawImage(p.cache, r.x, r.y);
    p.box = balloon(ctx, p.balloon, p.text, r.x + p.bx * r.w, r.y + p.by * r.h);
    ctx.restore();
    ctx.strokeStyle = "#000"; ctx.lineWidth = 4; ctx.strokeRect(r.x, r.y, r.w, r.h);
    if (withSelection && i === selected) {
      ctx.strokeStyle = "#e0a100"; ctx.lineWidth = 4; ctx.strokeRect(r.x + 5, r.y + 5, r.w - 10, r.h - 10);
    }
  });
}

function sync() {
  const p = panels[selected];
  document.querySelectorAll("[data-opt]").forEach((group) => {
    const key = group.dataset.opt;
    const value = key in page ? page[key] : p[key];
    group.querySelectorAll("button").forEach((b) => {
      const on = b.dataset.value === value;
      b.setAttribute("aria-checked", on);
      if (on) group.nextElementSibling.textContent = b.dataset.name;
    });
  });
  textBox.value = p.text;
}

document.querySelectorAll("[data-opt] button").forEach((button) => {
  button.addEventListener("click", () => {
    const key = button.parentNode.dataset.opt;
    if (key in page) page[key] = button.dataset.value;
    else panels[selected][key] = button.dataset.value;
    sync();
    if (!draw) return;
    if (key in page) panels.forEach((_, i) => renderPanel(i));
    else if (key !== "balloon") renderPanel(selected);
    paint();
  });
});

textBox.addEventListener("input", () => { panels[selected].text = textBox.value; if (draw) paint(); });

// Trascinare un balloon lo sposta; trascinare il resto della vignetta fa girare il personaggio
let drag = null;
const point = (e) => {
  const b = canvas.getBoundingClientRect();
  return { x: (e.clientX - b.left) * canvas.width / b.width, y: (e.clientY - b.top) * canvas.height / b.height };
};
canvas.addEventListener("pointerdown", (e) => {
  const m = point(e);
  const i = rects().findIndex((r) => m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h);
  if (i < 0) return;
  selected = i;
  const box = panels[i].box;
  const onBalloon = box && ((m.x - box.x) / box.rx) ** 2 + ((m.y - box.y) / box.ry) ** 2 <= 1;
  drag = { i, onBalloon, last: m };
  canvas.setPointerCapture(e.pointerId);
  sync();
  paint();
});
let waiting = false;
canvas.addEventListener("pointermove", (e) => {
  if (!drag || !draw) return;
  const m = point(e), p = panels[drag.i], r = rects()[drag.i];
  if (drag.onBalloon) {
    p.bx = Math.min(1, Math.max(0, p.bx + (m.x - drag.last.x) / r.w));
    p.by = Math.min(1, Math.max(0, p.by + (m.y - drag.last.y) / r.h));
  } else {
    p.turn += (m.x - drag.last.x) / 150;
  }
  drag.last = m;
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(() => {
    waiting = false;
    if (!drag || !drag.onBalloon) renderPanel(selected);
    paint();
  });
});
["pointerup", "pointercancel"].forEach((n) => canvas.addEventListener(n, () => { drag = null; }));

document.getElementById("pv-png").addEventListener("click", () => {
  if (!draw) return;
  paint(false);
  const a = document.createElement("a");
  a.download = "fumetto-prova.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
  paint();
});

sync();
if (!window.TFS_DEVICE.isMobile) {
  paint();
  createActor((e) => {
    if (e.total) status.textContent = "Carico il personaggio… " + Math.round(e.loaded / e.total * 100) + "%";
  }).then(async (actor) => {
    draw = actor;
    await document.fonts.load('700 22px "Cormorant Garamond"');
    panels.forEach((_, i) => renderPanel(i));
    paint();
    status.textContent = "";
  }).catch((err) => {
    console.error(err);
    status.textContent = "Non riesco a caricare il personaggio. Riprova tra poco.";
  });
}
