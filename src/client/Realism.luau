-- Remplace les blocs simples par des maillages et des matières calculés sur place :
-- relief, rugosité et occlusion. Rien n'est à publier ni à télécharger.
-- Si l'appareil ou l'expérience n'y a pas accès, les blocs d'origine restent affichés.
local AssetService = game:GetService("AssetService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Landscape = require(Shared:WaitForChild("Landscape"))
local Shapes = require(script.Parent:WaitForChild("Shapes"))
local Textures = require(script.Parent:WaitForChild("Textures"))

local Realism = {}
Realism.finished = false

type Template = { part: MeshPart, center: Vector3, key: string }
local templates: { [string]: Template } = {}
local surfaces: { [string]: SurfaceAppearance } = {}
local twins: { [Instance]: string } = {} -- maillage affiché -> clé du modèle renversé

local folder = Instance.new("Folder")
folder.Name = "Realisme"

local function image(data: buffer, size: number): Content
	local editable = AssetService:CreateEditableImage({ Size = Vector2.new(size, size) })
	assert(editable, "mémoire d'images épuisée")
	editable:WritePixelsBuffer(Vector2.zero, Vector2.new(size, size), data)
	return Content.fromObject(editable)
end

local function surface(name: string, size: number): SurfaceAppearance
	local maps = Textures.bake(name, size)
	local contents: { [string]: Content } = {}
	for key, data in { ColorMap = maps.Color, NormalMap = maps.Normal, RoughnessMap = maps.Roughness, MetalnessMap = maps.Metalness } :: { [string]: buffer? } do
		if data then
			contents[key] = image(data, maps.Size)
		end
	end
	local result = AssetService:CreateSurfaceAppearanceAsync(contents)
	surfaces[name] = result
	return result
end

local function build(shape: Shapes.Shape): MeshPart
	local mesh = AssetService:CreateEditableMesh()
	assert(mesh, "mémoire de maillages épuisée")
	local v, n, uv, c = {}, {}, {}, {}
	for i, p in shape.v do
		v[i] = mesh:AddVertex(p)
		n[i] = mesh:AddNormal(shape.n[i])
		uv[i] = mesh:AddUV(shape.uv[i])
		local ao = shape.ao[i]
		c[i] = mesh:AddColor(Color3.new(ao, ao, math.min(1, ao * 1.06)), 1) -- creux légèrement bleutés
	end
	for _, t in shape.t do
		local face = mesh:AddTriangle(v[t[1]], v[t[2]], v[t[3]])
		mesh:SetFaceNormals(face, { n[t[1]], n[t[2]], n[t[3]] })
		mesh:SetFaceUVs(face, { uv[t[1]], uv[t[2]], uv[t[3]] })
		mesh:SetFaceColors(face, { c[t[1]], c[t[2]], c[t[3]] })
	end
	local part = AssetService:CreateMeshPartAsync(Content.fromObject(mesh), { CollisionFidelity = Enum.CollisionFidelity.Box })
	part.Size = shape.size
	part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch, part.Massless = true, false, false, false, true
	part.Color = Color3.new(1, 1, 1)
	return part
end

-- Prépare un maillage et, si mirrored, son double renversé pour la lagune
local function template(key: string, shape: Shapes.Shape, material: string, alpha: boolean, mirrored: boolean)
	for _, side in if mirrored then { "", "_reflet" } else { "" } do
		local s = if side == "" then shape else Shapes.flipped(shape)
		local part = build(s)
		part.Name = "Maillage"
		local appearance = surfaces[material]:Clone()
		appearance.AlphaMode = if alpha then Enum.AlphaMode.Transparency else Enum.AlphaMode.Overlay
		appearance.Parent = part
		templates[key .. side] = { part = part, center = s.center, key = key }
	end
	task.wait()
end

local function place(key: string, origin: CFrame, scale: Vector3, tint: Color3, parent: Instance): MeshPart
	local source = templates[key]
	local part = source.part:Clone()
	part.Size = source.part.Size * scale
	part.CFrame = origin * CFrame.new(source.center * scale)
	local appearance = part:FindFirstChildOfClass("SurfaceAppearance")
	if appearance then
		appearance.Color = tint
	end
	if templates[key .. "_reflet"] then
		twins[part] = key .. "_reflet"
	end
	part.Parent = parent
	return part
end

-- Double renversé d'un maillage affiché (utilisé par Reflection)
function Realism.twin(source: Instance): MeshPart?
	local key = twins[source]
	if not key then
		return nil
	end
	local part = templates[key].part:Clone()
	part.Size = (source :: MeshPart).Size
	local from, to = source:FindFirstChildOfClass("SurfaceAppearance"), part:FindFirstChildOfClass("SurfaceAppearance")
	if from and to then
		to.Color = from.Color
	end
	return part
end

function Realism.reflects(source: Instance): boolean
	return twins[source] ~= nil
end

-- Cache un bloc du serveur, seulement sur cet écran ; il garde ses collisions
local function hide(part: BasePart)
	part.LocalTransparencyModifier = 1
	part.CastShadow = false
	part:SetAttribute("Masque", true)
end

local ground = RaycastParams.new()
ground.FilterType = Enum.RaycastFilterType.Include
ground.FilterDescendantsInstances = { workspace.Terrain }

-- Sol réellement affiché : le relief lissé par Roblox s'écarte un peu de Landscape.height
local function sampler(x: number, z: number): (Vector3, Vector3)
	local h = Landscape.height(x, z)
	local result = workspace:Raycast(Vector3.new(x, h + 14, z), Vector3.new(0, -28, 0), ground)
	if result then
		return result.Position, result.Normal
	end
	return Vector3.new(x, h, z), Landscape.normal(x, z)
end

local WHITE = Color3.new(1, 1, 1)

-- Une étape en échec n'empêche pas les suivantes
local function step(name: string, run: () -> ())
	local ok, message = pcall(run)
	if not ok then
		warn(`Rendu détaillé « {name} » indisponible, version simple conservée : {message}`)
	end
end

local function link(model: Instance, parts: { MeshPart })
	model:GetAttributeChangedSignal("Broken"):Connect(function()
		for _, p in parts do
			p.Transparency = if model:GetAttribute("Broken") then 1 else 0
		end
	end)
	for _, p in parts do
		p.Transparency = if model:GetAttribute("Broken") then 1 else 0
	end
end

local function trees(map: Instance)
	surface("Ecorce", 256)
	surface("Feuilles", 256)
	for i = 1, 3 do
		template("tronc" .. i, Shapes.trunk(i * 7), "Ecorce", false, true)
		template("houppier" .. i, Shapes.crown(i * 13), "Feuilles", true, true)
	end
	for i, model in map:WaitForChild("Destructible"):GetChildren() do
		local base, height = model:GetAttribute("Base") :: CFrame?, model:GetAttribute("Hauteur") :: number?
		if not base or not height then
			continue
		end
		local kind = i % 3 + 1
		local scale = height / 17
		local trunk = place("tronc" .. kind, base, Vector3.new(1, scale, 1), WHITE, folder)
		local leaves = place("houppier" .. kind, base * CFrame.new(0, height, 0), Vector3.one * (0.8 + scale * 0.3), model:GetAttribute("Teinte") or WHITE, folder)
		leaves.Name = "FeuillesDetail"
		link(model, { trunk, leaves })
		for _, p in model:GetChildren() do
			if p:IsA("BasePart") then
				hide(p)
			end
		end
	end
end

local function rocks(map: Instance)
	surface("Roche", 256)
	for i = 1, 4 do
		template("rocher" .. i, Shapes.rock(i * 3.3), "Roche", false, true)
	end
	local count = 0
	for _, model in map:WaitForChild("Decor"):GetChildren() do
		if model.Name == "Rocher" then
			for _, p in model:GetChildren() do
				if p:IsA("BasePart") then
					count += 1
					place("rocher" .. (count % 4 + 1), p.CFrame, p.Size * 1.35, WHITE, folder)
					hide(p)
				end
			end
		end
	end
end

local function road()
	surface("Bitume", 256)
	local pieces = 16
	for i = 1, pieces do
		local a, b = (i - 1) / pieces * math.pi * 2, i / pieces * math.pi * 2
		local shape = Shapes.road(a, b, Landscape.RoadRadius, Landscape.RoadHalfWidth, sampler)
		template("route" .. i, shape, "Bitume", false, false)
		local part = place("route" .. i, CFrame.identity, Vector3.one, WHITE, folder)
		part.CastShadow = false
	end
end

-- Ombres de contact sous les arbres, les rochers, les ruines et les voitures
local function occlusion(map: Instance)
	surface("Occlusion", 64)
	local cells: { [string]: { { number } } } = {}
	local function spot(p: Vector3, radius: number)
		local key = `{p.X // 128}_{p.Z // 128}`
		cells[key] = cells[key] or {}
		table.insert(cells[key], { p.X, p.Z, radius })
	end
	for _, model in map:WaitForChild("Destructible"):GetChildren() do
		local base = model:GetAttribute("Base") :: CFrame?
		if base then
			spot(base.Position, 8.5) -- sous le houppier
			spot(base.Position, 3.4) -- au pied du tronc
		else
			for _, p in model:GetChildren() do
				if p:IsA("BasePart") then
					spot(p.Position, 5)
				end
			end
		end
	end
	for _, model in map:WaitForChild("Decor"):GetChildren() do
		local first = model:FindFirstChildWhichIsA("BasePart")
		if model.Name == "Rocher" and first then
			spot((model :: Model):GetPivot().Position, first.Size.Magnitude * 0.75)
		end
	end
	for key, spots in cells do
		template("ombre" .. key, Shapes.occlusion(spots, sampler), "Occlusion", true, false)
		local part = place("ombre" .. key, CFrame.identity, Vector3.one, WHITE, folder)
		part.CastShadow = false
	end

	-- Sous chaque voiture : suit le sol et s'efface quand elle décolle
	template("ombreVoiture", Shapes.plane(1, 1), "Occlusion", true, false)
	local shadows: { [Model]: MeshPart } = {}
	RunService.PreRender:Connect(function()
		for _, model in map:WaitForChild("Vehicules"):GetChildren() do
			local chassis = model:FindFirstChild("Chassis") :: BasePart?
			if not chassis or not model:IsA("Model") then
				continue
			end
			local shadow = shadows[model]
			if not shadow then
				shadow = place("ombreVoiture", CFrame.identity, Vector3.new(12, 1, 21), WHITE, folder)
				shadow.CastShadow = false
				shadows[model] = shadow
			end
			local hit = workspace:Raycast(chassis.Position, Vector3.new(0, -14, 0), ground)
			if hit then
				local up = hit.Normal
				local right = chassis.CFrame.LookVector:Cross(up)
				if right.Magnitude > 0.05 then
					shadow.CFrame = CFrame.fromMatrix(hit.Position + up * 0.5, right.Unit, up)
				end
				shadow.Transparency = math.clamp((hit.Distance - 3) / 9, 0, 1)
			else
				shadow.Transparency = 1
			end
		end
	end)
end

local function cars(map: Instance)
	for name, size in { Peinture = 8, Chrome = 8, Pneu = 128 } do
		surface(name, size)
	end
	template("carrosserie", Shapes.body(), "Peinture", false, true)
	template("aile", Shapes.fender(), "Peinture", false, true)
	template("barre", Shapes.bar(Vector3.one), "Chrome", false, true)
	template("pneu", Shapes.tire(), "Pneu", false, true)
	template("jante", Shapes.rim(), "Chrome", false, true)

	local function dress(model: Instance)
		local chassis = model:WaitForChild("Chassis", 10) :: BasePart?
		if not chassis then
			return
		end
		local function fix(key: string, to: BasePart, offset: CFrame, scale: Vector3, tint: Color3)
			local part = place(key, to.CFrame * offset, scale, tint, model)
			local weld = Instance.new("WeldConstraint")
			weld.Part0, weld.Part1 = to, part
			weld.Parent = part
			part.Anchored = false
		end
		local paint, silver = chassis.Color, Color3.fromRGB(225, 225, 230)
		fix("carrosserie", chassis, CFrame.identity, Vector3.one, paint)
		for _, p in model:GetChildren() do
			if not p:IsA("BasePart") then
				continue
			end
			if p.Name == "Roue" then
				fix("pneu", p, CFrame.identity, Vector3.one, WHITE)
				fix("jante", p, CFrame.identity, Vector3.one, silver)
				-- l'aile est fixée au châssis, elle ne tourne pas
				local at = chassis.CFrame:PointToObjectSpace(p.Position)
				fix("aile", chassis, CFrame.new(at.X, -0.7, at.Z), Vector3.one, paint)
				hide(p)
			elseif p.Name == "Pare-choc" then
				fix("barre", p, CFrame.identity, p.Size, silver)
				hide(p)
			elseif p.Name == "Capot" or p.Name == "Coffre" or p.Name == "Porte" or p.Name == "Jante" or p == chassis then
				hide(p)
			end
		end
	end
	local vehicles = map:WaitForChild("Vehicules")
	for _, model in vehicles:GetChildren() do
		dress(model)
	end
end

-- Surface de la lagune : quasi lisse, avec des vaguelettes en relief qui glissent
local function water(map: Instance)
	local original = map:WaitForChild("Lagune") :: BasePart
	surface("Eau", 256)
	local tile = 16
	template("eau", Shapes.plane(original.Size.X + tile, original.Size.Z + tile, tile), "Eau", true, false)
	local center = original.CFrame * CFrame.new(0, original.Size.Y / 2, 0)
	local part = place("eau", center, Vector3.one, WHITE, folder)
	part.Transparency = 0.45
	part.CastShadow = false
	hide(original)
	RunService.PreRender:Connect(function()
		-- glisser d'un carreau entier ramène au même dessin : aucun saut visible
		local t = os.clock()
		part.CFrame = center * CFrame.new((t * 0.9) % tile - tile / 2, 0, (t * 0.55) % tile - tile / 2)
	end)
end

function Realism.start()
	local map = workspace:WaitForChild("Map", 60)
	if map and Config.Graphics.DetailedMeshes then
		folder.Parent = workspace
		step("route", road)
		step("voitures", function() cars(map) end)
		step("arbres", function() trees(map) end)
		step("rochers", function() rocks(map) end)
		step("occlusion", function() occlusion(map) end)
		step("lagune", function() water(map) end)
	end
	Realism.finished = true
end

return Realism
