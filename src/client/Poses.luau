-- Animations par script, en R15 et en R6 : aucune animation à publier.
-- Pour utiliser les tiennes, remplace Poses.play par un AnimationTrack.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Poses = {}

type Pose = { time: number, joints: { [string]: CFrame } }

local JOINTS: { [string]: { { string } } } = {
	RightArm = { { "RightUpperArm", "RightShoulder" }, { "Torso", "Right Shoulder" } },
	LeftArm = { { "LeftUpperArm", "LeftShoulder" }, { "Torso", "Left Shoulder" } },
	RightLeg = { { "RightUpperLeg", "RightHip" }, { "Torso", "Right Hip" } },
	LeftLeg = { { "LeftUpperLeg", "LeftHip" }, { "Torso", "Left Hip" } },
	Waist = { { "UpperTorso", "Waist" } },
}

local function rot(x: number, y: number?, z: number?): CFrame
	return CFrame.Angles(math.rad(x), math.rad(y or 0), math.rad(z or 0))
end

local POSES: { [string]: Pose } = {
	PunchR = { time = 0.28, joints = { RightArm = rot(95, 15), LeftArm = rot(40), Waist = rot(-5, 32) } },
	PunchL = { time = 0.28, joints = { LeftArm = rot(95, -15), RightArm = rot(40), Waist = rot(-5, -32) } },
	Kick = { time = 0.45, joints = { RightLeg = rot(100), LeftArm = rot(-30), RightArm = rot(-40), Waist = rot(18) } },
	Uppercut = { time = 0.5, joints = { RightArm = rot(165), LeftArm = rot(-25), Waist = rot(12, 25) } },
	Charge = { time = 0.5, joints = { RightArm = rot(80), LeftArm = rot(-45), RightLeg = rot(45), LeftLeg = rot(-45), Waist = rot(-20) } },
	Raise = { time = 0.8, joints = { RightArm = rot(170), LeftArm = rot(170), Waist = rot(12) } },
	Slam = { time = 0.5, joints = { RightArm = rot(60), LeftArm = rot(60), Waist = rot(-40), RightLeg = rot(40), LeftLeg = rot(-20) } },
	Block = { time = 1, joints = { RightArm = rot(110, 40), LeftArm = rot(110, -40), Waist = rot(-6) } },
}

local active: { [Model]: { pose: Pose, start: number } } = {}

local function findJoint(model: Model, name: string): any
	for _, path in JOINTS[name] do
		local holder = model:FindFirstChild(path[1])
		local joint = holder and holder:FindFirstChild(path[2])
		if joint and (joint:IsA("Motor6D") or joint:IsA("AnimationConstraint")) then
			return joint
		end
	end
	return nil
end

-- "rotation" est exprimée dans le repère du torse ; on la convertit dans celui de l'articulation
local function apply(model: Model, name: string, rotation: CFrame, alpha: number)
	local joint = findJoint(model, name)
	if not joint then
		return
	end
	local frame: CFrame = CFrame.identity
	if joint:IsA("Motor6D") then
		frame = joint.C0.Rotation
	elseif joint.Attachment0 then
		frame = joint.Attachment0.CFrame.Rotation
	end
	joint.Transform = joint.Transform:Lerp(frame:Inverse() * rotation * frame, alpha)
end

function Poses.play(model: Model, name: string)
	local pose = POSES[name]
	if pose then
		active[model] = { pose = pose, start = os.clock() }
	end
end

function Poses.start()
	local Effect = ReplicatedStorage:WaitForChild("Effect") :: RemoteEvent
	Effect.OnClientEvent:Connect(function(kind, data)
		if kind == "Pose" and data.Model then
			Poses.play(data.Model, data.Pose)
		end
	end)

	-- PreSimulation passe après les animations de Roblox : la pose s'ajoute par-dessus
	RunService.PreSimulation:Connect(function()
		local now = os.clock()
		for _, model in workspace:GetChildren() do
			if model:IsA("Model") and model:GetAttribute("Class") then
				-- Les bots n'ont pas de script Animate : marche calculée
				if model:GetAttribute("Bot") then
					local root = model:FindFirstChild("HumanoidRootPart") :: BasePart?
					local velocity = if root then root.AssemblyLinearVelocity else Vector3.zero
					local swing = math.clamp(Vector3.new(velocity.X, 0, velocity.Z).Magnitude / 20, 0, 1) * 42 * math.sin(now * 11)
					apply(model, "RightLeg", rot(swing), 1)
					apply(model, "LeftLeg", rot(-swing), 1)
					apply(model, "RightArm", rot(-swing), 1)
					apply(model, "LeftArm", rot(swing), 1)
					apply(model, "Waist", rot(-2 + math.sin(now * 2)), 1)
				end
				if model:GetAttribute("Blocking") then
					for name, rotation in POSES.Block.joints do
						apply(model, name, rotation, 0.95)
					end
				end
			end
		end
		for model, state in active do
			local t = (now - state.start) / state.pose.time
			if t >= 1 or not model.Parent then
				active[model] = nil
			else
				-- montée rapide, retour plus lent
				local alpha = if t < 0.25 then t / 0.25 elseif t < 0.6 then 1 else (1 - t) / 0.4
				for name, rotation in state.pose.joints do
					apply(model, name, rotation, alpha)
				end
			end
		end
	end)
end

return Poses
