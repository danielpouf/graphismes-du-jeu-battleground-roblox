-- Rendu : ciel, translucidité, phares volumétriques, mise au point, étalonnage.
-- Le reste (ciel, ombres, brume, halo) est réglé dans Lighting.
local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Realism = require(script.Parent:WaitForChild("Realism"))

local Graphics = {}
local player = Players.LocalPlayer

local function vignette()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Vignette"
	gui.IgnoreGuiInset = true
	gui.ResetOnSpawn = false
	gui.DisplayOrder = -10
	for _, side in {
		{ size = UDim2.fromScale(0.28, 1), position = UDim2.fromScale(0, 0), rotation = 0 },
		{ size = UDim2.fromScale(0.28, 1), position = UDim2.fromScale(0.72, 0), rotation = 180 },
		{ size = UDim2.fromScale(1, 0.26), position = UDim2.fromScale(0, 0), rotation = 90 },
		{ size = UDim2.fromScale(1, 0.3), position = UDim2.fromScale(0, 0.7), rotation = 270 },
	} do
		local frame = Instance.new("Frame")
		frame.Size, frame.Position = side.size, side.position
		frame.BackgroundColor3 = Color3.fromRGB(6, 8, 20) -- bords assombris, un peu froids
		frame.BorderSizePixel = 0
		frame.Active = false
		local gradient = Instance.new("UIGradient")
		gradient.Rotation = side.rotation
		gradient.Transparency = NumberSequence.new({
			NumberSequenceKeypoint.new(0, 0.55), NumberSequenceKeypoint.new(0.5, 0.88), NumberSequenceKeypoint.new(1, 1),
		})
		gradient.Parent = frame
		frame.Parent = gui
	end
	gui.Parent = player:WaitForChild("PlayerGui")
end

-- Translucidité : feuilles et herbe s'illuminent quand le soleil est derrière elles
local function translucency(map: Instance)
	local groups: { { center: Vector3, parts: { { part: any, base: Color3 } }, last: number } } = {}
	local function add(center: Vector3, parts: { any })
		local list = {}
		for _, p in parts do
			table.insert(list, { part = p, base = p.Color })
		end
		if #list > 0 then
			table.insert(groups, { center = center, parts = list, last = -1 })
		end
	end
	for _, model in map:WaitForChild("Destructible"):GetChildren() do
		local leaves = {}
		for _, p in model:GetChildren() do
			if p.Name == "Feuilles" and p:IsA("BasePart") and not p:GetAttribute("Masque") then
				table.insert(leaves, p)
			end
		end
		if leaves[1] then
			add(leaves[1].Position, leaves)
		end
	end
	local detailed = workspace:FindFirstChild("Realisme")
	for _, crown in if detailed then detailed:GetChildren() else {} do
		local appearance = crown:FindFirstChildOfClass("SurfaceAppearance")
		if crown.Name == "FeuillesDetail" and crown:IsA("BasePart") and appearance then
			add(crown.Position, { appearance })
		end
	end
	local blades = map:WaitForChild("Herbes"):GetChildren()
	for i = 1, #blades, 3 do
		local tuft = {}
		for j = i, math.min(i + 2, #blades) do
			table.insert(tuft, blades[j] :: BasePart)
		end
		add(tuft[1].Position, tuft)
	end

	local glow = Color3.fromRGB(226, 196, 62)
	while true do
		local camera = workspace.CurrentCamera
		local sun = Lighting:GetSunDirection()
		if camera then
			local eye = camera.CFrame.Position
			for i, group in groups do
				local offset = group.center - eye
				local facing = if offset.Magnitude > 0.1 then math.max(0, offset.Unit:Dot(sun)) else 0
				local amount = math.round(facing ^ 3 * 0.65 * 20) / 20
				if amount ~= group.last then
					group.last = amount
					for _, leaf in group.parts do
						leaf.part.Color = leaf.base:Lerp(glow, amount)
					end
				end
				if i % 120 == 0 then
					task.wait()
				end
			end
		end
		task.wait(0.15)
	end
end

-- Faisceaux de phares, raccourcis par le premier obstacle
local function headlights(map: Instance)
	local lamps = {}
	local vehicles = map:WaitForChild("Vehicules")
	local function add(lamp: Instance)
		if lamp.Name ~= "Phare" or not lamp:IsA("BasePart") then
			return
		end
		local a, b = Instance.new("Attachment"), Instance.new("Attachment")
		a.Position, b.Position = Vector3.new(0, 0, -0.2), Vector3.new(0, -1, -45)
		a.Parent, b.Parent = lamp, lamp
		local beam = Instance.new("Beam")
		beam.Attachment0, beam.Attachment1 = a, b
		beam.FaceCamera = true
		beam.LightEmission, beam.LightInfluence = 1, 0
		beam.Color = ColorSequence.new(Color3.fromRGB(255, 226, 176))
		beam.Width0 = 0.9
		beam.Segments = 1
		beam.Parent = lamp
		table.insert(lamps, { lamp = lamp, target = b, beam = beam })
	end
	for _, object in vehicles:GetDescendants() do
		add(object)
	end
	vehicles.DescendantAdded:Connect(add)

	while true do
		local params = RaycastParams.new()
		for _, item in lamps do
			local lamp = item.lamp
			if lamp.Parent then
				params.FilterDescendantsInstances = { lamp.Parent }
				local direction = (lamp.CFrame.LookVector - lamp.CFrame.UpVector * 0.03).Unit * 45
				local result = workspace:Raycast(lamp.Position, direction, params)
				local length = if result then math.max(1, result.Distance) else 45
				local cut = length / 45
				item.target.Position = Vector3.new(0, -0.03, -1) * length
				item.beam.Width1 = 0.9 + 13 * cut
				-- l'intensité s'éteint avec la distance, pas avec la coupure
				item.beam.Transparency = NumberSequence.new(0.8, 0.8 + 0.2 * cut)
			end
		end
		task.wait(0.05)
	end
end

local function speedBlur()
	-- Flou d'arrière-plan qui dépend de la vitesse : le véhicule ou le joueur reste net
	local depth = Instance.new("DepthOfFieldEffect")
	depth.Name = "FlouVitesse"
	depth.FarIntensity, depth.NearIntensity = 0, 0
	depth.Parent = Lighting
	local amount = 0
	RunService.RenderStepped:Connect(function(dt)
		local camera = workspace.CurrentCamera
		local character = player.Character
		local root = character and character.PrimaryPart
		if not camera or not root then
			return
		end
		local humanoid = character and character:FindFirstChildOfClass("Humanoid")
		local driving = humanoid ~= nil and humanoid.SeatPart ~= nil
		local speed = root.AssemblyLinearVelocity.Magnitude
		local goal = if driving then math.clamp((speed - 20) / 70, 0, 1) else math.clamp((speed - 50) / 60, 0, 0.6)
		amount += (goal - amount) * math.min(1, dt * 7)
		depth.Enabled = amount > 0.02
		depth.FocusDistance = (camera.CFrame.Position - root.Position).Magnitude
		depth.InFocusRadius = if driving then 16 else 9
		depth.FarIntensity = amount * 0.6
		depth.NearIntensity = amount * 0.8
		camera.FieldOfView = 70 + amount * 13
	end)
end

function Graphics.start()
	vignette()
	speedBlur()
	if Config.Graphics.SkySide ~= "" then
		local sky = Lighting:FindFirstChildOfClass("Sky") :: any
		for _, face in { "SkyboxBk", "SkyboxFt", "SkyboxLf", "SkyboxRt" } do
			sky[face] = Config.Graphics.SkySide
		end
		sky.SkyboxUp, sky.SkyboxDn = Config.Graphics.SkyUp, Config.Graphics.SkyDown
	end
	local map = workspace:WaitForChild("Map", 60)
	if map then
		while not Realism.finished do
			task.wait(0.2)
		end
		task.spawn(headlights, map)
		translucency(map)
	end
end

return Graphics
