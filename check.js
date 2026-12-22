#!/usr/bin/env node
"use strict";
const { readFileSync, statSync } = require("node:fs");
const { analyse, parse } = require("./analyse.js");
function check(path, target = 60, maxP95) {
  if (statSync(path).size > 2000000) throw Error("Choose a file under 2 MB.");
  if (maxP95 !== undefined && (!Number.isFinite(maxP95) || maxP95 <= 0))
    throw Error("The p95 limit must be a positive number of milliseconds.");
  const { starts, spikes, ...summary } = analyse(
    parse(readFileSync(path, "utf8")),
    target,
  );
  return {
    ...summary,
    spikeCount: spikes.length,
    worst: spikes.slice(0, 5),
    maxP95: maxP95 ?? null,
    passed: maxP95 === undefined ? null : summary.p95 <= maxP95,
  };
}
if (require.main === module) {
  const [file, fps, limit, ...extra] = process.argv.slice(2);
  if (!file || file === "--help" || extra.length) {
    console.log("Usage: node check.js capture.csv [target-fps] [max-p95-ms]");
    process.exitCode = file === "--help" ? 0 : 2;
  } else {
    try {
      const data = check(
        file,
        fps === undefined ? 60 : Number(fps),
        limit === undefined ? undefined : Number(limit),
      );
      console.log(JSON.stringify(data, null, 2));
      if (data.passed === false) process.exitCode = 1;
    } catch (error) {
      console.error(error.message);
      process.exitCode = 2;
    }
  }
}
module.exports = check;
