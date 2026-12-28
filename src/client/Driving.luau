-- Conduite (exécutée par le client du conducteur) et poussière des roues (pour tous)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Landscape = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Landscape"))
local Effects = require(script.Parent:WaitForChild("Effects"))

local Driving = {}
local player = Players.LocalPlayer
local MAX_SPEED, ACCELERATION, GRIP, TURN = 95, 95, 5, 1.7

local function grounded(chassis: BasePart, model: Instance): boolean
	local params = RaycastParams.new()
	params.FilterDescendantsInstances = { model }
	return workspace:Raycast(chassis.Position, -chassis.CFrame.UpVector * 5, params) ~= nil
end

local function drive(seat: VehicleSeat, chassis: BasePart, model: Instance)
	local push = chassis:FindFirstChild("Poussee") :: VectorForce
	local turn = chassis:FindFirstChild("Direction") :: Torque
	local mass = 0
	for _, p in model:GetDescendants() do
		if p:IsA("BasePart") and not p.Massless then
			mass += p:GetMass()
		end
	end
	if not grounded(chassis, model) then
		push.Force, turn.Torque = Vector3.zero, Vector3.zero
		return
	end
	local velocity = chassis.CFrame:VectorToObjectSpace(chassis.AssemblyLinearVelocity)
	local forward = -velocity.Z
	local throttle = seat.ThrottleFloat
	local thrust = throttle * ACCELERATION * math.clamp(1 - math.abs(forward) / MAX_SPEED, 0, 1)
	if throttle ~= 0 and math.sign(throttle) ~= math.sign(forward) and math.abs(forward) > 3 then
		thrust = throttle * ACCELERATION * 1.3 -- freinage
	elseif throttle == 0 then
		thrust = -forward * 0.9
	end
	push.Force = Vector3.new(-velocity.X * GRIP, 0, -thrust) * mass

	local spin = chassis.CFrame:VectorToObjectSpace(chassis.AssemblyAngularVelocity).Y
	local goal = -seat.SteerFloat * TURN * math.clamp(forward / 28, -1, 1)
	turn.Torque = Vector3.new(0, (goal - spin) * 9 * mass * 26, 0)
end

type Wheel = { part: BasePart, dust: ParticleEmitter, leaves: ParticleEmitter }

local function emitters(wheel: BasePart): Wheel
	local attachment = Instance.new("Attachment")
	attachment.Name = "Poussiere"
	attachment.Parent = wheel
	local function emitter(props: { [string]: any }): ParticleEmitter
		local e = Instance.new("ParticleEmitter") :: any
		e.Texture = "rbxasset://textures/particles/smoke_main.dds"
		e.Rate = 0
		e.SpreadAngle = Vector2.new(35, 35)
		e.Rotation = NumberRange.new(0, 360)
		e.VelocityInheritance = 0.15
		for key, value in props do
			e[key] = value
		end
		e.Parent = attachment
		return e
	end
	return {
		part = wheel,
		dust = emitter({ Size = NumberSequence.new(1.2, 6), Transparency = NumberSequence.new(0.6, 1), Lifetime = NumberRange.new(0.7, 1.5), Speed = NumberRange.new(2, 6), Drag = 1.5 }),
		leaves = emitter({ Color = ColorSequence.new(Color3.fromRGB(166, 122, 42)), Size = NumberSequence.new(0.35), Squash = NumberSequence.new(1.6), Transparency = NumberSequence.new(0, 0.5), Lifetime = NumberRange.new(1, 2), Speed = NumberRange.new(5, 13), RotSpeed = NumberRange.new(-300, 300), Acceleration = Vector3.new(0, -14, 0) }),
	}
end

function Driving.start()
	local map = workspace:WaitForChild("Map", 60)
	local vehicles = map and map:WaitForChild("Vehicules")
	if not vehicles then
		return
	end
	local states: { [Instance]: { wheels: { Wheel }, speed: number, fall: number, air: boolean } } = {}
	local driven: BasePart? = nil

	RunService.Heartbeat:Connect(function(dt)
		local character = player.Character
		local humanoid = character and character:FindFirstChildOfClass("Humanoid")
		local mySeat = humanoid and humanoid.SeatPart
		local current: BasePart? = nil

		for _, model in vehicles:GetChildren() do
			local chassis = model:FindFirstChild("Chassis") :: BasePart?
			if not chassis then
				continue
			end
			if mySeat and mySeat:IsA("VehicleSeat") and mySeat:IsDescendantOf(model) then
				current = chassis
				drive(mySeat, chassis, model)
			end

			local state = states[model]
			if not state then
				local wheels = {}
				for _, p in model:GetChildren() do
					if p.Name == "Roue" and p:IsA("BasePart") then
						table.insert(wheels, emitters(p))
					end
				end
				if #wheels < 4 then
					continue
				end
				state = { wheels = wheels, speed = 0, fall = 0, air = false }
				states[model] = state
			end

			local velocity = chassis.AssemblyLinearVelocity
			local speed = Vector3.new(velocity.X, 0, velocity.Z).Magnitude
			local onGround = grounded(chassis, model)
			local acceleration = math.max(0, (speed - state.speed) * 6) -- écart à la vitesse lissée
			state.speed += (speed - state.speed) * math.min(1, dt * 6)
			local landing = onGround and state.air and state.fall < -12
			for _, wheel in state.wheels do
				local p = wheel.part.Position
				local asphalt = Landscape.roadDistance(p.X, p.Z) < Landscape.RoadHalfWidth
				local base = if onGround and speed > 4 then speed * 0.35 + math.min(acceleration, 80) * 0.5 else 0
				wheel.dust.Rate = base * (if asphalt then 0.35 else 1)
				wheel.dust.Color = ColorSequence.new(if asphalt then Color3.fromRGB(150, 146, 142) else Color3.fromRGB(178, 148, 108))
				wheel.leaves.Rate = base * (if asphalt then 0.1 else 0.45)
				if landing then
					wheel.dust:Emit(14)
					wheel.leaves:Emit(7)
				end
			end
			if landing then
				Effects.burst(chassis.Position - Vector3.new(0, 2, 0), 14, Color3.fromRGB(178, 148, 108))
			end
			state.fall = velocity.Y
			state.air = not onGround
		end

		if driven and driven ~= current then
			(driven:FindFirstChild("Poussee") :: VectorForce).Force = Vector3.zero;
			(driven:FindFirstChild("Direction") :: Torque).Torque = Vector3.zero
		end
		driven = current
	end)
end

return Driving
