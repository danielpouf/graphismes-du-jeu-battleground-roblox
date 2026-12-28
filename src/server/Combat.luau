-- Règles de combat. Tout est décidé ici, côté serveur ; le client ne fait que demander une action.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))

export type Fighter = {
	model: Model,
	humanoid: Humanoid,
	root: BasePart,
	player: Player?,
	class: string,
	action: number,
	stunUntil: number,
	busyUntil: number,
	immuneUntil: number,
	downUntil: number,
	blocking: boolean,
	guard: number,
	ult: number,
	combo: number,
	lastM1: number,
	nextM1: number,
	cooldowns: { [string]: number },
	lastAttacker: Fighter?,
	lastHurt: number,
	dead: boolean,
}

export type Hit = {
	damage: number,
	stun: number?,
	push: Vector3?,
	pushTime: number?,
	knockdown: number?,
	guardDamage: number?,
	guardBreak: boolean?,
}

local Combat = {}
local fighters: { [Model]: Fighter } = {}

local Effect = Instance.new("RemoteEvent")
Effect.Name = "Effect"
Effect.Parent = ReplicatedStorage

function Combat.now(): number
	return workspace:GetServerTimeNow()
end

function Combat.effect(kind: string, data: { [string]: any })
	Effect:FireAllClients(kind, data)
end

function Combat.get(model: Model?): Fighter?
	return if model then fighters[model] else nil
end

function Combat.all(): { [Model]: Fighter }
	return fighters
end

function Combat.isAlive(f: Fighter): boolean
	return not f.dead and f.humanoid.Health > 0 and f.root:IsDescendantOf(workspace)
end

function Combat.canAct(f: Fighter): boolean
	local t = Combat.now()
	return Combat.isAlive(f) and t >= f.stunUntil and t >= f.busyUntil and t >= f.downUntil and not f.blocking and f.humanoid.SeatPart == nil
end

-- Commence une action et renvoie un jeton ; un coup reçu l'invalide
function Combat.begin(f: Fighter, duration: number): number
	f.action += 1
	f.busyUntil = Combat.now() + duration
	local shield = f.model:FindFirstChildOfClass("ForceField")
	if shield then
		shield:Destroy() -- attaquer retire la protection d'apparition
	end
	return f.action
end

function Combat.stillActing(f: Fighter, token: number): boolean
	return f.action == token and Combat.isAlive(f)
end

function Combat.setCooldown(f: Fighter, key: string, duration: number)
	f.cooldowns[key] = Combat.now() + duration
	f.model:SetAttribute("CD_" .. key, f.cooldowns[key])
end

function Combat.ready(f: Fighter, key: string): boolean
	return Combat.now() >= (f.cooldowns[key] or 0)
end

function Combat.addUlt(f: Fighter, amount: number)
	f.ult = math.clamp(f.ult + amount, 0, 100)
	f.model:SetAttribute("Ult", f.ult)
end

-- Vitesse imposée : fonctionne même si le client simule son propre personnage
function Combat.push(f: Fighter, velocity: Vector3, duration: number)
	local old = f.root:FindFirstChild("Push")
	if old then
		old:Destroy()
	end
	local attachment = f.root:FindFirstChild("PushAttachment") :: Attachment?
	if not attachment then
		local created = Instance.new("Attachment")
		created.Name = "PushAttachment"
		created.Parent = f.root
		attachment = created
	end
	local force = Instance.new("LinearVelocity")
	force.Name = "Push"
	force.Attachment0 = attachment
	force.RelativeTo = Enum.ActuatorRelativeTo.World
	force.MaxForce = 1e6
	force.VectorVelocity = velocity
	force.Parent = f.root
	task.delay(duration, force.Destroy, force)
end

local sight = RaycastParams.new()
sight.FilterType = Enum.RaycastFilterType.Include

local function visible(a: Vector3, b: Vector3): boolean
	local map = workspace:FindFirstChild("Map")
	sight.FilterDescendantsInstances = if map then { workspace.Terrain, map } else { workspace.Terrain }
	return workspace:Raycast(a, b - a, sight) == nil
end

function Combat.inBox(f: Fighter, size: Vector3): { Fighter }
	local found = {}
	local box = f.root.CFrame * CFrame.new(0, 0, -size.Z / 2)
	for _, other in fighters do
		if other ~= f and Combat.isAlive(other) then
			local p = box:PointToObjectSpace(other.root.Position)
			-- marge d'un stud : on vise le centre du corps
			if math.abs(p.X) <= size.X / 2 + 1 and math.abs(p.Y) <= size.Y / 2 + 1 and math.abs(p.Z) <= size.Z / 2 + 1
				and visible(f.root.Position, other.root.Position) then
				table.insert(found, other)
			end
		end
	end
	return found
end

function Combat.inRadius(f: Fighter, center: Vector3, radius: number): { Fighter }
	local found = {}
	for _, other in fighters do
		if other ~= f and Combat.isAlive(other) and (other.root.Position - center).Magnitude <= radius then
			table.insert(found, other)
		end
	end
	return found
end

local function setBlocking(f: Fighter, on: boolean)
	f.blocking = on
	f.model:SetAttribute("Blocking", on)
end

function Combat.block(f: Fighter, on: boolean)
	if on then
		if Combat.canAct(f) and f.guard > 0 then
			setBlocking(f, true)
		end
	else
		setBlocking(f, false)
	end
end

local function stun(f: Fighter, duration: number)
	f.action += 1
	f.stunUntil = math.max(f.stunUntil, Combat.now() + duration)
	f.busyUntil = 0
	f.model:SetAttribute("StunUntil", f.stunUntil)
end

local function knockdown(f: Fighter, duration: number)
	f.downUntil = Combat.now() + duration
	stun(f, duration)
	f.humanoid.PlatformStand = true
	task.delay(duration, function()
		if Combat.isAlive(f) and Combat.now() >= f.downUntil - 0.05 then
			f.humanoid.PlatformStand = false
			f.immuneUntil = Combat.now() + 0.6 -- pas de combo infini au relevé
		end
	end)
end

-- Renvoie true si le coup a touché (non bloqué, non esquivé)
function Combat.hit(attacker: Fighter, target: Fighter, hit: Hit): boolean
	local t = Combat.now()
	if not Combat.isAlive(target) or t < target.immuneUntil or target.model:FindFirstChildOfClass("ForceField") then
		return false
	end

	target.lastAttacker = attacker
	target.lastHurt = t

	if target.blocking then
		local toAttacker = attacker.root.Position - target.root.Position
		if toAttacker.Magnitude < 0.1 or target.root.CFrame.LookVector:Dot(toAttacker.Unit) > 0 then
			target.guard = if hit.guardBreak then 0 else math.max(0, target.guard - (hit.guardDamage or hit.damage * 2.5))
			target.model:SetAttribute("Guard", target.guard)
			if target.guard > 0 then
				Combat.effect("Block", { Position = target.root.Position })
				return false
			end
			setBlocking(target, false)
			stun(target, Config.Block.BreakStun)
			Combat.effect("GuardBreak", { Position = target.root.Position })
			return true
		end
		setBlocking(target, false)
	end

	if target.humanoid.SeatPart then
		target.humanoid.Sit = false
	end
	target.humanoid:TakeDamage(hit.damage)
	Combat.addUlt(attacker, hit.damage * Config.UltPerDamage)
	Combat.addUlt(target, hit.damage * Config.UltPerDamage / 2)
	Combat.effect("Hit", { Model = target.model, Position = target.root.Position, Damage = hit.damage, Heavy = hit.knockdown ~= nil })

	if hit.knockdown then
		knockdown(target, hit.knockdown)
	elseif hit.stun then
		stun(target, hit.stun)
	end
	if hit.push then
		Combat.push(target, hit.push, hit.pushTime or 0.18)
	end
	return true
end

-- Attaque de base : 4 coups, le dernier projette
function Combat.attack(f: Fighter)
	local t = Combat.now()
	if not Combat.canAct(f) or t < f.nextM1 then
		return
	end
	local cfg = Config.M1
	f.combo = if t - f.lastM1 > cfg.ComboReset or f.combo >= 4 then 1 else f.combo + 1
	f.lastM1 = t
	local finisher = f.combo == 4
	f.nextM1 = t + (if finisher then cfg.FinisherCooldown else cfg.Interval)
	local token = Combat.begin(f, cfg.Interval * 0.9)
	Combat.effect("Pose", { Model = f.model, Pose = if finisher then "Kick" elseif f.combo % 2 == 1 then "PunchR" else "PunchL" })

	task.delay(cfg.Windup, function()
		if not Combat.stillActing(f, token) then
			return
		end
		local look = f.root.CFrame.LookVector
		for _, target in Combat.inBox(f, cfg.Size) do
			if finisher then
				Combat.hit(f, target, { damage = cfg.FinisherDamage, knockdown = 1.3, push = look * 62 + Vector3.new(0, 24, 0), pushTime = 0.22 })
			else
				Combat.hit(f, target, { damage = cfg.Damage, stun = cfg.Stun, push = look * 9, pushTime = 0.1 })
			end
		end
	end)
end

function Combat.dash(f: Fighter): boolean
	if not Combat.canAct(f) or not Combat.ready(f, "Dash") then
		return false
	end
	Combat.setCooldown(f, "Dash", Config.Dash.Cooldown)
	f.immuneUntil = math.max(f.immuneUntil, Combat.now() + Config.Dash.Invulnerable)
	Combat.effect("Dash", { Model = f.model })
	return true
end

function Combat.setClass(f: Fighter, class: string)
	f.class = class
	f.model:SetAttribute("Class", class)
end

local function onDeath(f: Fighter)
	if f.dead then
		return
	end
	f.dead = true
	fighters[f.model] = nil
	local killer = f.lastAttacker
	if not killer or Combat.now() - f.lastHurt > Config.KillCreditTime then
		return
	end
	if killer.player then
		local stats = killer.player:FindFirstChild("leaderstats")
		local kills = stats and stats:FindFirstChild("Kills") :: IntValue?
		if kills then
			kills.Value += 1
		end
	end
	if Combat.isAlive(killer) then
		killer.humanoid.Health = math.min(killer.humanoid.MaxHealth, killer.humanoid.Health + 20)
	end
	Combat.effect("Kill", { Killer = killer.model.Name, Victim = f.model.Name })
end

function Combat.register(model: Model, class: string): Fighter?
	local humanoid = model:WaitForChild("Humanoid", 10) :: Humanoid?
	local root = model:WaitForChild("HumanoidRootPart", 10) :: BasePart?
	if not humanoid or not root then
		return nil
	end
	local f: Fighter = {
		model = model, humanoid = humanoid, root = root, player = Players:GetPlayerFromCharacter(model),
		class = class, action = 0, stunUntil = 0, busyUntil = 0, immuneUntil = 0, downUntil = 0,
		blocking = false, guard = Config.Block.GuardMax, ult = 0, combo = 0, lastM1 = 0, nextM1 = 0,
		cooldowns = {}, lastAttacker = nil, lastHurt = 0, dead = false,
	}
	humanoid.UseJumpPower = true
	model:SetAttribute("Class", class)
	model:SetAttribute("Ult", 0)
	model:SetAttribute("Guard", f.guard)
	model:SetAttribute("Blocking", false)
	fighters[model] = f
	humanoid.Died:Connect(function()
		onDeath(f)
	end)
	model.AncestryChanged:Connect(function()
		if not model:IsDescendantOf(workspace) then
			onDeath(f)
		end
	end)
	return f
end

-- Vitesse, saut et garde
RunService.Heartbeat:Connect(function(dt)
	local t = Combat.now()
	for _, f in fighters do
		local stunned = t < f.stunUntil or t < f.downUntil
		local speed = if stunned then Config.Speed.Stun
			elseif f.blocking then Config.Speed.Block
			elseif t < f.busyUntil then Config.Speed.Attack
			else Config.Speed.Normal
		local jump = if stunned or f.blocking then 0 else Config.JumpPower
		if f.humanoid.WalkSpeed ~= speed then
			f.humanoid.WalkSpeed = speed
		end
		if f.humanoid.JumpPower ~= jump then
			f.humanoid.JumpPower = jump
		end
		if not f.blocking and f.guard < Config.Block.GuardMax then
			f.guard = math.min(Config.Block.GuardMax, f.guard + Config.Block.GuardRegen * dt)
			f.model:SetAttribute("Guard", math.floor(f.guard))
		end
	end
end)

return Combat
