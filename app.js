"use strict";
const $ = (id) => document.getElementById(id);
const { analyse, parse, csv, frameClass } = FrameSift;
let current,
  reference,
  mode,
  region,
  hover,
  drag,
  toastTimer,
  loadId = 0;
const fixed = (n, d = 1) => n.toFixed(d);
function sample() {
  let seed = 814;
  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const frames = Array.from({ length: 600 }, (_, i) => {
    const wave = 3 * Math.sin(i / 15) + 2 * Math.cos(i / 27);
    const spike = {
      80: 47,
      145: 54,
      251: 42,
      268: 36,
      323: 65,
      327: 39,
      461: 51,
      530: 38,
    }[i];
    return (
      spike ||
      +(12 + wave + rand() * 5 + (i > 220 && i < 286 ? 8 : 0)).toFixed(2)
    );
  });
  return { name: "Courtyard playtest", frames, demo: true };
}
function loadDemo() {
  current = sample();
  reference = null;
  refresh();
}
function metric(label, key, unit, detail, precision = 1) {
  const el = document.createElement("div");
  el.className = "metric";
  const n = current.stats[key];
  const title = document.createElement("span");
  title.textContent = label;
  const number = document.createElement("div");
  number.textContent = fixed(n, precision) + " ";
  const suffix = document.createElement("b");
  suffix.textContent = unit;
  number.append(suffix);
  const note = document.createElement("em");
  note.textContent = detail;
  if (reference) {
    const delta = n - reference.stats[key],
      rounded = Number(delta.toFixed(precision));
    note.textContent =
      (rounded > 0 ? "+" : "") +
      fixed(rounded, precision) +
      " " +
      (unit === "%" ? "pp" : unit) +
      " vs comparison";
    note.className =
      rounded === 0
        ? ""
        : (key === "fps" ? rounded > 0 : rounded < 0)
          ? "good"
          : "bad";
  }
  el.append(title, number, note);
  $("stats").append(el);
}
function refresh() {
  const target = Number($("target").value);
  for (const run of [current, reference])
    if (run) run.stats = analyse(run.frames, target);
  const s = current.stats;
  $("name").textContent = current.name;
  $("demoFlag").hidden = !current.demo;
  $("reference").hidden = $("swap").hidden = $("clear").hidden = !reference;
  $("reference").textContent = reference
    ? reference.name + (reference.demo ? " (demo)" : "")
    : "";
  $("compare").textContent = reference ? "Replace comparison" : "＋ Compare";
  $("stats").replaceChildren();
  metric(
    "Average FPS",
    "fps",
    "fps",
    s.count.toLocaleString("en-GB") + " frames",
  );
  metric("95th percentile", "p95", "ms", "95% at or below this time", 2);
  metric("Over budget", "overPct", "%", s.over + " of " + s.count + " frames");
  metric(
    "Longest frame",
    "peak",
    "ms",
    fixed(s.peak / s.budget) + "× budget",
    2,
  );
  $("budget").textContent = fixed(s.budget, 3) + " ms budget";
  $("spikes").textContent =
    s.spikes.length + (s.spikes.length === 1 ? " spike" : " spikes");
  $("rows").replaceChildren();
  $("empty").hidden = s.spikes.length !== 0;
  for (const spike of s.spikes.slice(0, 5)) {
    const row = $("rows").insertRow(),
      b = document.createElement("button");
    b.textContent = "#" + spike.frame;
    b.ariaLabel = "Inspect frame " + spike.frame;
    b.onclick = () => {
      zoom(spike.start);
      hover = spike.frame - 1;
      draw();
      $("canvas").focus({ preventScroll: true });
      $("chart").scrollIntoView({ block: "center" });
    };
    row.insertCell().append(b);
    for (const val of [
      fixed(spike.start / 1000, 3) + " s",
      fixed(spike.ms, 2) + " ms",
      fixed(spike.ms / s.budget, 2) + "×",
    ])
      row.insertCell().textContent = val;
  }
  $("bars").replaceChildren();
  for (const [label, value] of [
    ["Median", s.p50],
    ["P95", s.p95],
    ["P99", s.p99],
    ["Peak", s.peak],
  ]) {
    const bar = document.createElement("div");
    bar.className = "bar";
    const line = document.createElement("div"),
      fill = document.createElement("i");
    fill.style.width = (value / s.peak) * 100 + "%";
    const status = frameClass(value, s.budget);
    fill.style.background =
      status === "spike"
        ? "var(--red)"
        : status === "late"
          ? "#e0c393"
          : "var(--green)";
    line.append(fill);
    const num = document.createElement("span");
    num.textContent = fixed(value, 2) + " ms";
    bar.append(label, line, num);
    $("bars").append(bar);
  }
  $("notes").textContent =
    "A spike takes at least twice the target budget (" +
    fixed(s.budget * 2, 3) +
    " ms). Frames over budget totalled " +
    fixed(s.excess, 1) +
    " ms of excess time. " +
    (reference
      ? "Deltas compare full runs, with percentage points shown as pp."
      : "Select a frame number to inspect it.");
  reset();
}
const canvas = $("canvas"),
  ctx = canvas.getContext("2d");
const left = 37,
  right = 15;
function reset() {
  region = [0, Math.max(current.stats.elapsed, reference?.stats.elapsed || 0)];
  hover = null;
  drag = null;
  $("reset").hidden = true;
  draw();
}
function zoom(at) {
  const end = Math.max(current.stats.elapsed, reference?.stats.elapsed || 0),
    size = Math.min(end, Math.max((region[1] - region[0]) / 5, 100));
  const start = Math.max(0, Math.min(end - size, at - size / 2));
  region = [start, start + size];
  $("reset").hidden = size >= end;
  draw();
}
function draw() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    ratio = window.devicePixelRatio || 1;
  if (!w) return;
  if (
    canvas.width !== Math.round(w * ratio) ||
    canvas.height !== Math.round(h * ratio)
  ) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const [lo, hi] = region,
    s = current.stats;
  const x = (t) => left + ((w - left - right) * (t - lo)) / (hi - lo);
  const max = Math.max(s.peak, reference?.stats.peak || 0, s.budget * 1.25);
  const step = Math.max(1, Math.ceil(max / 20) * 5),
    ceiling = step * 4;
  const bottom = h - 29,
    y = (ms) => bottom - ((bottom - 12) * ms) / ceiling;
  $("subtitle").textContent =
    fixed(s.elapsed / 1000, 2) +
    " s capture · " +
    (reference ? "Aligned by elapsed time" : s.count + " frames") +
    ($("reset").hidden ? "" : " · Zoomed");
  ctx.font = "11px monospace";
  ctx.fillStyle = "#a1aab8";
  ctx.textAlign = "right";
  for (let n = 0; n <= 4; n++) {
    ctx.fillText(n * step, left - 9, y(n * step) + 4);
    ctx.strokeStyle = "#30353c";
    ctx.beginPath();
    ctx.moveTo(left, y(n * step));
    ctx.lineTo(w - right, y(n * step));
    ctx.stroke();
  }
  const ticks = w > 750 ? 8 : 4;
  for (let i = 0; i <= ticks; i++) {
    const t = lo + ((hi - lo) * i) / ticks;
    ctx.textAlign = i === ticks ? "right" : i === 0 ? "left" : "center";
    ctx.fillText(fixed(t / 1000, hi - lo < 1000 ? 3 : 2) + "s", x(t), h - 7);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(left - 2, 0, w - left - right + 4, bottom + 1);
  ctx.clip();
  // Draw the range in each pixel column so short stalls survive downsampling.
  function trace(run, color, primary) {
    const columns = new Map();
    const st = run.stats;
    for (let i = 0; i < run.frames.length; i++) {
      const time = st.starts[i];
      if (time > hi) break;
      const duration = run.frames[i];
      if (time + duration < lo) continue;
      const px = Math.max(left, Math.floor(x(time))),
        bucket = columns.get(px);
      if (!bucket) columns.set(px, { min: duration, max: duration });
      else {
        bucket.min = Math.min(bucket.min, duration);
        bucket.max = Math.max(bucket.max, duration);
      }
    }
    if (!columns.size) return;
    const points = Array.from(columns);
    const path = new Path2D();
    for (const [px, v] of points) {
      path.lineTo(px, y(v.min));
      path.lineTo(px, y(v.max));
    }
    const last = points.at(-1),
      end = Math.min(w - right, x(st.elapsed));
    path.lineTo(end, y(last[1].max));
    ctx.lineWidth = primary ? 1.55 : 1.35;
    ctx.strokeStyle = color;
    ctx.stroke(path);
    if (primary) {
      path.lineTo(end, bottom);
      path.lineTo(points[0][0], bottom);
      path.closePath();
      const grad = ctx.createLinearGradient(0, 0, 0, bottom);
      grad.addColorStop(0, "#a3ff7260");
      grad.addColorStop(1, "#a3ff7205");
      ctx.fillStyle = grad;
      ctx.fill(path);
      for (const [px, v] of points)
        if (frameClass(v.max, s.budget) === "spike") {
          ctx.fillStyle = "#ff936e";
          ctx.beginPath();
          ctx.arc(px, y(v.max), 3.7, 0, Math.PI * 2);
          ctx.fill();
        }
    }
  }
  if (reference) trace(reference, "#a4aaff", false);
  trace(current, "#b1fa83", true);
  ctx.strokeStyle = "#e0c393";
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(left, y(s.budget));
  ctx.lineTo(w - right, y(s.budget));
  ctx.stroke();
  ctx.setLineDash([]);
  const tip = $("tooltip");
  tip.hidden = true;
  if (hover != null && hover >= 0 && hover < s.count) {
    const px = Math.max(left, x(s.starts[hover]));
    ctx.strokeStyle = "#ddd";
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, bottom);
    ctx.stroke();
    tip.textContent =
      "#" +
      (hover + 1) +
      "  •  " +
      fixed(s.starts[hover] / 1000, 3) +
      " s\n" +
      fixed(current.frames[hover], 3) +
      " ms";
    tip.hidden = false;
    tip.style.top = "8px";
    tip.style.left =
      Math.max(
        0,
        px + tip.offsetWidth + 15 > w ? px - tip.offsetWidth - 8 : px + 8,
      ) + "px";
  }
  ctx.restore();
}
function timeAt(e) {
  const t =
    (e.clientX - canvas.getBoundingClientRect().left - left) /
    (canvas.clientWidth - left - right);
  return region[0] + Math.min(1, Math.max(0, t)) * (region[1] - region[0]);
}
canvas.onpointermove = (e) => {
  const t = timeAt(e);
  hover =
    t >= current.stats.elapsed
      ? null
      : current.stats.starts.findLastIndex((time) => time <= t);
  draw();
};
canvas.onpointerleave = () => {
  hover = null;
  draw();
};
canvas.onpointerdown = (e) => {
  drag = timeAt(e);
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointercancel = () => (drag = null);
canvas.onpointerup = (e) => {
  if (drag == null) return;
  const t = timeAt(e),
    a = drag;
  drag = null;
  hover = null;
  if (Math.abs(t - a) < (region[1] - region[0]) * 0.02) zoom(t);
  else {
    region = [Math.min(a, t), Math.max(a, t)];
    $("reset").hidden = false;
    draw();
  }
};
canvas.onkeydown = (e) => {
  if (e.key === "Escape") reset();
  if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
  e.preventDefault();
  hover = Math.min(
    current.frames.length - 1,
    Math.max(0, (hover ?? -1) + (e.key === "ArrowLeft" ? -1 : 1)),
  );
  const at = current.stats.starts[hover];
  if (at < region[0] || at >= region[1]) zoom(at);
  draw();
};
function openPanel(kind, title) {
  for (const id of ["help", "importer", "manual"]) $(id).hidden = kind !== id;
  $("modalTitle").textContent = title;
  if (!$("modal").open) $("modal").showModal();
}
function startImport(which) {
  mode = which;
  loadId++;
  $("submit").disabled = false;
  for (const field of ["label", "input", "file"]) $(field).value = "";
  $("error").textContent = "";
  openPanel(
    "importer",
    mode === "current" ? "Import capture" : "Add comparison",
  );
  $("input").focus();
}
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const id = ++loadId;
  $("submit").disabled = true;
  $("input").value = "";
  $("error").textContent = "";
  try {
    if (file.size > 2000000) throw Error("Choose a file under 2 MB.");
    const data = await file.text();
    if (id !== loadId) return;
    $("input").value = data;
    $("label").value = file.name.slice(0, 60);
  } catch (err) {
    if (id === loadId) $("error").textContent = err.message;
  } finally {
    if (id === loadId) $("submit").disabled = false;
  }
};
$("submit").onclick = () => {
  try {
    const run = {
      name:
        $("label").value.trim() ||
        (mode === "current" ? "Current run" : "Comparison"),
      frames: parse($("input").value),
    };
    if (mode === "current") {
      current = run;
      reference = null;
    } else reference = run;
    refresh();
    $("modal").close();
  } catch (err) {
    $("error").textContent = err.message;
  }
};
$("guide").onclick = () => openPanel("help", "Capture in Studio");
$("load").onclick = () => startImport("current");
$("compare").onclick = () => startImport("reference");
$("clear").onclick = () => {
  reference = null;
  refresh();
};
$("swap").onclick = () => {
  [current, reference] = [reference, current];
  refresh();
};
$("demo").onclick = loadDemo;
$("target").onchange = refresh;
$("reset").onclick = reset;
$("csv").onclick = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([csv(current.frames)], { type: "text/csv" }),
  );
  link.download = current.demo ? "framesift-demo.csv" : "framesift.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
function report(run) {
  const s = run.stats;
  return [
    run.name + (run.demo ? " (synthetic demo)" : ""),
    s.count +
      " frames at " +
      s.target +
      " FPS target over " +
      fixed(s.elapsed / 1000, 3) +
      " s",
    "Mean " +
      fixed(s.fps) +
      " FPS | p95 " +
      fixed(s.p95, 2) +
      " ms | p99 " +
      fixed(s.p99, 2) +
      " ms | peak " +
      fixed(s.peak, 2) +
      " ms",
    fixed(s.overPct) +
      "% over budget | " +
      s.spikes.length +
      (s.spikes.length === 1 ? " spike" : " spikes") +
      " (at least twice the budget)",
  ].join("\n");
}
async function copyText(source, element) {
  try {
    await navigator.clipboard.writeText(source);
    if (element) $("modal").close();
    clearTimeout(toastTimer);
    $("notice").textContent = "Copied to clipboard";
    $("notice").hidden = false;
    toastTimer = setTimeout(() => ($("notice").hidden = true), 2100);
  } catch {
    if (!element) {
      openPanel("manual", "Capture report");
      element = $("report");
      element.value = source;
    }
    element.focus();
    element.select();
  }
}
$("copy").onclick = () =>
  copyText(
    "FrameSift 0.1.1\n" +
      report(current) +
      (reference ? "\n\nCompared with\n" + report(reference) : ""),
  );
$("getScript").onclick = () => copyText($("source").value, $("source"));
loadDemo();
new ResizeObserver(draw).observe(canvas);
