-- Compétences. Chaque "Kind" de Config correspond à une fonction ci-dessous.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Combat = require(script.Parent:WaitForChild("Combat"))
local World = require(script.Parent:WaitForChild("World"))

type Fighter = Combat.Fighter
type Skill = Config.Skill

local Skills = {}
local kinds: { [string]: { duration: number, run: (Fighter, Skill, number) -> () } } = {}

local function pose(f: Fighter, name: string)
	Combat.effect("Pose", { Model = f.model, Pose = name })
end

local function flat(v: Vector3): Vector3
	local h = Vector3.new(v.X, 0, v.Z)
	return if h.Magnitude > 0.01 then h.Unit else Vector3.zAxis
end

local function explode(f: Fighter, skill: Skill, center: Vector3)
	local radius = skill.Radius or 12
	Combat.effect("Shockwave", { Position = center, Radius = radius, Color = skill.Color })
	for _, target in Combat.inRadius(f, center, radius) do
		local away = flat(target.root.Position - center)
		Combat.hit(f, target, { damage = skill.Damage, knockdown = 1.6, guardBreak = skill.GuardBreak, push = away * 48 + Vector3.new(0, 42, 0), pushTime = 0.25 })
	end
	if skill.Breaks then
		World.shatter(center, radius)
	end
end

kinds.Rush = {
	duration = 0.65,
	run = function(f, skill, token)
		pose(f, "Charge")
		local look = flat(f.root.CFrame.LookVector)
		Combat.push(f, look * (skill.Speed or 90), 0.35)
		Combat.effect("Trail", { Model = f.model, Color = skill.Color, Time = 0.4 })
		local start = Combat.now()
		while Combat.now() - start < 0.45 and Combat.stillActing(f, token) do
			local targets = Combat.inBox(f, Vector3.new(6, 7, 7))
			if #targets > 0 then
				Combat.push(f, Vector3.zero, 0.1)
				pose(f, "PunchR")
				for _, target in targets do
					Combat.hit(f, target, { damage = skill.Damage, knockdown = 1.3, push = look * 65 + Vector3.new(0, 20, 0), pushTime = 0.22 })
				end
				return
			end
			task.wait(0.04)
		end
	end,
}

kinds.Barrage = {
	duration = 1.25,
	run = function(f, skill, token)
		local hits = skill.Hits or 8
		for i = 1, hits do
			if not Combat.stillActing(f, token) then
				return
			end
			pose(f, if i % 2 == 0 then "PunchL" else "PunchR")
			local look = f.root.CFrame.LookVector
			Combat.effect("Slash", { CFrame = f.root.CFrame * CFrame.new(0, 0, -(skill.Range or 8) / 2), Color = skill.Color })
			for _, target in Combat.inBox(f, Vector3.new(7, 7, skill.Range or 8)) do
				local last = i == hits
				Combat.hit(f, target, {
					damage = skill.Damage, stun = 0.4, knockdown = if last then 1.2 else nil,
					push = if last then look * 45 + Vector3.new(0, 18, 0) else look * 3, pushTime = if last then 0.2 else 0.08,
				})
			end
			task.wait(0.14)
		end
	end,
}

kinds.Uppercut = {
	duration = 0.6,
	run = function(f, skill, token)
		pose(f, "Uppercut")
		task.wait(0.18)
		if not Combat.stillActing(f, token) then
			return
		end
		Combat.effect("Slash", { CFrame = f.root.CFrame * CFrame.new(0, 2, -3), Color = skill.Color })
		for _, target in Combat.inBox(f, Vector3.new(7, 9, 8)) do
			Combat.hit(f, target, { damage = skill.Damage, knockdown = 1.5, push = Vector3.new(0, 72, 0) + f.root.CFrame.LookVector * 8, pushTime = 0.24 })
		end
	end,
}

kinds.Slam = {
	duration = 1,
	run = function(f, skill, token)
		pose(f, "Raise")
		Combat.push(f, Vector3.new(0, 45, 0), 0.22)
		task.wait(0.4)
		if not Combat.stillActing(f, token) then
			return
		end
		Combat.push(f, Vector3.new(0, -90, 0), 0.2)
		task.wait(0.2)
		if Combat.stillActing(f, token) then
			pose(f, "Slam")
			explode(f, skill, f.root.Position - Vector3.new(0, 2.5, 0))
		end
	end,
}

kinds.Projectile = {
	duration = 0.45,
	run = function(f, skill, token)
		pose(f, "PunchR")
		task.wait(0.12)
		if not Combat.stillActing(f, token) then
			return
		end
		local range, speed = skill.Range or 80, skill.Speed or 120
		local position = f.root.Position + f.root.CFrame.LookVector * 2
		local direction = f.root.CFrame.LookVector
		local params = RaycastParams.new()
		local ignored: { Instance } = {}
		for model in Combat.all() do
			table.insert(ignored, model)
		end
		params.FilterDescendantsInstances = ignored
		local wall = workspace:Raycast(position, direction * range, params)
		if wall then
			range = wall.Distance
		end
		Combat.effect("Projectile", { Position = position, Direction = direction, Range = range, Speed = speed, Color = skill.Color })
		local travelled = 0
		while travelled < range do
			travelled += speed * task.wait()
			local at = position + direction * math.min(travelled, range)
			for _, target in Combat.inRadius(f, at, 4.5) do
				Combat.hit(f, target, { damage = skill.Damage, stun = 0.7, push = direction * 30 + Vector3.new(0, 8, 0), pushTime = 0.15 })
				Combat.effect("Shockwave", { Position = at, Radius = 5, Color = skill.Color })
				return
			end
		end
	end,
}

kinds.Vortex = {
	duration = 0.9,
	run = function(f, skill, token)
		pose(f, "Raise")
		local radius = skill.Radius or 18
		Combat.effect("Vortex", { Model = f.model, Radius = radius, Color = skill.Color, Time = 0.7 })
		for i = 1, 5 do
			if not Combat.stillActing(f, token) then
				return
			end
			for _, target in Combat.inRadius(f, f.root.Position, radius) do
				local offset = f.root.Position - target.root.Position
				local pull = if offset.Magnitude > 5 then flat(offset) * 45 else Vector3.zero
				Combat.hit(f, target, { damage = skill.Damage / 5, stun = if i == 5 then 0.9 else 0.3, push = pull, pushTime = 0.12 })
			end
			task.wait(0.14)
		end
	end,
}

kinds.Meteor = {
	duration = 1.7,
	run = function(f, skill, token)
		f.immuneUntil = Combat.now() + 1.5
		pose(f, "Raise")
		Combat.effect("Trail", { Model = f.model, Color = skill.Color, Time = 1.4 })
		Combat.push(f, Vector3.new(0, 95, 0), 0.4)
		task.wait(0.75)
		if not Combat.stillActing(f, token) then
			return
		end
		Combat.push(f, Vector3.new(0, -150, 0) + flat(f.root.CFrame.LookVector) * 55, 0.55)
		local start = Combat.now()
		repeat
			task.wait(0.03)
		until Combat.now() - start > 0.6 or (Combat.now() - start > 0.1 and f.humanoid.FloorMaterial ~= Enum.Material.Air)
		if Combat.stillActing(f, token) then
			Combat.push(f, Vector3.zero, 0.1)
			pose(f, "Slam")
			explode(f, skill, f.root.Position - Vector3.new(0, 2.5, 0))
		end
	end,
}

kinds.Storm = {
	duration = 2.3,
	run = function(f, skill, token)
		f.immuneUntil = Combat.now() + 2.2
		pose(f, "Raise")
		local radius, hits = skill.Radius or 20, skill.Hits or 10
		Combat.effect("Vortex", { Model = f.model, Radius = radius, Color = skill.Color, Time = 2.1 })
		World.shatter(f.root.Position, radius)
		for i = 1, hits do
			if not Combat.stillActing(f, token) then
				return
			end
			for _, target in Combat.inRadius(f, f.root.Position, radius) do
				local away = flat(target.root.Position - f.root.Position)
				local last = i == hits
				Combat.effect("Bolt", { Position = target.root.Position, Color = skill.Color })
				Combat.hit(f, target, {
					damage = skill.Damage, stun = 0.4, knockdown = if last then 1.6 else nil,
					push = if last then away * 60 + Vector3.new(0, 40, 0) else Vector3.new(0, 6, 0), pushTime = if last then 0.25 else 0.1,
				})
			end
			task.wait(0.18)
		end
	end,
}

-- slot : "1" à "4", ou "Ult"
function Skills.use(f: Fighter, slot: string): boolean
	local class = Config.Classes[f.class]
	local skill: Skill? = if slot == "Ult" then class.Ultimate else class.Skills[tonumber(slot) or 0]
	if not skill or not Combat.canAct(f) or not Combat.ready(f, slot) then
		return false
	end
	if slot == "Ult" then
		if f.ult < 100 then
			return false
		end
		Combat.addUlt(f, -100)
		Combat.effect("Ultimate", { Name = f.model.Name, Skill = skill.Name, Color = skill.Color })
	end
	Combat.setCooldown(f, slot, skill.Cooldown)
	local kind = kinds[skill.Kind]
	local token = Combat.begin(f, kind.duration)
	task.spawn(kind.run, f, skill, token)
	return true
end

return Skills
