-- Construit la carte : terrain bruité, lagune, arbres, rochers, ruines et voitures.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Landscape = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Landscape"))

local World = {}

local THICKNESS = 4 -- épaisseur minimale du sol là où il est presque au niveau de l'eau
local rng = Random.new(2024)

local function make(class: string, props: { [string]: any }, parent: Instance?): any
	local object = Instance.new(class) :: any
	for key, value in props do
		object[key] = value
	end
	object.Parent = parent
	return object
end

local function part(props: { [string]: any }, parent: Instance): BasePart
	local p = Instance.new("Part") :: any
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	for key, value in props do
		p[key] = value
	end
	p.Parent = parent
	return p
end

local function ground(x: number, z: number): Vector3
	return Vector3.new(x, Landscape.height(x, z), z)
end

local function buildTerrain()
	local terrain = workspace.Terrain
	terrain:Clear()
	terrain:SetMaterialColor(Enum.Material.Asphalt, Color3.fromRGB(62, 62, 66))
	terrain:SetMaterialColor(Enum.Material.Grass, Color3.fromRGB(98, 118, 52))
	terrain:SetMaterialColor(Enum.Material.LeafyGrass, Color3.fromRGB(112, 112, 50))
	terrain:SetMaterialColor(Enum.Material.Rock, Color3.fromRGB(112, 104, 100))
	terrain:SetMaterialColor(Enum.Material.Ground, Color3.fromRGB(108, 86, 62))
	terrain:SetMaterialColor(Enum.Material.Sand, Color3.fromRGB(190, 164, 120))

	local bottom, top, chunk, half = -96, 96, 64, Landscape.Half
	local rows = (top - bottom) / 4
	local n = chunk / 4
	for cx = -half, half - chunk, chunk do
		for cz = -half, half - chunk, chunk do
			local materials, occupancy = table.create(n), table.create(n)
			for ix = 1, n do
				materials[ix], occupancy[ix] = table.create(rows), table.create(rows)
				for iy = 1, rows do
					materials[ix][iy] = table.create(n, Enum.Material.Air)
					occupancy[ix][iy] = table.create(n, 0)
				end
				for iz = 1, n do
					local x, z = cx + ix * 4 - 2, cz + iz * 4 - 2
					if Landscape.lagoonDistance(x, z) >= 1 then
						local h = Landscape.height(x, z)
						local material = Landscape.material(x, z)
						-- Le dessous est le symétrique exact du dessus : vu à travers l'eau,
						-- c'est le reflet des berges et des collines
						local under = math.min(2 * Landscape.WaterLevel - h, h - THICKNESS)
						for iy = 1, rows do
							local low = bottom + (iy - 1) * 4
							local fill = math.clamp((math.min(h, low + 4) - math.max(under, low)) / 4, 0, 1)
							if fill > 0 then
								materials[ix][iy][iz] = material
								occupancy[ix][iy][iz] = fill
							end
						end
					end
				end
			end
			terrain:WriteVoxels(
				Region3.new(Vector3.new(cx, bottom, cz), Vector3.new(cx + chunk, top, cz + chunk)),
				4,
				materials,
				occupancy
			)
		end
		task.wait()
	end
	-- Nuages légers, éclairés par le soleil couchant
	make("Clouds", { Cover = 0.52, Density = 0.32, Color = Color3.fromRGB(255, 214, 186) }, terrain)
end

-- Position libre, ni sur la route, ni dans la lagune, ni au centre de l'arène
local function freeSpot(minRadius: number, maxRadius: number): Vector3
	while true do
		local angle, r = rng:NextNumber(0, math.pi * 2), rng:NextNumber(minRadius, maxRadius)
		local x, z = math.cos(angle) * r, math.sin(angle) * r
		if Landscape.roadDistance(x, z) > Landscape.RoadHalfWidth + 6 and Landscape.lagoonDistance(x, z) > 1.25 then
			return ground(x, z)
		end
	end
end

local function tree(position: Vector3, parent: Instance)
	local model = make("Model", { Name = "Arbre" }, parent)
	local height = rng:NextNumber(13, 21)
	local lean = CFrame.Angles(rng:NextNumber(-0.08, 0.08), rng:NextNumber(0, 6), rng:NextNumber(-0.08, 0.08))
	local base = CFrame.new(position - Vector3.yAxis) * lean
	-- Lus par Realism.luau pour poser le tronc et le feuillage détaillés
	model:SetAttribute("Base", base)
	model:SetAttribute("Hauteur", height)
	model:SetAttribute("Teinte", Color3.fromHSV(rng:NextNumber(0.1, 0.2), rng:NextNumber(0.05, 0.3), rng:NextNumber(0.82, 1)))
	part({
		Name = "Tronc",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(height, 2, 2),
		CFrame = base * CFrame.new(0, height / 2, 0) * CFrame.Angles(0, 0, math.pi / 2),
		Material = Enum.Material.Wood,
		Color = Color3.fromRGB(92, 66, 46),
	}, model)
	for i = 1, 5 do
		local size = rng:NextNumber(7, 11)
		local a = i * math.pi * 2 / 4
		local offset = if i == 5 then Vector3.new(0, height + 3, 0) else Vector3.new(math.cos(a) * 3.6, height - rng:NextNumber(0, 2), math.sin(a) * 3.6)
		part({
			Name = "Feuilles",
			Shape = Enum.PartType.Ball,
			Size = Vector3.one * size,
			CFrame = base * CFrame.new(offset),
			Material = Enum.Material.LeafyGrass,
			Color = Color3.fromHSV(rng:NextNumber(0.13, 0.25), 0.62, rng:NextNumber(0.34, 0.46)),
			CanCollide = false,
		}, model)
	end
end

local function tuft(p: Vector3, parent: Instance)
	for _ = 1, 3 do
		local h = rng:NextNumber(1.4, 2.8)
		part({
			Name = "Brin", Size = Vector3.new(0.18, h, 0.05), CanCollide = false, CanQuery = false, CanTouch = false, CastShadow = false,
			CFrame = CFrame.new(p + Vector3.new(rng:NextNumber(-1, 1), h / 2 - 0.4, rng:NextNumber(-1, 1)))
				* CFrame.Angles(rng:NextNumber(-0.3, 0.3), rng:NextNumber(0, 6), rng:NextNumber(-0.3, 0.3)),
			Material = Enum.Material.Grass, Color = Color3.fromRGB(104, 118, 48),
		}, parent)
	end
end

local function rock(position: Vector3, parent: Instance)
	local model = make("Model", { Name = "Rocher" }, parent)
	local size = rng:NextNumber(3, 9)
	for _ = 1, 3 do
		local s = size * rng:NextNumber(0.5, 1)
		part({
			Size = Vector3.new(s * rng:NextNumber(0.8, 1.4), s, s * rng:NextNumber(0.8, 1.4)),
			CFrame = CFrame.new(position + Vector3.new(rng:NextNumber(-1, 1) * size / 3, s / 6, rng:NextNumber(-1, 1) * size / 3))
				* CFrame.Angles(rng:NextNumber(0, 6), rng:NextNumber(0, 6), rng:NextNumber(0, 6)),
			Material = Enum.Material.Rock,
			Color = Color3.fromRGB(118, 110, 106),
		}, model)
	end
end

local function ruin(position: Vector3, parent: Instance)
	local model = make("Model", { Name = "Ruine" }, parent)
	local turn = CFrame.new(position) * CFrame.Angles(0, rng:NextNumber(0, 6), 0)
	for i = -1, 1 do
		local h = rng:NextNumber(5, 13)
		part({
			Size = Vector3.new(5.6, h + 4, 2.4),
			CFrame = turn * CFrame.new(i * 5.7, h / 2 - 2, 0) * CFrame.Angles(0, 0, rng:NextNumber(-0.05, 0.05)),
			Material = Enum.Material.Cobblestone,
			Color = Color3.fromRGB(142, 130, 116),
		}, model)
	end
end

local function car(angle: number, color: Color3, parent: Instance)
	local r = Landscape.RoadRadius
	local x, z = math.cos(angle) * r, math.sin(angle) * r
	local position = ground(x, z) + Vector3.new(0, 5, 0)
	local origin = CFrame.lookAt(position, position + Vector3.new(-math.sin(angle), 0, math.cos(angle)))
	local model = make("Model", { Name = "Voiture" })

	local chassis = part({
		Name = "Chassis", Anchored = false, Size = Vector3.new(6, 1.4, 15), CFrame = origin,
		Material = Enum.Material.SmoothPlastic, Color = color, Reflectance = 0.16,
		CustomPhysicalProperties = PhysicalProperties.new(1.2, 0.2, 0, 1, 1),
	}, model)
	model.PrimaryPart = chassis

	local function attach(props: { [string]: any }, offset: CFrame): BasePart
		props.Anchored = false
		props.Massless = true
		props.CFrame = origin * offset
		local p = part(props, model)
		make("WeldConstraint", { Part0 = chassis, Part1 = p }, p)
		return p
	end
	local paint, chrome = Enum.Material.SmoothPlastic, Enum.Material.Metal
	local silver = Color3.fromRGB(225, 225, 230)
	attach({ Name = "Capot", Size = Vector3.new(5.8, 0.9, 5), Material = paint, Color = color, Reflectance = 0.16 }, CFrame.new(0, 1.1, -4.9))
	attach({ Name = "Coffre", Size = Vector3.new(5.8, 0.9, 3), Material = paint, Color = color, Reflectance = 0.16 }, CFrame.new(0, 1.1, 5.9))
	attach({ Name = "Pare-brise", Size = Vector3.new(5.4, 2.4, 0.2), Material = Enum.Material.Glass, Transparency = 0.55, Reflectance = 0.2, Color = Color3.fromRGB(150, 180, 190) }, CFrame.new(0, 2.2, -2.2) * CFrame.Angles(0.45, 0, 0))
	for _, side in { -1, 1 } do
		attach({ Name = "Pare-choc", Size = Vector3.new(6.3, 0.6, 0.6), Material = chrome, Color = silver, Reflectance = 0.45 }, CFrame.new(0, -0.3, side * 7.7))
		attach({ Name = "Porte", Size = Vector3.new(0.3, 1.2, 6.6), Material = paint, Color = color, Reflectance = 0.16 }, CFrame.new(side * 2.85, 1.2, 1))
		local lamp = attach({ Name = "Phare", Size = Vector3.new(1.1, 0.7, 0.3), Material = Enum.Material.Neon, Color = Color3.fromRGB(255, 240, 205) }, CFrame.new(side * 2.1, 1, -7.5))
		make("SpotLight", { Face = Enum.NormalId.Front, Range = 60, Angle = 48, Brightness = 5, Shadows = true, Color = Color3.fromRGB(255, 235, 200) }, lamp)
		attach({ Name = "Feu", Size = Vector3.new(1.3, 0.5, 0.2), Material = Enum.Material.Neon, Color = Color3.fromRGB(190, 25, 20) }, CFrame.new(side * 2.1, 1, 7.45))
	end

	local seat = make("VehicleSeat", {
		Name = "Siege", Size = Vector3.new(2, 0.6, 2), CFrame = origin * CFrame.new(0, 1, 1.2), Massless = true,
		Material = Enum.Material.Fabric, Color = Color3.fromRGB(45, 38, 36), HeadsUpDisplay = false,
	}, model)
	make("WeldConstraint", { Part0 = chassis, Part1 = seat }, seat)

	local motors = {}
	for _, side in { -1, 1 } do
		for _, axle in { -4.8, 4.8 } do
			local offset = Vector3.new(side * 3.8, -0.7, axle)
			local wheel = part({
				Name = "Roue", Anchored = false, Shape = Enum.PartType.Cylinder, Size = Vector3.new(1.4, 3.6, 3.6),
				CFrame = origin * CFrame.new(offset), Material = Enum.Material.Rubber, Color = Color3.fromRGB(28, 28, 30),
				CustomPhysicalProperties = PhysicalProperties.new(0.7, 0.45, 0, 1, 1),
			}, model)
			local hub = part({
				Name = "Jante", Anchored = false, Massless = true, CanCollide = false, Shape = Enum.PartType.Cylinder,
				Size = Vector3.new(1.5, 2, 2), CFrame = wheel.CFrame, Material = chrome, Color = silver, Reflectance = 0.45,
			}, model)
			make("WeldConstraint", { Part0 = wheel, Part1 = hub }, hub)
			local a0 = make("Attachment", { Position = offset }, chassis)
			local a1 = make("Attachment", {}, wheel)
			table.insert(motors, make("HingeConstraint", {
				Attachment0 = a0, Attachment1 = a1, ActuatorType = Enum.ActuatorType.Motor,
				AngularVelocity = 0, MotorMaxTorque = 1e6, MotorMaxAcceleration = 500,
			}, wheel))
			make("NoCollisionConstraint", { Part0 = wheel, Part1 = chassis }, wheel)
		end
	end

	-- Pilotées par le client du conducteur (Driving.luau)
	local center = make("Attachment", { Name = "Centre" }, chassis)
	make("VectorForce", { Name = "Poussee", Attachment0 = center, ApplyAtCenterOfMass = true, Force = Vector3.zero, RelativeTo = Enum.ActuatorRelativeTo.Attachment0 }, chassis)
	make("Torque", { Name = "Direction", Attachment0 = center, Torque = Vector3.zero, RelativeTo = Enum.ActuatorRelativeTo.Attachment0 }, chassis)
	model.Parent = parent

	-- Frein à main quand personne ne conduit
	seat:GetPropertyChangedSignal("Occupant"):Connect(function()
		for _, motor in motors do
			motor.MotorMaxTorque = if seat.Occupant then 0 else 1e6
		end
	end)

	-- Remise sur la route si la voiture est retournée ou perdue
	task.spawn(function()
		local badTime = 0
		while model.Parent and chassis.Parent do
			task.wait(1)
			local lost = chassis.CFrame.UpVector.Y < 0.3 or chassis.Position.Y < -12
			badTime = if lost then badTime + 1 else 0
			if badTime >= 4 then
				badTime = 0
				if seat.Occupant then
					seat.Occupant.Sit = false
					task.wait(0.3)
				end
				model:PivotTo(origin)
				chassis.AssemblyLinearVelocity = Vector3.zero
				chassis.AssemblyAngularVelocity = Vector3.zero
			end
		end
	end)
end

function World.spawnPoint(): Vector3
	return freeSpot(20, 100) + Vector3.new(0, 5, 0)
end

function World.build(): Folder
	local existing = workspace:FindFirstChild("Map")
	if existing then
		return existing :: Folder
	end
	buildTerrain()

	local map = Instance.new("Folder")
	map.Name = "Map"
	local destructible = make("Folder", { Name = "Destructible" }, map)
	local scenery = make("Folder", { Name = "Decor" }, map)
	local grass = make("Folder", { Name = "Herbes" }, map)

	for _ = 1, 34 do
		tree(freeSpot(38, 125), destructible)
	end
	for _ = 1, 40 do
		tree(freeSpot(170, 205), destructible)
	end
	-- Arbres au bord de l'eau, pour les reflets
	for i = 1, 12 do
		local a = i * math.pi / 6 + rng:NextNumber(-0.15, 0.15)
		local d = rng:NextNumber(1.3, 1.45)
		tree(ground(Landscape.Lagoon.X + math.cos(a) * Landscape.LagoonRadius.X * d, Landscape.Lagoon.Z + math.sin(a) * Landscape.LagoonRadius.Y * d), destructible)
	end
	for _ = 1, 42 do
		rock(freeSpot(30, 210), scenery)
	end
	for _ = 1, 10 do
		ruin(freeSpot(25, 110), destructible)
	end
	for _ = 1, 170 do
		tuft(freeSpot(12, 130), grass)
	end

	-- Bord de route : bornes et touffes d'herbe, qui filent quand on roule
	for i = 0, 119 do
		local a = i / 120 * math.pi * 2
		local side = if i % 2 == 0 then 1 else -1
		local r = Landscape.RoadRadius + side * (Landscape.RoadHalfWidth + 2 + rng:NextNumber(0, 2.5))
		tuft(ground(math.cos(a) * r, math.sin(a) * r), grass)
		if i % 4 < 2 then
			local b = Landscape.RoadRadius + side * (Landscape.RoadHalfWidth + 1.2)
			part({
				Name = "Borne", Size = Vector3.new(0.5, 3, 0.5), CanCollide = false,
				Position = ground(math.cos(a) * b, math.sin(a) * b) + Vector3.new(0, 0.9, 0),
				Material = Enum.Material.Concrete, Color = Color3.fromRGB(226, 218, 200),
			}, scenery)
		end
	end

	-- Marquage au sol, posé sur le relief
	for i = 0, 71 do
		if i % 2 == 0 then
			local a = i / 72 * math.pi * 2
			local p = ground(math.cos(a) * Landscape.RoadRadius, math.sin(a) * Landscape.RoadRadius)
			local up = Landscape.normal(p.X, p.Z)
			local forward = Vector3.new(-math.sin(a), 0, math.cos(a))
			local right = forward:Cross(up).Unit
			part({
				Name = "Marquage", Size = Vector3.new(0.6, 0.3, 7), CanCollide = false, CastShadow = false,
				CFrame = CFrame.fromMatrix(p + up * 0.15, right, up),
				Material = Enum.Material.Concrete, Color = Color3.fromRGB(214, 206, 186),
			}, scenery)
		end
	end

	-- Lagune : surface semi-transparente, fond invisible où l'on patauge
	local radius = Landscape.LagoonRadius
	part({
		Name = "Lagune", Size = Vector3.new(radius.X * 2 + 6, 0.2, radius.Y * 2 + 6), CanCollide = false, CanQuery = false, CastShadow = false,
		Position = Landscape.Lagoon + Vector3.new(0, Landscape.WaterLevel - 0.1, 0),
		Material = Enum.Material.SmoothPlastic, Color = Color3.fromRGB(34, 78, 88), Transparency = 0.42, Reflectance = 0.28,
	}, map)
	part({
		Name = "FondLagune", Size = Vector3.new(radius.X * 2 + 10, 2, radius.Y * 2 + 10), Transparency = 1, CastShadow = false,
		Position = Landscape.Lagoon + Vector3.new(0, Landscape.WaterLevel - 2.3, 0),
	}, map)

	-- Murs invisibles
	for i = 0, 3 do
		part({
			Name = "Limite", Size = Vector3.new(490, 400, 4), Transparency = 1, CastShadow = false,
			CFrame = CFrame.Angles(0, i * math.pi / 2, 0) * CFrame.new(0, 150, 243),
		}, map)
	end

	for i = 1, 6 do
		local a = i * math.pi / 3
		local p = ground(math.cos(a) * 24 - 20, math.sin(a) * 24 + 20)
		make("SpawnLocation", {
			Anchored = true, Size = Vector3.new(6, 1, 6), Position = p, Duration = 3, Neutral = true,
			Material = Enum.Material.Slate, Color = Color3.fromRGB(120, 112, 104),
		}, map)
	end

	local vehicles = make("Folder", { Name = "Vehicules" }, map)
	car(math.rad(140), Color3.fromRGB(150, 22, 26), vehicles)
	car(math.rad(250), Color3.fromRGB(24, 62, 112), vehicles)
	car(math.rad(20), Color3.fromRGB(206, 160, 52), vehicles)
	map.Parent = workspace
	return map
end

-- Casse les décors proches, puis les répare
function World.shatter(position: Vector3, radius: number): number
	local map = workspace:FindFirstChild("Map")
	local folder = map and map:FindFirstChild("Destructible")
	if not folder then
		return 0
	end
	local count = 0
	for _, model in folder:GetChildren() do
		local first = model:FindFirstChildWhichIsA("BasePart")
		if first and not model:GetAttribute("Broken") then
			local offset = model:GetPivot().Position - position
			if Vector3.new(offset.X, 0, offset.Z).Magnitude <= radius then
				count += 1
				model:SetAttribute("Broken", true)
				local saved: { [BasePart]: boolean } = {}
				for _, p in model:GetDescendants() do
					if p:IsA("BasePart") then
						saved[p] = p.CanCollide
						p.Transparency = 1
						p.CanCollide = false
						p.CanQuery = false
					end
				end
				task.delay(25, function()
					for p, collide in saved do
						p.Transparency = 0
						p.CanCollide = collide
						p.CanQuery = true
					end
					model:SetAttribute("Broken", nil)
				end)
			end
		end
	end
	return count
end

return World
