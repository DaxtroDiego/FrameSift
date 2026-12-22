const test = require("node:test");
const assert = require("node:assert/strict");
const { analyse, parse, csv } = require("./analyse.js");
test("elapsed time, not the mean of instantaneous rates", () => {
  const result = analyse([10, 30]);
  assert.equal(result.fps, 50);
  assert.deepEqual(result.starts, [0, 10]);
});
test("nearest-rank quantiles keep outliers out of the median", () => {
  const numbers = Array.from({ length: 100 }, (_, i) => 100 - i);
  const a = analyse(numbers);
  assert.deepEqual([a.p50, a.p95, a.p99, a.peak], [50, 95, 99, 100]);
  assert.equal(numbers[0], 100);
});
test("strict frame budget and inclusive double-budget boundary", () => {
  const a = analyse([20, 21, 39, 40, 41], 50);
  assert.equal(a.over, 4);
  assert.equal(a.overPct, 80);
  assert.equal(a.excess, 61);
  assert.deepEqual(a.spikes, [
    { frame: 5, ms: 41, start: 120 },
    { frame: 4, ms: 40, start: 80 },
  ]);
});
test("changing target reclassifies spikes", () => {
  assert.equal(analyse([20], 60).spikes.length, 0);
  assert.equal(analyse([20], 120).spikes.length, 1);
});
test("copy from Studio with CRLF and a BOM", () => {
  assert.deepEqual(parse("\uFEFFms\r\n16.625\r\n30.000\r\n"), [16.625, 30]);
});
test("valid CSV round trip", () =>
  assert.deepEqual(parse(csv([4.75, 50, 21])), [4.75, 50, 21]));
test("JSON input", () => assert.deepEqual(parse("[5,10,20]"), [5, 10, 20]));
test("reject malformed or ambiguous units and indices", () => {
  for (const s of [
    "",
    "ms",
    "0",
    "-1",
    "1,5",
    "10ms",
    "frame,ms\n2,15",
    "[null]",
    "[10,",
    "[1e999]",
    "60\nNaN",
    "60001",
  ])
    assert.throws(() => parse(s));
});
test("reject bad targets", () => {
  for (const t of [NaN, Infinity, -5, 0, 1001])
    assert.throws(() => analyse([10], t));
});
test("capture limit and ties", () => {
  const frames = Array(100000).fill(10);
  frames[5] = frames[555] = 120;
  assert.deepEqual(
    analyse(frames).spikes.map((x) => x.frame),
    [6, 556],
  );
  frames.push(11);
  assert.throws(() => analyse(frames));
});
const { spawnSync } = require("node:child_process");
const { join } = require("node:path");
test("check command distinguishes a failed budget from invalid input", () => {
  function cli(limit) {
    return spawnSync(
      process.execPath,
      [
        join(__dirname, "check.js"),
        join(__dirname, "sample.csv"),
        "60",
        String(limit),
      ],
      { encoding: "utf8" },
    );
  }
  assert.equal(cli(1).status, 1);
  assert.equal(cli("invalid").status, 2);
  const run = cli(50);
  assert.equal(run.status, 0);
  assert.equal(JSON.parse(run.stdout).passed, true);
});
test("CLI allows equality and reports a measurement without a limit", () => {
  const check = require("./check.js");
  const file = join(__dirname, "sample.csv");
  const result = check(file);
  assert.equal(result.passed, null);
  assert.equal(check(file, 60, result.p95).passed, true);
});

test("the Studio recorder's three decimal places preserve budget boundaries", () => {
  for (const target of [30, 45, 60, 90, 120, 144, 165, 240]) {
    const ms = (1000 / target).toFixed(3);
    const double = (2000 / target).toFixed(3);
    const result = analyse(parse(["ms", ms, ms, double].join("\n")), target);
    assert.equal(result.over, 1, "late frames at " + target);
    assert.deepEqual(
      result.spikes.map((x) => x.frame),
      [3],
      "spikes at " + target,
    );
  }
});
test("distinguish adjacent microseconds around 60 FPS boundaries", () => {
  const result = analyse([16.666, 16.667, 16.668, 33.332, 33.333, 33.334], 60);
  assert.equal(result.over, 4);
  assert.deepEqual(
    result.spikes.map((x) => x.frame),
    [6, 5],
  );
  assert.equal(result.p50, 16.668);
});
test("keep sub-microsecond data in percentiles, elapsed time and CSV", () => {
  const frames = [16.6669, 16.6671];
  const result = analyse(frames, 60);
  assert.equal(result.over, 0);
  assert.equal(result.p95, 16.6671);
  assert.equal(result.elapsed, frames[0] + frames[1]);
  assert.deepEqual(parse(csv(frames)), frames);
});
