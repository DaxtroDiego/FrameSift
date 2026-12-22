# Contributing to FrameSift

Start with a small, reproducible example. For a bug report, include the version, browser or Studio version, target FPS, steps, expected result and actual result. For timing bugs, a few synthetic durations are often enough. Do not upload private place files, credentials or other players’ information.

## Where to make changes

| File | Responsibility |
| --- | --- |
| FrameSift.client.luau | Studio-only recorder and text export |
| analyse.js | Parsing, validation, statistics and CSV export |
| app.js and style.css | Interactive plot, comparison and controls |
| index.html | Layout with generated recorder text |
| bundle.js | Sync recorder into index.html and build FrameSift.html |
| check.js | Command-line checks and exit codes |
| analyse.test.js | Reproducible Node tests |

Work on a branch. Add a failing test before a bug fix where possible. Use Node 20 or newer. Run `npm test`, then `npm run build`. Include the refreshed HTML when changing the dashboard or recorder. Keep captures local and avoid adding tracking or dependencies. Explain any change in metric definitions with an example.

## Manual checks before a release

- Open FrameSift.html offline. Check that the demo shows 600 frames, 8 spikes at 60 FPS and a p95 of 21.26 ms.
- Zoom in, reset and change the target. Import sample.csv as a comparison and confirm the deltas are all zero.
- Try an invalid import. Confirm the previous run stays intact. Export a capture and reimport it.
- In Studio, test Play, early stop, automatic stop, keyboard copy, recording again and respawn. Check that each recording contains only its own samples and that stopping disconnects the listener.
- Recheck the Studio-only guard. Never ask a contributor to publish a place just to test the recorder.

When reviewing a report, reproduce it, explain the result, link the fix and record the affected version. Keep release notes specific about what was actually tested.
