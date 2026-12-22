import assert from "node:assert/strict";
import analyser from "./analyse.js";
import { LuauState } from "luau-web";
import { readFileSync } from "node:fs";
const state = await LuauState.createAsync();
const source = readFileSync("FrameSift.client.luau", "utf8");
const sandbox =
  `
local function event()
  return {Connect=function(self,fn)
    self.fn=fn
    return {Disconnect=function() self.fn=nil end}
  end}
end
local run={IsStudio=function() return true end,IsClient=function() return true end,PreRender=event()}
local game={GetService=function(_,key) if key=="RunService" then return run end
return {LocalPlayer={WaitForChild=function()return {}end}} end}
local list={}
local Instance={new=function(name)
 local o={Activated=event(),Destroying=event(),CaptureFocus=function()end,ReleaseFocus=function()end}
 list[name]=o
 return o
end}
local Vector2,UDim2,Color3,Enum={new=function()end},{new=function()end,fromOffset=function()end},{fromRGB=function()end},{Font={},TextXAlignment={},TextYAlignment={}}
local function record()
` +
  source +
  `
end
run.IsStudio=function() return false end
record()
assert(not list.TextButton)
run.IsStudio=function() return true end
run.IsClient=function() return false end
record()
assert(not list.TextButton)
run.IsClient=function() return true end
record()
local press,box=list.TextButton.Activated.fn,list.TextBox
press()
run.PreRender.fn(.5)
run.PreRender.fn(1/60)
run.PreRender.fn(1/60)
run.PreRender.fn(2/60)
press()
local boundaries=box.Text
press()
run.PreRender.fn(.5)
run.PreRender.fn(.02)
run.PreRender.fn(.033)
press()
assert(box.Text=="ms\\n20.000\\n33.000" and box.Visible and not run.PreRender.fn)
press()
for i=1,1801 do run.PreRender.fn(.004) end
assert(not run.PreRender.fn and #string.split(box.Text,"\\n")==1801)
press()
for i=1,401 do run.PreRender.fn(.025) end
assert(not run.PreRender.fn and #string.split(box.Text,"\\n")==401)
press()
list.ScreenGui.Destroying.fn()
assert(not run.PreRender.fn)
return box.Text, boundaries
`;
try {
  const [capture, boundaries] = await state.loadstring(
    sandbox,
    "FrameSift test",
    true,
  )();
  const sample = analyser.analyse(analyser.parse(boundaries));
  assert.equal(sample.over, 1);
  assert.deepEqual(
    sample.spikes.map((x) => x.frame),
    [3],
  );
  const frames = analyser.parse(capture);
  assert.equal(frames.length, 400);
  assert.equal(analyser.analyse(frames).fps, 40);
  console.log(
    "Luau simulation passed. The analyser read 400 frames at 40 FPS.",
  );
} finally {
  state.destroy();
}
