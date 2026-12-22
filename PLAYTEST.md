# Test a capture in a blank Roblox Studio place

Use a new private Baseplate and the [v0.1.1 offline analyser](https://github.com/DaxtroDiego/FrameSift/raw/refs/tags/v0.1.1/FrameSift.html). Open the downloaded HTML file locally. No plugins, published game or HTTP settings are needed.

## Check the analyser first

Import these three synthetic durations at 60 FPS.

```text
ms
16.667
16.667
33.333
```

The expected result is 3 frames, 33.3% over budget and 1 spike at frame 3. If this fails, record the browser version and stop here.

## Check the recorder

1. Choose **Studio setup → Copy recorder**. In the Baseplate, add a LocalScript to **StarterPlayer → StarterPlayerScripts**. Replace the default text with the copied script.
2. Choose **Play** and wait for the character to spawn. Click **Record 10s** and walk around. Wait for the text box to appear. Note the frame count on the button.
3. Click inside the box. On Windows use Ctrl+A then Ctrl+C. On Mac use Command+A then Command+C. Choose **Import capture** in FrameSift and paste. The frame count under Average FPS should equal the count in Studio.
4. Choose **Export CSV**. Open the same CSV with **Compare**. All four differences should be zero. Remove the comparison.
5. Click **Record again** in Studio. Stop after about two seconds. Check that the new frame count matches after import and no samples carried over. Stop Play and close the test place without publishing.

The first run ends at ten seconds or 1,800 samples. No particular FPS value is required.

## Report what happened

Use the [public issue tracker](https://github.com/DaxtroDiego/FrameSift/issues). Reply to the existing playtest request if possible. Use this short format.

```text
FrameSift version, Studio version, OS and browser:
Three-frame example passed:
First capture — Studio count / imported count:
CSV comparison showed zero differences:
Early stop — Studio count / imported count:
Unexpected behaviour or exact error:
```

Share only these details. Leave out account information, private game names, place files and screenshots with identifying details.
