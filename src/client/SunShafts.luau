-- Lumière volumétrique du soleil : des rayons parallèles dans la brume,
-- arrêtés par le premier arbre, rocher ou relief rencontré.
local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Landscape = require(Shared:WaitForChild("Landscape"))

local SunShafts = {}
local COUNT, CELL, BEFORE, AFTER = 28, 17, 60, 45

function SunShafts.start()
	local map = workspace:WaitForChild("Map", 60)
	if not map or not Config.Graphics.SunShafts then
		return
	end
	local holder = Instance.new("Part")
	holder.Name = "RayonsSoleil"
	holder.Anchored, holder.CanCollide, holder.CanQuery, holder.CanTouch, holder.Transparency = true, false, false, false, 1
	holder.Size = Vector3.one
	holder.Parent = workspace

	local shafts = {}
	for i = 1, COUNT do
		local a, b = Instance.new("Attachment"), Instance.new("Attachment")
		a.Parent, b.Parent = holder, holder
		local beam = Instance.new("Beam")
		beam.Attachment0, beam.Attachment1 = a, b
		beam.FaceCamera, beam.Segments = true, 6
		beam.LightEmission, beam.LightInfluence = 1, 0
		beam.Color = ColorSequence.new(Color3.fromRGB(255, 200, 128))
		beam.Enabled = false
		beam.Parent = holder
		shafts[i] = { a = a, b = b, beam = beam }
	end

	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { workspace.Terrain, map:WaitForChild("Destructible"), map:WaitForChild("Decor") }

	while true do
		local camera = workspace.CurrentCamera
		if camera then
			local sun = Lighting:GetSunDirection()
			local eye, look = camera.CFrame.Position, camera.CFrame.LookVector
			-- la brume diffuse surtout vers l'avant : rayons bien visibles face au soleil
			local facing = math.clamp(look:Dot(sun) * 0.5 + 0.5, 0, 1) ^ 2
			local focus = eye + Vector3.new(look.X, 0, look.Z) * 38
			local cx, cz = math.round(focus.X / CELL), math.round(focus.Z / CELL)
			for i, shaft in shafts do
				-- grille fixe dans le monde : les rayons ne suivent pas la caméra
				local gx, gz = cx + (i - 1) % 7 - 3, cz + (i - 1) // 7 - 1
				local random = Random.new(gx * 7919 + gz * 104729)
				local x, z = gx * CELL + random:NextNumber(-7, 7), gz * CELL + random:NextNumber(-7, 7)
				local point = Vector3.new(x, Landscape.height(x, z) + random:NextNumber(3, 13), z)
				local from = point + sun * BEFORE
				local visible = facing > 0.04 and sun.Y > 0.02 and workspace:Raycast(from, sun * 130, params) == nil
				if visible then
					local hit = workspace:Raycast(from, -sun * (BEFORE + AFTER), params)
					local to = if hit then hit.Position else point - sun * AFTER
					local length = (to - from).Magnitude
					visible = length > 12
					shaft.a.WorldPosition, shaft.b.WorldPosition = from, to
					shaft.beam.Width0, shaft.beam.Width1 = random:NextNumber(3, 6), random:NextNumber(2, 4)
					local density = 1 - 0.13 * facing * math.clamp(1 - (point - eye).Magnitude / 110, 0, 1)
					shaft.beam.Transparency = NumberSequence.new({
						NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(0.35, density),
						-- coupure franche sur un obstacle, fondu sinon
						NumberSequenceKeypoint.new(0.9, density), NumberSequenceKeypoint.new(1, if hit then density else 1),
					})
				end
				shaft.beam.Enabled = visible
			end
		end
		task.wait(0.15)
	end
end

return SunShafts
