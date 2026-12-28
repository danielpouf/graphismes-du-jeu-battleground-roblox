local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

Players.CharacterAutoLoads = false -- personne n'apparaît avant que la carte soit prête
Players.RespawnTime = 4

local Action = Instance.new("RemoteEvent")
Action.Name = "Action"
Action.Parent = ReplicatedStorage

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Combat = require(script.Parent:WaitForChild("Combat"))
local Skills = require(script.Parent:WaitForChild("Skills"))
local Bots = require(script.Parent:WaitForChild("Bots"))
local World = require(script.Parent:WaitForChild("World"))

local ready = false

local function spawnCharacter(player: Player)
	if player.Parent then
		player:LoadCharacterAsync()
	end
end

local function onPlayer(player: Player)
	if player:FindFirstChild("leaderstats") then
		return
	end
	local stats = Instance.new("Folder")
	stats.Name = "leaderstats"
	for _, name in { "Kills", "Morts" } do
		local value = Instance.new("IntValue")
		value.Name = name
		value.Parent = stats
	end
	stats.Parent = player
	player:SetAttribute("Class", Config.ClassOrder[1])

	player.CharacterAdded:Connect(function(character)
		local f = Combat.register(character, player:GetAttribute("Class") :: string)
		if not f then
			return
		end
		f.humanoid.Died:Once(function()
			(stats:FindFirstChild("Morts") :: IntValue).Value += 1
			task.wait(Config.RespawnTime)
			spawnCharacter(player)
		end)
	end)
	if ready then
		spawnCharacter(player)
	end
end

Action.OnServerEvent:Connect(function(player, action, argument)
	if type(action) ~= "string" then
		return
	end
	local f = Combat.get(player.Character)
	if action == "Class" then
		if type(argument) == "string" and Config.Classes[argument] then
			player:SetAttribute("Class", argument) -- appliqué au plus tard à la prochaine apparition
			if f and Combat.now() - f.lastHurt > 6 and Combat.canAct(f) then
				Combat.setClass(f, argument)
			end
		end
		return
	end
	if not f then
		return
	end
	if action == "Attack" then
		Combat.attack(f)
	elseif action == "Block" then
		Combat.block(f, argument == true)
	elseif action == "Dash" then
		Combat.dash(f)
	elseif action == "Skill" and type(argument) == "string" then
		Skills.use(f, argument)
	end
end)

Players.PlayerAdded:Connect(onPlayer)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayer, player)
end

World.build()
ready = true
for _, player in Players:GetPlayers() do
	task.spawn(spawnCharacter, player)
end
Bots.start()
