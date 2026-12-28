local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local UserInputService = game:GetService("UserInputService")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Controls = require(script.Parent:WaitForChild("Controls"))

local Hud = {}
local player = Players.LocalPlayer
local DARK = Color3.fromRGB(18, 18, 26)
local CREAM = Color3.fromRGB(255, 240, 220)

local function new(class: string, props: { [string]: any }, parent: Instance?): any
	local object = Instance.new(class) :: any
	for key, value in props do
		object[key] = value
	end
	object.Parent = parent
	return object
end

local function round(object: Instance, radius: number)
	new("UICorner", { CornerRadius = UDim.new(0, radius) }, object)
end

local function text(props: { [string]: any }, parent: Instance): any
	local base = { BackgroundTransparency = 1, Font = Enum.Font.GothamBold, TextColor3 = CREAM, TextSize = 14 }
	for key, value in props do
		base[key] = value
	end
	return new("TextLabel", base, parent)
end

local function bar(parent: Instance, y: number, height: number, color: Color3): any
	local back = new("Frame", { Size = UDim2.new(1, 0, 0, height), Position = UDim2.fromOffset(0, y), BackgroundColor3 = DARK, BackgroundTransparency = 0.3, BorderSizePixel = 0 }, parent)
	round(back, 5)
	local fill = new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = color, BorderSizePixel = 0 }, back)
	round(fill, 5)
	return fill
end

function Hud.start()
	pcall(function()
		StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Health, false)
		StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false) -- libère les touches 1 à 4
	end)
	local gui = new("ScreenGui", { Name = "Hud", ResetOnSpawn = false, DisplayOrder = 5 }, player:WaitForChild("PlayerGui"))
	local touch = UserInputService.TouchEnabled

	-- Bas de l'écran : vie, garde, ultime, compétences
	local bottom = new("Frame", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -14), Size = UDim2.fromOffset(380, 126), BackgroundTransparency = 1 }, gui)
	new("UIScale", { Scale = if touch then 0.75 else 1 }, bottom)
	local health = bar(bottom, 0, 18, Color3.fromRGB(226, 74, 62))
	local healthText = text({ Size = UDim2.new(1, 0, 0, 18), TextSize = 13, ZIndex = 3 }, bottom)
	local guard = bar(bottom, 22, 6, Color3.fromRGB(110, 180, 255))
	local ult = bar(bottom, 32, 10, Color3.fromRGB(255, 190, 70))

	local slots = {}
	for i, slot in { "1", "2", "3", "4", "Ult" } do
		local button = new("TextButton", { Position = UDim2.fromOffset((i - 1) * 77, 50), Size = UDim2.fromOffset(72, 72), BackgroundColor3 = DARK, BackgroundTransparency = 0.25, Text = "", AutoButtonColor = false, ClipsDescendants = true }, bottom)
		round(button, 10)
		local stroke = new("UIStroke", { Thickness = 2, Color = CREAM }, button)
		local cover = new("Frame", { Size = UDim2.fromScale(1, 0), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.4, BorderSizePixel = 0 }, button)
		text({ Text = if slot == "Ult" then "G" else slot, Size = UDim2.new(1, -8, 0, 20), Position = UDim2.fromOffset(6, 2), TextXAlignment = Enum.TextXAlignment.Left, TextTransparency = 0.3 }, button)
		local name = text({ Size = UDim2.new(1, -6, 0, 18), Position = UDim2.new(0, 3, 1, -22), TextSize = 12 }, button)
		local time = text({ Size = UDim2.fromScale(1, 1), TextSize = 22, ZIndex = 3 }, button)
		button.Activated:Connect(function()
			Controls.skill(slot)
		end)
		slots[slot] = { cover = cover, name = name, time = time, stroke = stroke }
	end

	-- Choix du personnage
	local menu = new("Frame", { AnchorPoint = Vector2.new(0, 0.5), Position = UDim2.new(0, 14, 0.4, 0), Size = UDim2.fromOffset(170, 40), BackgroundTransparency = 1, AutomaticSize = Enum.AutomaticSize.Y }, gui)
	new("UIListLayout", { Padding = UDim.new(0, 6), SortOrder = Enum.SortOrder.LayoutOrder }, menu)
	text({ Text = "PERSONNAGE", Size = UDim2.new(1, 0, 0, 18), TextXAlignment = Enum.TextXAlignment.Left, LayoutOrder = 0 }, menu)
	local choices = {}
	for i, id in Config.ClassOrder do
		local class = Config.Classes[id]
		local button = new("TextButton", { Size = UDim2.new(1, 0, 0, 46), BackgroundColor3 = DARK, BackgroundTransparency = 0.25, Text = "", LayoutOrder = i }, menu)
		round(button, 8)
		text({ Text = class.Label, TextColor3 = class.Color, TextSize = 16, Size = UDim2.new(1, -16, 0, 22), Position = UDim2.fromOffset(10, 3), TextXAlignment = Enum.TextXAlignment.Left }, button)
		text({ Text = class.Description, TextSize = 11, Font = Enum.Font.Gotham, Size = UDim2.new(1, -16, 0, 16), Position = UDim2.fromOffset(10, 24), TextXAlignment = Enum.TextXAlignment.Left }, button)
		choices[id] = new("UIStroke", { Thickness = 2, Color = class.Color, Enabled = false, ApplyStrokeMode = Enum.ApplyStrokeMode.Border }, button)
		button.Activated:Connect(function()
			(ReplicatedStorage:WaitForChild("Action") :: RemoteEvent):FireServer("Class", id)
		end)
	end

	-- Fil des éliminations et annonce d'ultime
	local feed = new("Frame", { AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -14, 0, 150), Size = UDim2.fromOffset(280, 160), BackgroundTransparency = 1 }, gui)
	new("UIListLayout", { Padding = UDim.new(0, 4), HorizontalAlignment = Enum.HorizontalAlignment.Right }, feed)
	local banner = text({ Position = UDim2.fromScale(0, 0.16), Size = UDim2.new(1, 0, 0, 40), Font = Enum.Font.GothamBlack, TextSize = 30, TextStrokeTransparency = 0.4, Text = "" }, gui)
	local bannerId = 0
	;(ReplicatedStorage:WaitForChild("Effect") :: RemoteEvent).OnClientEvent:Connect(function(kind, data)
		if kind == "Kill" then
			local line = text({ Text = `{data.Killer}  ⚔  {data.Victim}`, Size = UDim2.new(1, 0, 0, 24), BackgroundTransparency = 0.45, BackgroundColor3 = DARK }, feed)
			round(line, 6)
			task.delay(5, line.Destroy, line)
		elseif kind == "Ultimate" then
			bannerId += 1
			local id = bannerId
			banner.Text = `{data.Name} : {data.Skill} !`
			banner.TextColor3 = data.Color
			task.delay(1.6, function()
				if id == bannerId then
					banner.Text = ""
				end
			end)
		end
	end)

	if touch then
		local function round_button(label: string, x: number, y: number, down: () -> (), up: (() -> ())?)
			local b = new("TextButton", { AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, x, 1, y), Size = UDim2.fromOffset(62, 62), BackgroundColor3 = DARK, BackgroundTransparency = 0.35, Text = label, TextColor3 = CREAM, Font = Enum.Font.GothamBold, TextSize = 13 }, gui)
			round(b, 31)
			b.InputBegan:Connect(function(input: InputObject)
				if input.UserInputType == Enum.UserInputType.Touch then
					down()
					input:GetPropertyChangedSignal("UserInputState"):Connect(function()
						if input.UserInputState == Enum.UserInputState.End and up then
							up()
						end
					end)
				end
			end)
		end
		round_button("COUP", -100, -100, function() Controls.setAttack(true) end, function() Controls.setAttack(false) end)
		round_button("GARDE", -170, -60, function() Controls.setBlock(true) end, function() Controls.setBlock(false) end)
		round_button("DASH", -30, -170, Controls.dash)
	else
		text({ Text = "Clic : frapper   ·   F : garde   ·   Q : dash   ·   1-4 : compétences   ·   G : ultime", AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -144), Size = UDim2.fromOffset(600, 18), TextSize = 12, TextTransparency = 0.25, TextStrokeTransparency = 0.7 }, gui)
	end

	RunService.RenderStepped:Connect(function()
		local character = player.Character
		local humanoid = character and character:FindFirstChildOfClass("Humanoid")
		local selected = player:GetAttribute("Class")
		for id, stroke in choices do
			stroke.Enabled = id == selected
		end
		if not character or not humanoid then
			return
		end
		local class = Config.Classes[character:GetAttribute("Class") or selected]
		if not class then
			return
		end
		health.Size = UDim2.fromScale(math.clamp(humanoid.Health / math.max(1, humanoid.MaxHealth), 0, 1), 1)
		healthText.Text = `{math.ceil(humanoid.Health)} / {humanoid.MaxHealth}`
		guard.Size = UDim2.fromScale((character:GetAttribute("Guard") or 100) / 100, 1)
		local charge = character:GetAttribute("Ult") or 0
		ult.Size = UDim2.fromScale(charge / 100, 1)
		local now = workspace:GetServerTimeNow()
		for slot, ui in slots do
			local skill = if slot == "Ult" then class.Ultimate else class.Skills[tonumber(slot) :: number]
			local left = math.max(0, (character:GetAttribute("CD_" .. slot) or 0) - now)
			local locked = slot == "Ult" and charge < 100
			ui.name.Text = skill.Name
			ui.stroke.Color = skill.Color
			ui.stroke.Transparency = if locked or left > 0 then 0.7 else 0
			ui.cover.Size = UDim2.fromScale(1, if locked then 1 - charge / 100 else math.clamp(left / skill.Cooldown, 0, 1))
			ui.time.Text = if locked then `{math.floor(charge)}%` elseif left > 0 then string.format("%.1f", left) else ""
		end
	end)
end

return Hud
