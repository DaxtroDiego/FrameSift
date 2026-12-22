# FrameSift

Compare two Roblox Studio playtests by frame time. Find the exact frames behind a hitch, see how often a run missed its target and check whether a change improved the slowest part of the run.

**[Download the offline analyser](https://github.com/DaxtroDiego/FrameSift/raw/refs/heads/main/FrameSift.html)** · [Studio recorder](FrameSift.client.luau) · [Report a bug](https://github.com/DaxtroDiego/FrameSift/issues/new)

Open the downloaded HTML file in a recent desktop browser. It includes the recorder and a synthetic demo. No server, npm install or Roblox account is needed to explore the demo.

![FrameSift showing a synthetic courtyard playtest, with eight slow frames highlighted](preview.png)

## Help test the Studio recorder

Try the [five-minute playtest](PLAYTEST.md) in a blank place. In particular, check that Studio copies the entire capture, even at high frame rates. [Share the results](https://github.com/DaxtroDiego/FrameSift/issues) with your OS, Studio version and both frame counts. A report that it works is useful too.

## Try a comparison in one minute

The demo averages 62.9 FPS, but the slowest frame lasts 65 ms. Click **#324** to see it, then **Reset zoom**. Choose **Compare** and paste the following short synthetic run.

```text
ms
16
15
14
16
18
```

**Swap** puts that run in the foreground. **Export CSV** saves the foreground run and **Copy report** summarises both. The chart aligns runs by time from the start. The cards always describe complete runs, including while zoomed. A new import replaces both runs, so export anything you want to keep first.

## Measure a Studio scene

1. Open **Studio setup** in the analyser and copy the recorder. In Studio, insert a **LocalScript** under **StarterPlayer → StarterPlayerScripts**, then replace its contents with the copied code.
2. Start a client playtest with **Play**. Wait for the scene to settle, then click **Record 10s** and walk a route you can repeat.
3. At the end, click in the text box, select all and copy. Use **Import capture** in the analyser. Give it a name such as `Lobby • lights on` and export a CSV before stopping Studio.
4. Change one thing, such as a light or particle effect. Repeat the route on the same device with the same graphics settings. Choose **Compare** and import the second capture. Run each condition several times before drawing a conclusion.

The recorder listens to [RunService.PreRender](https://create.roblox.com/docs/reference/engine/classes/RunService#PreRender) on the client. It skips the first interval, then stops at ten seconds or 1,800 frames, whichever comes first. The button also stops a recording early. The script exits outside Studio. It does not collect usernames, place IDs, scripts or chat. FrameSift makes no network requests and retains captures only in page memory. Review capture names before sharing reports.

## Read the numbers

- **Average FPS** divides frame count by total seconds. Averaging the reciprocals of individual frame times would overstate performance.
- **P95** is the duration at rank `ceil(0.95 × frame count)` after sorting shortest first. For the demo, 95% of frames take at most 21.26 ms.
- **Over budget** counts durations strictly above `1000 / target FPS`. A **spike** lasts at least twice that budget. Excess time sums only the part above budget. The analyser rounds durations and each threshold independently to the nearest microsecond for classification, matching Studio export precision. At 60 FPS, 16.667 ms is on time and 33.333 ms is a spike. Percentiles, elapsed time and exports keep the original measurements.
- **Differences** subtract comparison from current. A negative p95 difference means the foreground run has a shorter 95th percentile. Budget percentages are compared in percentage points.

Intervals include scheduling and frame limiting. Studio can perform differently from a published experience. Use the [MicroProfiler](https://create.roblox.com/docs/performance-optimization/microprofiler) to investigate CPU or GPU causes. No server timings are measured.

## Check a capture from a terminal

With Node.js 20 or newer, run the following in a checkout. No third-party packages are needed.

```sh
node check.js sample.csv 60 22
```

The command prints JSON. The first number is the FPS target, and the optional second number is the largest allowed p95 in milliseconds. Exit code 0 means the check passed or no limit was supplied, 1 means p95 exceeded the limit and 2 means invalid input. The supplied synthetic capture passes at 22 ms and fails at 20 ms.

Accepted formats are a column of milliseconds with an optional `ms` or `frame_ms` header, sequential `frame,ms` CSV starting at 1, and JSON arrays of numbers. Use decimal points. Limits are 100,000 frames per capture, 0.001–60,000 ms per frame and 2 MB per file.

## Development

Edit the browser files or the Luau recorder, then run `npm run build` to refresh the embedded recorder and standalone HTML. Run `npm test` for the analysis and CLI tests. See [Contributing](CONTRIBUTING.md) for the manual playtest checklist.

**Status** · v0.1.1 preview. The dashboard has been exercised in Chromium. The recorder has been tested with simulated Luau events and still needs validation in Roblox Studio.

**Project** · Published by [DaxtroDiego](https://github.com/DaxtroDiego) under the [MIT licence](LICENSE). OpenAI Codex wrote and tested the initial implementation at DaxtroDiego’s request. Independent project, unaffiliated with Roblox.
