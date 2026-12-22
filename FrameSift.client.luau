-- Place this LocalScript in StarterPlayer > StarterPlayerScripts, then press Play.
-- No data leaves this Studio play test. Only client frame intervals are sampled.
local RunService = game:GetService("RunService")
if not RunService:IsStudio() or not RunService:IsClient() then
    return
end

local player = game:GetService("Players").LocalPlayer
local gui = Instance.new("ScreenGui")
gui.Name = "FrameSift"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local button = Instance.new("TextButton")
button.AnchorPoint = Vector2.new(1, 0)
button.Position = UDim2.new(1, -12, 0, 12)
button.Size = UDim2.fromOffset(228, 36)
button.BackgroundColor3 = Color3.fromRGB(178, 253, 120)
button.TextColor3 = Color3.fromRGB(16, 23, 24)
button.Font = Enum.Font.GothamBold
button.TextSize = 14
button.Text = "FrameSift  /  Record 10s"
button.Parent = gui
Instance.new("UICorner", button)

local box = Instance.new("TextBox")
box.AnchorPoint = Vector2.new(1, 0)
box.Position = UDim2.new(1, -12, 0, 54)
box.Size = UDim2.fromOffset(228, 100)
box.BackgroundColor3 = Color3.fromRGB(20, 26, 32)
box.TextColor3 = Color3.fromRGB(243, 244, 246)
box.Font = Enum.Font.Code
box.TextSize = 13
box.TextXAlignment = Enum.TextXAlignment.Left
box.TextYAlignment = Enum.TextYAlignment.Top
box.ClipsDescendants = true
box.ClearTextOnFocus = false
box.MultiLine = true
box.Visible = false
box.Parent = gui

local recording = false
local connection
local samples = {}
local elapsed = 0

local function finish()
    recording = false
    connection:Disconnect()
    local lines = {"ms"}
    for _, seconds in ipairs(samples) do
        table.insert(lines, string.format("%.3f", seconds * 1000))
    end
    box.Text = table.concat(lines, "\n")
    box.Visible = true
    button.Text = "Record again  /  " .. #samples .. " frames"
    box:CaptureFocus()
    box.CursorPosition = #box.Text + 1
    box.SelectionStart = 1
end

button.Activated:Connect(function()
    if recording then
        if #samples > 0 then finish() end
        return
    end
    box:ReleaseFocus()
    box.Visible = false
    table.clear(samples)
    recording = true
    elapsed = 0
    button.Text = "Recording…  /  Stop"
    local skipFirst = true
    connection = RunService.PreRender:Connect(function(dt)
        if skipFirst then
            skipFirst = false
            return
        end
        if dt <= 0 then return end
        elapsed += dt
        table.insert(samples, dt)
        -- Bound the size of the text copied from Studio at high refresh rates.
        if elapsed >= 10 or #samples >= 1800 then finish() end
    end)
end)

gui.Destroying:Connect(function()
    if connection then connection:Disconnect() end
end)
