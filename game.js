"use strict";
const SECONDS = 25, FLIGHT = 7;
const TIERS = {
  0:   { name: "Lost signal",  color: "#b9abde", icon: "⬛" },
  10:  { name: "Low orbit",    color: "#f6efff", icon: "⬜" },
  30:  { name: "Moonshot",     color: "#8fd0ff", icon: "🟦" },
  60:  { name: "Deep space",   color: "#8cf0b8", icon: "🟩" },
  85:  { name: "Interstellar", color: "#ff9d8a", icon: "🟧" },
  100: { name: "Farflung",     color: "#ffd166", icon: "🟨" },
};
// Approximate real distances from Earth, in light-years
const STARS = [[4, "Proxima Centauri"], [9, "Sirius"], [25, "Vega"], [37, "Arcturus"], [65, "Aldebaran"],
  [79, "Regulus"], [250, "Spica"], [310, "Canopus"], [430, "Polaris"], [550, "Antares"]];

/* ---------- Answer matching ---------- */
const clean = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/&/g, " and ").replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^(the|a) (?=.)/, "");

const known = new Set(); // every answer in the game, whichever prompt it belongs to
const GAME = QUESTIONS.map(q => {
  const index = new Map(), list = [];
  for (const [pts, text] of Object.entries(q.answers))
    for (const entry of Array.isArray(text) ? text : text.split(",")) {
      const names = entry.split("=").map(s => s.trim());
      const item = { name: names[0], points: +pts };
      list.push(item);
      for (const n of names) { index.set(clean(n), item); known.add(clean(n)); }
    }
  return { topic: q.topic, prompt: q.prompt, index, list };
});

for (const n of window.OTHER_NAMES || []) known.add(clean(n));

// Edit distance where swapping two neighbouring letters counts as one slip
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] !== b[j-1]));
      if (i > 1 && j > 1 && a[i-1] === b[j-2] && a[i-2] === b[j-1]) d[i][j] = Math.min(d[i][j], d[i-2][j-2] + 1);
    }
  return d[a.length][b.length];
}

const typosAllowed = n => n < 4 ? 0 : n < 6 ? 1 : n < 9 ? 2 : n < 14 ? 3 : 4;
const numbers = s => (s.match(/\d+|\b[ivx]+\b/g) || []).join(" ");
const singulars = s => [s.replace(/ies$/, "y"), s.replace(/ves$/, "f"), s.replace(/es$/, ""), s.replace(/s$/, "")];

function match(q, text) {
  const guess = clean(text);
  if (q.index.has(guess)) return q.index.get(guess);
  // A real answer to another prompt isn't a typo: "Australia" must not pass as "Austria"
  if (known.has(guess)) return null;
  if (guess.length > 3) for (const one of singulars(guess)) {
    if (q.index.has(one)) return q.index.get(one);
    if (one !== guess && known.has(one)) return null;
  }
  let best = typosAllowed(guess.length), found = null;
  for (const [key, item] of q.index) {
    const limit = Math.min(best, typosAllowed(key.length));
    if (!limit || Math.abs(key.length - guess.length) > limit) continue;
    if (numbers(key) !== numbers(guess)) continue; // "Toy Story 6" is not "Toy Story 5"
    const n = distance(guess, key);
    if (n > limit || (n > 1 && key[0] !== guess[0])) continue; // two or more slips need the right first letter
    if (n < best || !found) { best = n; found = item; }
    else if (found !== item) found = { tie: true };
  }
  return found && !found.tie ? found : null;
}

/* ---------- Choosing prompts ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem("farflung-" + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem("farflung-" + key, JSON.stringify(value)); } catch {} },
};
function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function seeded(seed) { // the same seed gives everyone the same order
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
// Deal prompts one topic at a time so a flight is never all films
function deal(prompts, random) {
  const topics = shuffle([...new Set(prompts.map(q => q.topic))], random)
    .map(t => shuffle(prompts.filter(q => q.topic === t), random));
  const out = [];
  while (topics.some(t => t.length)) for (const t of topics) if (t.length) out.push(t.pop());
  return out;
}
function dailyFlight(date = new Date()) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  const days = Math.floor(GAME.length / FLIGHT); // days before the prompts are reshuffled
  const at = day % days * FLIGHT;
  return deal(GAME, seeded(Math.floor(day / days))).slice(at, at + FLIGHT);
}
function randomFlight() { // prompts this player hasn't seen come first
  const seen = new Set(store.get("seen", []));
  const fresh = GAME.filter(q => !seen.has(q.prompt)), old = GAME.filter(q => seen.has(q.prompt));
  return [...deal(fresh, Math.random), ...shuffle(old, Math.random)].slice(0, FLIGHT);
}
function markSeen(q) { store.set("seen", [...new Set([...store.get("seen", []), q.prompt])]); }
const seenCount = () => { const s = new Set(store.get("seen", [])); return GAME.filter(q => s.has(q.prompt)).length; };

/* ---------- Sound ---------- */
let audio, muted = false;
muted = store.get("muted", 0) === 1;
function beep(...notes) {
  if (muted) return;
  try {
    audio ||= new AudioContext();
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.09;
      o.type = "square"; o.frequency.value = f;
      g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.17);
    });
  } catch {}
}

/* ---------- Game flow ---------- */
const $ = id => document.getElementById(id);
let round = 0, total = 0, log = [], misses = [], flight = [], daily = true, deadline = 0, live = false;

function show(id) { for (const s of ["home", "play", "end"]) $(s).hidden = s !== id; scrollTo(0, 0); }
const best = () => store.get("best", 0);
function start(isDaily) {
  daily = isDaily; flight = daily ? dailyFlight() : randomFlight();
  round = total = 0; log = []; show("play"); ask(); beep(220, 330, 440);
}
function ask() {
  $("count").textContent = `Prompt ${round + 1} of ${flight.length}`;
  $("dist").textContent = total;
  $("prompt").textContent = flight[round].prompt;
  misses = []; $("answer").value = ""; $("hint").textContent = "";
  $("form").hidden = $("hint").hidden = false; $("result").hidden = true;
  deadline = performance.now() + SECONDS * 1000; live = true;
  $("answer").focus();
}
function finish(item, typo = "") { // typo: what the player typed, if it was forgiven
  live = false;
  const points = item ? item.points : 0, tier = TIERS[points], q = flight[round];
  // Suggest an 85, never the 100: each prompt has only one, and naming it would spoil the prompt
  const top = q.list.filter(a => a.points === 85), rare = points < 85 ? top[Math.floor(Math.random() * top.length)].name : "";
  total += points;
  log.push({ prompt: q.prompt, name: item ? item.name : "No answer", points, rare, misses, typo });
  markSeen(q);
  $("dist").textContent = total;
  $("form").hidden = $("hint").hidden = true; $("result").hidden = false;
  $("tier").textContent = item ? `${tier.name}: +${points} light-years` : "Out of time";
  $("tier").style.color = tier.color;
  $("detail").textContent = points === 100 ? `${typo ? `We took "${typo}" as ${item.name}, which` : item.name} is as rare as it gets.`
    : item ? `${typo ? `We took "${typo}" as` : "You said"} ${item.name}. ${rare ? `${rare} would have gone 85.` : "Only one answer goes farther."}` : `${rare} would have gone 85.`;
  $("next").textContent = round + 1 < flight.length ? "Next prompt" : "See your flight";
  setTimeout(() => $("next").focus(), 350); // so the Enter that submitted doesn't also skip ahead
  points ? beep(330, 440, 440 + points * 5) : beep(200, 140);
}
function end() {
  show("end");
  const old = best();
  if (total > old) store.set("best", total);
  $("seen").textContent = `You've tried ${seenCount()} of ${GAME.length} prompts.`;
  $("total").textContent = total;
  const star = STARS.filter(s => s[0] <= total).pop();
  $("landmark").textContent = (star ? `Far enough to pass ${star[1]}.` : "Still on the launch pad.")
    + (total > old ? " That's your new best." : ` Your best is ${old}.`);
  $("log").replaceChildren(...log.map(r => {
    const li = document.createElement("li");
    const add = (tag, text) => { const e = document.createElement(tag); e.textContent = text; li.append(e); return e; };
    add("span", r.name); add("b", `+${r.points}`).style.color = TIERS[r.points].color;
    add("small", r.rare ? `${r.prompt}. Rarer: ${r.rare}` : r.prompt);
    if (r.typo) add("small", `Typo accepted: you typed "${r.typo}"`).className = "typo";
    if (r.misses.length) add("small", `Not accepted: ${r.misses.join(", ")}`);
    return li;
  }));
  $("share").textContent = "Copy result"; $("feedback").textContent = "Copy feedback";
}
async function copy(button, text) {
  try { await navigator.clipboard.writeText(text); $(button).textContent = "Copied"; }
  catch { prompt("Copy this:", text); }
}
function share() {
  const name = daily ? `Farflung, ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "Farflung, random flight";
  const link = location.protocol.startsWith("http") ? "\n" + location.origin + location.pathname : "";
  copy("share", `${name}: ${total} light-years\n${log.map(r => TIERS[r.points].icon).join("")}${link}`);
}
function feedback() {
  copy("feedback", "Farflung feedback\n" + log.map(r =>
    `\n${r.prompt}\n  Scored: ${r.name} (${r.points})${r.typo ? `, typed as "${r.typo}"` : ""}` + (r.misses.length ? `\n  Not accepted: ${r.misses.join(", ")}` : "")).join("\n")
    + "\n\nWhich of these should have counted, or scored differently?\n");
}

$("form").addEventListener("submit", e => {
  e.preventDefault();
  const text = $("answer").value.trim();
  if (!live || !text) return;
  if (performance.now() >= deadline) return finish(null);
  const item = match(flight[round], text);
  if (item) return finish(item, flight[round].index.has(clean(text)) ? "" : text);
  if (!misses.includes(text)) misses.push(text);
  $("hint").textContent = `"${text}" isn't on the list. Try another.`;
  $("answer").select(); beep(160);
});
$("start").onclick = () => start(true);
$("random").onclick = $("again").onclick = () => start(false);
$("next").onclick = () => ++round < flight.length ? ask() : end();
$("share").onclick = share;
$("feedback").onclick = feedback;
const label = () => $("mute").textContent = `Sound: ${muted ? "off" : "on"}`;
$("mute").onclick = () => { muted = !muted; store.set("muted", muted ? 1 : 0); label(); };
label();
if (best()) $("best").textContent = `Your best: ${best()} light-years`;

setInterval(() => {
  if (!live) return;
  const left = Math.max(0, deadline - performance.now());
  $("bar").style.transform = `scaleX(${left / (SECONDS * 1000)})`;
  $("bar").parentNode.classList.toggle("low", left < 7000);
  if (!left) finish(null);
}, 100);

/* ---------- Pixel scene ---------- */
const canvas = $("scene"), c = canvas.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const PX = 4, RISE = 3; // screen pixels per art pixel; art pixels climbed per light-year
let W, H, height = 0;
function resize() { W = canvas.width = Math.ceil(innerWidth / PX); H = canvas.height = Math.ceil(innerHeight / PX); }
addEventListener("resize", resize); resize();

const rand = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const box = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`;
function disc(x, y, r, lit, shade, bands) {
  for (let i = -r; i <= r; i++) {
    const w = Math.round(Math.sqrt(r * r - i * i)), cut = Math.round(w * 0.5);
    box(x - w, y + i, w * 2, 1, bands && Math.floor((i + r) / 4) % 2 ? bands : lit);
    box(x + cut, y + i, w - cut, 1, shade);
  }
}
function cloud(x, y) { box(x, y, 34, 5, "#ffd9c2"); box(x + 6, y - 4, 20, 4, "#ffe9da"); box(x + 12, y - 7, 9, 3, "#fff4ea"); }
const PLANETS = [
  [70, .8, (x, y) => { disc(x, y, 13, "#e9e4f5", "#a79fc4"); box(x - 7, y - 4, 4, 3, "#bfb7d8"); box(x - 2, y + 4, 3, 2, "#bfb7d8"); }],
  [170, .2, (x, y) => { disc(x, y, 11, "#f0774f", "#a83f3a"); box(x - 6, y - 2, 6, 2, "#c9553f"); }],
  [285, .82, (x, y) => disc(x, y, 24, "#f2c594", "#a86f5e", "#d99a6c")],
  [410, .2, (x, y) => { disc(x, y, 15, "#f5dd9a", "#b58a58", "#e6c57e"); box(x - 27, y, 54, 2, "#cdb7f0"); box(x - 23, y + 3, 46, 1, "#8d78c4"); }],
  [540, .8, (x, y) => disc(x, y, 14, "#7fd6e8", "#3d7fa8")],
  [670, .22, (x, y) => { for (let i = 0; i < 130; i++) { const a = i * .23, r = i * .2; box(x + Math.cos(a) * r, y + Math.sin(a) * r * .5, 2, 1, i < 40 ? "#ffe6b0" : i % 2 ? "#ff9ec4" : "#a893ff"); } }],
];
function rocket(x, y, flame) {
  if (flame) { const f = 6 + Math.floor(rand(flame) * 6); box(x - 3, y, 6, f, "#ff7059"); box(x - 2, y, 4, f - 3, "#ffd166"); }
  box(x - 1, y - 30, 2, 2, "#ff7059"); box(x - 3, y - 28, 6, 3, "#ff7059"); box(x - 5, y - 25, 10, 22, "#f6efff");
  box(x + 2, y - 25, 3, 22, "#c3b5e6"); box(x - 2, y - 20, 4, 4, "#3a2c74"); box(x - 1, y - 19, 2, 2, "#8fd0ff");
  box(x - 9, y - 9, 4, 9, "#ff7059"); box(x + 5, y - 9, 4, 9, "#c94b45"); box(x - 3, y - 3, 6, 3, "#5a48a0");
}
function draw(time) {
  const target = $("home").hidden ? total : 0, gap = target - height;
  height = still.matches || Math.abs(gap) < .1 ? target : height + gap * .035;
  const horizon = Math.round(H * .62), climb = height * RISE, night = Math.min(1, height / 90);
  const step = Math.ceil(H / 16);
  for (let i = 0; i < 16; i++) {
    const t = Math.min(1, i / 10);
    const dusk = [[44, 27, 100], [240, 122, 98]].reduce((a, b) => a.map((v, k) => v + (b[k] - v) * t));
    box(0, i * step, W, step, mix(dusk, [18, 12, 43], night));
  }
  for (let i = 0; i < 130; i++) {
    const depth = .15 + rand(i + 900) * .35, y = (rand(i + 300) * H + climb * depth) % H;
    if (night < .5 && y > H * .3) continue;
    c.globalAlpha = still.matches || Math.sin(time / 700 + i) > -.7 ? 1 : .3;
    box(rand(i) * W, y, i % 9 ? 1 : 2, i % 9 ? 1 : 2, i % 5 ? "#f6efff" : "#ffd9a0");
  }
  c.globalAlpha = 1;
  const drift = still.matches ? 0 : time / 900;
  for (let i = 0; i < 5; i++) {
    const y = H * (.36 + .045 * i) + climb * 1.2;
    if (y < H + 10) cloud((rand(i + 50) * W + drift * (1 + i % 3)) % (W + 40) - 38, y);
  }
  for (const [at, side, paint] of PLANETS) {
    const y = horizon - 20 - (at - height) * 1.6 * (H / 220);
    if (height > 5 && y > -40 && y < H + 40) paint(Math.round(W * side), Math.round(y));
  }
  const ground = horizon + Math.round(climb);
  if (ground < H + 40) {
    for (let x = 0; x < W; x += 2) { const h = Math.round(8 + 6 * Math.sin(x / 23) + 4 * Math.sin(x / 9)); box(x, ground - h, 2, h, "#6b3a7c"); }
    box(0, ground, W, H, "#1c1440"); box(0, ground, W, 2, "#5a48a0");
    const mid = Math.round(W / 2);
    box(mid - 16, ground - 2, 32, 2, "#b9abde");
    box(mid + 13, ground - 32, 2, 30, "#3a2c74"); box(mid + 19, ground - 32, 2, 30, "#3a2c74");
    for (let y = 0; y < 30; y += 6) box(mid + 13, ground - 32 + y, 8, 1, "#3a2c74");
  }
  const flying = height > 0 || gap > 0, bob = flying && !still.matches ? Math.sin(time / 400) * 2 : 0;
  rocket(Math.round(W / 2), horizon - 2 - Math.round(Math.min(1, height / 20) * H * .12) + Math.round(bob), flying ? 1 + Math.floor(time / 70) : 0);
}
let last = 0;
(function loop(time) { if (time - last > 32) { last = time; draw(time); } requestAnimationFrame(loop); })(33);
