-- Effets visuels des coups et compétences
local Debris = game:GetService("Debris")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local Effects = {}
local SMOKE = "rbxasset://textures/particles/smoke_main.dds"
local SPARK = "rbxasset://textures/particles/sparkles_main.dds"

local folder = Instance.new("Folder")
folder.Name = "Effets"
folder.Parent = workspace

local function neon(props: { [string]: any }): BasePart
	local p = Instance.new("Part") :: any
	p.Anchored, p.CanCollide, p.CanQuery, p.CanTouch, p.CastShadow = true, false, false, false, false
	p.Material = Enum.Material.Neon
	for key, value in props do
		p[key] = value
	end
	p.Parent = folder
	return p
end

local function tween(object: Instance, time: number, goal: { [string]: any })
	TweenService:Create(object, TweenInfo.new(time, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), goal):Play()
	Debris:AddItem(object, time + 0.05)
end

-- Bouffée de particules ; aussi utilisée pour les feuilles
function Effects.burst(position: Vector3, count: number, color: Color3, options: { [string]: any }?)
	local holder = neon({ Size = Vector3.one * 0.2, Position = position, Transparency = 1 })
	local e = Instance.new("ParticleEmitter") :: any
	e.Texture = SMOKE
	e.Color = ColorSequence.new(color)
	e.Size = NumberSequence.new(1.2, 4)
	e.Transparency = NumberSequence.new(0.45, 1)
	e.Lifetime = NumberRange.new(0.5, 1.1)
	e.Speed = NumberRange.new(6, 18)
	e.SpreadAngle = Vector2.new(80, 80)
	e.Drag = 3
	e.Rotation = NumberRange.new(0, 360)
	e.Enabled = false
	for key, value in options or {} :: { [string]: any } do
		e[key] = value
	end
	e.Parent = holder
	e:Emit(count)
	Debris:AddItem(holder, 2.5)
end

local LEAF = {
	Size = NumberSequence.new(0.35), Transparency = NumberSequence.new(0, 0.6), Squash = NumberSequence.new(1.6),
	Lifetime = NumberRange.new(1, 2), RotSpeed = NumberRange.new(-260, 260), Acceleration = Vector3.new(0, -14, 0),
}

local function shake(position: Vector3, strength: number)
	local character = Players.LocalPlayer.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character.PrimaryPart
	if not humanoid or not root then
		return
	end
	local power = strength * math.clamp(1 - (root.Position - position).Magnitude / 70, 0, 1)
	if power < 0.05 then
		return
	end
	task.spawn(function()
		for i = 8, 1, -1 do
			humanoid.CameraOffset = Vector3.new(math.random() - 0.5, math.random() - 0.5, 0) * power * i / 8
			task.wait(0.03)
		end
		humanoid.CameraOffset = Vector3.zero
	end)
end

local handlers: { [string]: (any) -> () } = {}

function handlers.Hit(data)
	Effects.burst(data.Position, if data.Heavy then 14 else 6, Color3.fromRGB(255, 220, 160), {
		Texture = SPARK, Size = NumberSequence.new(if data.Heavy then 1.6 else 0.9, 0), LightEmission = 1, Transparency = NumberSequence.new(0), Speed = NumberRange.new(14, 30), Lifetime = NumberRange.new(0.15, 0.35),
	})
	local ring = neon({ Shape = Enum.PartType.Ball, Size = Vector3.one, Position = data.Position, Color = Color3.fromRGB(255, 240, 210), Transparency = 0.35 })
	tween(ring, 0.18, { Size = Vector3.one * (if data.Heavy then 8 else 4.5), Transparency = 1 })
	if data.Heavy then
		shake(data.Position, 0.9)
	end
	-- Chiffre de dégâts
	local holder = neon({ Size = Vector3.one * 0.1, Position = data.Position + Vector3.new(math.random(-2, 2), 2.5, 0), Transparency = 1 })
	local gui = Instance.new("BillboardGui")
	gui.Size = UDim2.fromScale(4, 1.7)
	gui.AlwaysOnTop = true
	gui.MaxDistance = 120
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.Font = Enum.Font.GothamBlack
	label.TextScaled = true
	label.TextColor3 = if data.Heavy then Color3.fromRGB(255, 130, 70) else Color3.new(1, 1, 1)
	label.TextStrokeTransparency = 0.3
	label.Text = tostring(math.max(1, math.round(data.Damage)))
	label.Parent = gui
	gui.Parent = holder
	tween(holder, 0.7, { Position = holder.Position + Vector3.new(0, 3, 0) })
end

function handlers.Block(data)
	Effects.burst(data.Position, 8, Color3.fromRGB(150, 210, 255), { Texture = SPARK, LightEmission = 1, Size = NumberSequence.new(0.7, 0), Lifetime = NumberRange.new(0.2, 0.3) })
end

function handlers.GuardBreak(data)
	local ball = neon({ Shape = Enum.PartType.Ball, Size = Vector3.one * 3, Position = data.Position, Color = Color3.fromRGB(120, 190, 255), Transparency = 0.2 })
	tween(ball, 0.4, { Size = Vector3.one * 13, Transparency = 1 })
	shake(data.Position, 0.8)
end

function handlers.Dash(data)
	local root = data.Model and data.Model:FindFirstChild("HumanoidRootPart")
	if root then
		Effects.burst(root.Position - Vector3.new(0, 2.5, 0), 10, Color3.fromRGB(176, 150, 116))
		Effects.burst(root.Position - Vector3.new(0, 2.3, 0), 5, Color3.fromRGB(150, 120, 40), LEAF)
	end
end

function handlers.Slash(data)
	for i = -1, 1, 2 do
		local s = neon({ Size = Vector3.new(0.25, 0.25, 6), Color = data.Color, Transparency = 0.15, CFrame = data.CFrame * CFrame.new((math.random() - 0.5) * 4, (math.random() - 0.5) * 3, 0) * CFrame.Angles(math.random() - 0.5, i * 0.6, 0) })
		tween(s, 0.2, { Size = Vector3.new(0.02, 0.02, 9), Transparency = 1 })
	end
end

function handlers.Shockwave(data)
	local radius = data.Radius
	local dome = neon({ Shape = Enum.PartType.Ball, Size = Vector3.one * 2, Position = data.Position, Color = data.Color, Transparency = 0.45 })
	tween(dome, 0.4, { Size = Vector3.one * radius * 2, Transparency = 1 })
	Effects.burst(data.Position, math.floor(radius * 1.6), Color3.fromRGB(170, 145, 112), { Speed = NumberRange.new(radius, radius * 2), Size = NumberSequence.new(2, 7) })
	Effects.burst(data.Position + Vector3.yAxis, math.floor(radius), Color3.fromRGB(150, 120, 40), LEAF)
	for i = 1, math.floor(radius) do
		local a = i / radius * math.pi * 2
		local chunk = neon({ Material = Enum.Material.Rock, Color = Color3.fromRGB(105, 96, 90), Size = Vector3.one * (0.8 + math.random() * 1.6), Position = data.Position + Vector3.new(math.cos(a) * radius * 0.5, 0.4, math.sin(a) * radius * 0.5), Orientation = Vector3.new(math.random(360), math.random(360), 0) })
		tween(chunk, 0.9, { Position = chunk.Position + Vector3.new(math.cos(a) * 5, 2 + math.random() * 4, math.sin(a) * 5), Transparency = 1 })
	end
	shake(data.Position, radius / 10)
end

function handlers.Projectile(data)
	local ball = neon({ Shape = Enum.PartType.Ball, Size = Vector3.one * 2.4, Position = data.Position, Color = data.Color })
	local light = Instance.new("PointLight")
	light.Color, light.Range, light.Brightness = data.Color, 18, 4
	light.Parent = ball
	local time = data.Range / data.Speed
	TweenService:Create(ball, TweenInfo.new(time, Enum.EasingStyle.Linear), { Position = data.Position + data.Direction * data.Range }):Play()
	Debris:AddItem(ball, time)
end

function handlers.Trail(data)
	local root = data.Model and data.Model:FindFirstChild("HumanoidRootPart")
	if not root then
		return
	end
	local a, b = Instance.new("Attachment"), Instance.new("Attachment")
	a.Position, b.Position = Vector3.new(0, 2, 0), Vector3.new(0, -2, 0)
	local trail = Instance.new("Trail")
	trail.Attachment0, trail.Attachment1 = a, b
	trail.Color = ColorSequence.new(data.Color)
	trail.Transparency = NumberSequence.new(0.25, 1)
	trail.LightEmission = 1
	trail.Lifetime = 0.35
	a.Parent, b.Parent, trail.Parent = root, root, root
	task.delay(data.Time, function()
		trail.Enabled = false
	end)
	for _, object in { a, b, trail } :: { Instance } do
		Debris:AddItem(object, data.Time + 0.5)
	end
end

function handlers.Vortex(data)
	local root = data.Model and data.Model:FindFirstChild("HumanoidRootPart")
	if not root then
		return
	end
	local start = os.clock()
	local blades = {}
	for i = 1, 14 do
		blades[i] = neon({ Size = Vector3.new(0.3, 0.3, 7), Color = data.Color, Transparency = 0.35 })
	end
	while os.clock() - start < data.Time and root.Parent do
		local t = os.clock() - start
		for i, blade in blades do
			local angle = i / 14 * math.pi * 2 + t * 9
			local r = data.Radius * (0.35 + 0.65 * ((i * 0.37 + t) % 1))
			blade.CFrame = CFrame.new(root.Position) * CFrame.Angles(0, angle, 0) * CFrame.new(r, (i % 7) * 1.6 - 2, 0)
		end
		task.wait()
	end
	for _, blade in blades do
		tween(blade, 0.2, { Transparency = 1 })
	end
end

function handlers.Bolt(data)
	local from = data.Position + Vector3.new(0, 45, 0)
	for _ = 1, 6 do
		local to = from - Vector3.new((math.random() - 0.5) * 5, 7.5, (math.random() - 0.5) * 5)
		local s = neon({ Size = Vector3.new(0.45, 0.45, (to - from).Magnitude), CFrame = CFrame.lookAt(from:Lerp(to, 0.5), to), Color = data.Color })
		tween(s, 0.22, { Transparency = 1 })
		from = to
	end
end

function Effects.start()
	local Effect = ReplicatedStorage:WaitForChild("Effect") :: RemoteEvent
	Effect.OnClientEvent:Connect(function(kind, data)
		local handler = handlers[kind]
		if handler then
			handler(data)
		end
	end)
end

return Effects
