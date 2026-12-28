-- Réflexion planaire de la lagune : la scène est rendue une seconde fois, inversée sous l'eau,
-- et visible à travers la surface semi-transparente. Les vagues déforment cette copie.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

local Landscape = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Landscape"))

local Realism = require(script.Parent:WaitForChild("Realism"))

local Reflection = {}
local WATER = Landscape.WaterLevel
local RANGE = 95 -- distance à la lagune en dessous de laquelle un objet est reflété
local MAX_MOVING = 90

-- Symétrie par rapport au plan de l'eau. La rotation M·R·M reste une vraie rotation,
-- ce qui donne le reflet exact pour les blocs, boules et cylindres.
local function mirror(cf: CFrame): CFrame
	local x, y, z, r00, r01, r02, r10, r11, r12, r20, r21, r22 = cf:GetComponents()
	return CFrame.new(x, 2 * WATER - y, z, r00, -r01, r02, -r10, r11, -r12, r20, -r21, r22)
end
Reflection.mirror = mirror

local function wave(cf: CFrame, t: number): CFrame
	local p = cf.Position
	local depth = math.clamp((WATER - p.Y) / 14, 0.15, 1.4) -- plus c'est haut, plus le reflet ondule
	local dx = math.sin(t * 1.7 + p.Z * 0.16 + p.Y * 0.5) * 0.4 + math.sin(t * 3.1 + p.Y * 0.9) * 0.16
	local dz = math.cos(t * 1.3 + p.X * 0.14 + p.Y * 0.4) * 0.3
	return cf + Vector3.new(dx, math.sin(t * 2.2 + p.X * 0.2) * 0.12, dz) * depth
end

function Reflection.start()
	local map = workspace:WaitForChild("Map", 60)
	if not map then
		return
	end
	while not Realism.finished do
		task.wait(0.2) -- on reflète les maillages détaillés, pas les blocs qu'ils remplacent
	end
	local folder = Instance.new("Folder")
	folder.Name = "Reflets"
	folder.Parent = workspace

	local function near(p: Vector3): boolean
		return (Vector3.new(p.X, 0, p.Z) - Landscape.Lagoon).Magnitude < RANGE
	end

	local function copy(source: BasePart): BasePart?
		if source:GetAttribute("Masque") then
			return nil
		end
		if source.Transparency >= 1 and source.Name ~= "Feuilles" and source.Name ~= "Tronc" then
			return nil
		end
		source.Archivable = true
		local clone = Realism.twin(source) or source:Clone()
		for _, child in clone:GetChildren() do
			if not child:IsA("SpecialMesh") and not child:IsA("SurfaceAppearance") and not child:IsA("Decal") then
				child:Destroy()
			end
		end
		clone.Anchored, clone.CanCollide, clone.CanQuery, clone.CanTouch, clone.CastShadow = true, false, false, false, false
		clone.CFrame = mirror(source.CFrame)
		clone.Color = source.Color:Lerp(Color3.fromRGB(24, 58, 70), 0.25) -- teinte de l'eau
		local appearance = clone:FindFirstChildOfClass("SurfaceAppearance")
		if appearance then
			appearance.Color = appearance.Color:Lerp(Color3.fromRGB(24, 58, 70), 0.25)
		end
		clone.Parent = folder
		return clone
	end

	-- Décor fixe
	local parts: { BasePart }, bases: { CFrame }, sources: { BasePart } = {}, {}, {}
	local groups: { Instance } = { map:WaitForChild("Destructible"), map:WaitForChild("Decor") }
	local detailed = workspace:FindFirstChild("Realisme")
	if detailed then
		table.insert(groups, detailed)
	end
	for _, group in groups do
		for _, source in group:GetDescendants() do
			-- dans Realisme, seuls les arbres et rochers ont un double renversé
			if source:IsA("BasePart") and source.Name ~= "Marquage" and (group ~= detailed or Realism.reflects(source)) and near(source.Position) then
				local clone = copy(source)
				if clone then
					table.insert(parts, clone)
					table.insert(bases, clone.CFrame)
					table.insert(sources, source)
				end
			end
		end
	end

	-- Objets mobiles : combattants et voitures proches
	local moving: { [Model]: { { source: BasePart, clone: BasePart } } } = {}
	local function refreshMoving()
		local wanted: { [Model]: boolean } = {}
		local models: { Instance } = {}
		for _, model in workspace:GetChildren() do
			if model:IsA("Model") and model:GetAttribute("Class") then
				table.insert(models, model)
			end
		end
		for _, vehicle in map:WaitForChild("Vehicules"):GetChildren() do
			table.insert(models, vehicle)
		end
		local count = 0
		for _, model in models do
			if model:IsA("Model") and near(model:GetPivot().Position) and count < MAX_MOVING then
				wanted[model] = true
				local pairsList = moving[model]
				if not pairsList then
					pairsList = {}
					for _, source in model:GetDescendants() do
						if source:IsA("BasePart") and source.Transparency < 1 then
							local clone = copy(source)
							if clone then
								table.insert(pairsList, { source = source, clone = clone })
							end
						end
					end
					moving[model] = pairsList
				end
				count += #pairsList
			end
		end
		for model, list in moving do
			if not wanted[model] then
				for _, item in list do
					item.clone:Destroy()
				end
				moving[model] = nil
			end
		end
	end

	local frames = table.create(#parts, CFrame.identity)
	local touch = UserInputService.TouchEnabled
	local sinceSlow, step = 1, 0
	RunService.PreRender:Connect(function(dt)
		local camera = workspace.CurrentCamera
		if not camera then
			return
		end
		-- Inutile d'animer quand la lagune est loin ou dans le dos
		local toLagoon = Landscape.Lagoon - camera.CFrame.Position
		if toLagoon.Magnitude > 220 or (toLagoon.Magnitude > 60 and toLagoon.Unit:Dot(camera.CFrame.LookVector) < -0.1) then
			return
		end
		step += 1
		if touch and step % 3 ~= 0 then
			return -- mobile : 20 images par seconde suffisent pour le reflet
		end
		sinceSlow += dt
		if sinceSlow > 0.5 then
			sinceSlow = 0
			refreshMoving()
			for i, clone in parts do
				clone.Transparency = sources[i].Transparency -- arbres cassés
			end
		end
		local t = os.clock()
		for i, base in bases do
			frames[i] = wave(base, t)
		end
		local allParts, allFrames = table.clone(parts), table.clone(frames)
		for _, list in moving do
			for _, item in list do
				if item.source.Parent then
					table.insert(allParts, item.clone)
					table.insert(allFrames, wave(mirror(item.source.CFrame), t))
				end
			end
		end
		workspace:BulkMoveTo(allParts, allFrames, Enum.BulkMoveMode.FireCFrameChanged)
	end)
	Players.PlayerRemoving:Connect(refreshMoving)
end

return Reflection
