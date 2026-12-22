/* FrameSift • the same analysis runs in the browser and in Node. */
(function (root) {
  "use strict";
  const limit = 100000;
  function validate(frames) {
    if (!Array.isArray(frames) || !frames.length)
      throw Error("No frames found. Paste a capture or select a CSV file.");
    if (frames.length > limit)
      throw Error("Choose a shorter capture (100,000 frames maximum).");
    const bad = frames.findIndex(
      (x) => !Number.isFinite(x) || x < 0.001 || x > 60000,
    );
    if (bad !== -1)
      throw Error(
        "Frame " +
          (bad + 1) +
          " needs a duration of at least 0.001 and at most 60,000 ms.",
      );
  }
  function parse(input) {
    const s = input.trim();
    if (s.length > 2000000) throw Error("Choose a file under 2 MB.");
    let frames;
    if (s.startsWith("[")) {
      try {
        frames = JSON.parse(s);
      } catch {
        throw Error(
          "Invalid JSON. Use an array of frame times in milliseconds.",
        );
      }
    } else {
      const rows = s
        ? s
            .split(/\r?\n/)
            .map((x) => x.trim())
            .filter(Boolean)
        : [];
      const indexed = /^frame\s*,\s*ms$/i.test(rows[0]);
      if (indexed || /^(ms|frame_ms)$/i.test(rows[0])) rows.shift();
      frames = rows.map((row, i) => {
        const fields = row.split(",").map((x) => x.trim());
        if (
          fields.length !== (indexed ? 2 : 1) ||
          (indexed && Number(fields[0]) !== i + 1)
        )
          throw Error(
            "Check row " +
              (i + 1) +
              ". Use one duration per line or sequential frame,ms rows starting at 1.",
          );
        const value = fields.at(-1);
        return /^(\d+\.?\d*|\.\d+)$/.test(value) ? Number(value) : NaN;
      });
    }
    validate(frames);
    return frames;
  }
  // Studio exports milliseconds to three decimals. Compare integer microseconds
  // at this precision but keep raw samples for elapsed time and percentiles.
  function frameClass(ms, budget) {
    const us = Math.round(ms * 1000);
    // Round the double budget independently. At 60 FPS it is 33333, not 33334.
    if (us >= Math.round(budget * 2000)) return "spike";
    return us > Math.round(budget * 1000) ? "late" : "on-time";
  }
  function analyse(frames, target = 60) {
    validate(frames);
    if (!Number.isFinite(target) || target < 1 || target > 1000)
      throw Error("Choose a target between 1 and 1,000 FPS.");
    const budget = 1000 / target,
      count = frames.length;
    const sorted = frames.slice().sort((a, b) => a - b);
    const q = (p) => sorted[Math.ceil(p * count) - 1];
    let elapsed = 0,
      over = 0,
      excess = 0;
    const spikes = [],
      starts = [];
    frames.forEach((ms, i) => {
      starts.push(elapsed);
      const status = frameClass(ms, budget);
      if (status !== "on-time") {
        over++;
        excess += ms - budget;
        if (status === "spike")
          spikes.push({ frame: i + 1, start: elapsed, ms });
      }
      elapsed += ms;
    });
    spikes.sort((a, b) => b.ms - a.ms || a.frame - b.frame);
    return {
      count,
      target,
      budget,
      elapsed,
      fps: (count * 1000) / elapsed,
      p50: q(0.5),
      p95: q(0.95),
      p99: q(0.99),
      peak: q(1),
      over,
      overPct: (over * 100) / count,
      excess,
      starts,
      spikes,
    };
  }
  function csv(frames) {
    validate(frames);
    return (
      "frame,ms\n" + frames.map((ms, i) => i + 1 + "," + ms).join("\n") + "\n"
    );
  }
  const api = { parse, analyse, csv, frameClass };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FrameSift = api;
})(globalThis);
