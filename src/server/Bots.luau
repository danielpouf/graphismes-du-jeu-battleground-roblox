-- Bots : version combat de ton script de NPC (détection, chemin, attaque).
local PathfindingService = game:GetService("PathfindingService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Combat = require(script.Parent:WaitForChild("Combat"))
local Skills = require(script.Parent:WaitForChild("Skills"))
local World = require(script.Parent:WaitForChild("World"))

local Bots = {}

local DETECTION_RANGE = 110
local ATTACK_RANGE = 6
local NAMES = { "Bot Rex", "Bot Nova", "Bot Zéphyr", "Bot Titan", "Bot Orion", "Bot Lynx" }

local function createModel(index: number): Model?
	local description = Instance.new("HumanoidDescription")
	local skin = Color3.fromHSV((index * 0.17) % 1, 0.35, 0.75)
	local shirt = Color3.fromHSV((index * 0.23) % 1, 0.6, 0.45)
	description.HeadColor, description.LeftArmColor, description.RightArmColor = skin, skin, skin
	description.TorsoColor, description.LeftLegColor, description.RightLegColor = shirt, Color3.fromRGB(40, 42, 52), Color3.fromRGB(40, 42, 52)
	local ok, model = pcall(function()
		return Players:CreateHumanoidModelFromDescriptionAsync(description, Enum.HumanoidRigType.R15)
	end)
	if not ok then
		warn("Création du bot impossible :", model)
		return nil
	end
	return model
end

local function nearest(f: Combat.Fighter): (Combat.Fighter?, number)
	local best, bestDistance = nil, DETECTION_RANGE
	for _, other in Combat.all() do
		if other ~= f and Combat.isAlive(other) and not other.model:FindFirstChildOfClass("ForceField") then
			local distance = (other.root.Position - f.root.Position).Magnitude
			-- les bots préfèrent les joueurs
			if not other.player then
				distance *= 1.6
			end
			if distance < bestDistance then
				best, bestDistance = other, distance
			end
		end
	end
	return best, if best then (best.root.Position - f.root.Position).Magnitude else 0
end

local function think(f: Combat.Fighter)
	local path = PathfindingService:CreatePath({ AgentRadius = 2, AgentHeight = 5, AgentCanJump = true })
	local waypoints: { PathWaypoint } = {}
	local index, lastPath, nextSkill = 1, 0, os.clock() + math.random(3, 6)
	local wander = World.spawnPoint()

	local function walk(destination: Vector3)
		if os.clock() - lastPath > 0.8 then
			lastPath = os.clock()
			local ok = pcall(function()
				path:ComputeAsync(f.root.Position, destination)
			end)
			waypoints = if ok and path.Status == Enum.PathStatus.Success then path:GetWaypoints() else {}
			index = 2
		end
		while waypoints[index] do
			local offset = waypoints[index].Position - f.root.Position
			if Vector3.new(offset.X, 0, offset.Z).Magnitude > 3 then
				break
			end
			index += 1
		end
		local waypoint = waypoints[index]
		if waypoint and waypoint.Action == Enum.PathWaypointAction.Jump then
			f.humanoid.Jump = true
		end
		f.humanoid:MoveTo(if waypoint then waypoint.Position else destination)
	end

	while Combat.isAlive(f) do
		local target, distance = nearest(f)
		if f.blocking and math.random() < 0.25 then
			Combat.block(f, false)
		end
		if not target then
			if (f.root.Position - wander).Magnitude < 12 or math.random() < 0.01 then
				wander = World.spawnPoint()
			end
			walk(wander)
		elseif distance > ATTACK_RANGE then
			walk(target.root.Position)
			if distance < 22 and os.clock() > nextSkill and Combat.canAct(f) then
				nextSkill = os.clock() + math.random(4, 8)
				f.root.CFrame = CFrame.lookAt(f.root.Position, Vector3.new(target.root.Position.X, f.root.Position.Y, target.root.Position.Z))
				Skills.use(f, if f.ult >= 100 then "Ult" else tostring(math.random(1, 4)))
			end
		else
			f.humanoid:MoveTo(f.root.Position)
			if Combat.canAct(f) then
				local look = Vector3.new(target.root.Position.X, f.root.Position.Y, target.root.Position.Z)
				if (look - f.root.Position).Magnitude > 0.5 then
					f.root.CFrame = CFrame.lookAt(f.root.Position, look)
				end
				if math.random() < 0.08 then
					Combat.block(f, true)
				elseif math.random() < 0.6 then -- pas parfaits, pour rester battables
					Combat.attack(f)
				end
			end
		end
		task.wait(0.12)
	end
end

local function run(index: number)
	while true do
		local model = createModel(index)
		if not model then
			return
		end
		model.Name = NAMES[(index - 1) % #NAMES + 1]
		model:SetAttribute("Bot", true)
		model:PivotTo(CFrame.new(World.spawnPoint()))
		model.Parent = workspace
		local class = Config.ClassOrder[(index - 1) % #Config.ClassOrder + 1]
		local f = Combat.register(model, class)
		if f then
			f.humanoid.DisplayName = model.Name
			f.root:SetNetworkOwner(nil)
			f.humanoid:SetStateEnabled(Enum.HumanoidStateType.Seated, false) -- ne s'assoit pas dans les voitures
			think(f)
		end
		task.wait(Config.RespawnTime)
		model:Destroy()
	end
end

function Bots.start()
	for i = 1, Config.BotCount do
		task.spawn(run, i)
	end
end

return Bots
