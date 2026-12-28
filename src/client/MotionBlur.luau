-- Flou de mouvement : Roblox ne donne pas accès aux images déjà rendues, on fait donc la moyenne
-- sur la géométrie. Chaque objet du bord de route est dessiné à plusieurs instants de la pose,
-- en transparence. La voiture, immobile par rapport à la caméra, reste nette.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Landscape = require(Shared:WaitForChild("Landscape"))

local MotionBlur = {}
local SHUTTER = 1 / 24 -- durée de pose, en secondes
local INSTANTS = 5 -- instants par image, l'objet d'origine compris
local MAX_OBJECTS, RANGE, MIN_SPEED = 45, 60, 25
local HIDDEN = CFrame.new(0, -5000, 0)

function MotionBlur.start()
	local map = workspace:WaitForChild("Map", 60)
	if not map or not Config.Graphics.MotionBlur then
		return
	end
	local sources: { BasePart } = {}
	for _, group in { map:WaitForChild("Decor"), map:WaitForChild("Herbes") } do
		for _, p in group:GetChildren() do
			if p:IsA("BasePart") and Landscape.roadDistance(p.Position.X, p.Position.Z) < Landscape.RoadHalfWidth + 6 then
				table.insert(sources, p)
			end
		end
	end

	local folder = Instance.new("Folder")
	folder.Name = "FlouMouvement"
	folder.Parent = workspace
	local ghosts: { BasePart } = {}
	for i = 1, MAX_OBJECTS * (INSTANTS - 1) do
		local g = Instance.new("Part")
		g.Anchored, g.CanCollide, g.CanQuery, g.CanTouch, g.CastShadow = true, false, false, false, false
		g.CFrame = HIDDEN
		g.Parent = folder
		ghosts[i] = g
	end

	local active: { BasePart } = {}
	local sinceSearch = 1
	local frames = table.create(#ghosts, HIDDEN)

	local function release()
		for _, p in active do
			p.LocalTransparencyModifier = 0
		end
		table.clear(active)
	end

	RunService.PreRender:Connect(function(dt)
		local camera = workspace.CurrentCamera
		local character = Players.LocalPlayer.Character
		local humanoid = character and character:FindFirstChildOfClass("Humanoid")
		local seat = humanoid and humanoid.SeatPart
		local velocity = if seat then seat.AssemblyLinearVelocity else Vector3.zero
		if not camera or velocity.Magnitude < MIN_SPEED then
			if #active > 0 then
				release()
				table.clear(frames)
				for i = 1, #ghosts do
					frames[i] = HIDDEN
				end
				workspace:BulkMoveTo(ghosts, frames, Enum.BulkMoveMode.FireCFrameChanged)
			end
			sinceSearch = 1
			return
		end

		sinceSearch += dt
		if sinceSearch > 0.12 then
			sinceSearch = 0
			release()
			local eye, look = camera.CFrame.Position, camera.CFrame.LookVector
			local found: { { part: BasePart, distance: number } } = {}
			for _, p in sources do
				local offset = p.Position - eye
				if offset.Magnitude < RANGE and offset:Dot(look) > 0 then
					table.insert(found, { part = p, distance = offset.Magnitude })
				end
			end
			table.sort(found, function(a, b)
				return a.distance < b.distance
			end)
			for i = 1, math.min(#found, MAX_OBJECTS) do
				local p = found[i].part
				active[i] = p
				for k = 1, INSTANTS - 1 do
					local g = ghosts[(i - 1) * (INSTANTS - 1) + k]
					g.Size, g.Material = p.Size, p.Material
				end
			end
		end

		-- Le flou grandit avec la vitesse ; la somme des copies garde l'opacité de l'objet
		local amount = math.clamp((velocity.Magnitude - MIN_SPEED) / 30, 0, 1)
		local transparency = amount * 0.62
		local trail = velocity * SHUTTER * amount
		for i = 1, MAX_OBJECTS do
			local p = active[i]
			if p then
				p.LocalTransparencyModifier = transparency
			end
			for k = 1, INSTANTS - 1 do
				local index = (i - 1) * (INSTANTS - 1) + k
				if p then
					-- instants répartis de part et d'autre de l'instant présent
					local instant = if k <= (INSTANTS - 1) / 2 then -k else k - (INSTANTS - 1) / 2
					frames[index] = p.CFrame + trail * (instant / (INSTANTS - 1))
					ghosts[index].Transparency = transparency
					ghosts[index].Color = p.Color
				else
					frames[index] = HIDDEN
				end
			end
		end
		workspace:BulkMoveTo(ghosts, frames, Enum.BulkMoveMode.FireCFrameChanged)
	end)
end

return MotionBlur
