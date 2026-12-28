local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Action = ReplicatedStorage:WaitForChild("Action") :: RemoteEvent
local player = Players.LocalPlayer

local Controls = {}
local attacking, blocking = false, false

local SKILL_KEYS: { [Enum.KeyCode]: string } = {
	[Enum.KeyCode.One] = "1", [Enum.KeyCode.Two] = "2", [Enum.KeyCode.Three] = "3", [Enum.KeyCode.Four] = "4",
	[Enum.KeyCode.G] = "Ult",
	[Enum.KeyCode.DPadUp] = "1", [Enum.KeyCode.DPadRight] = "2", [Enum.KeyCode.DPadDown] = "3", [Enum.KeyCode.DPadLeft] = "4",
	[Enum.KeyCode.ButtonY] = "Ult",
}

function Controls.setAttack(on: boolean)
	attacking = on
end

function Controls.setBlock(on: boolean)
	blocking = on
	Action:FireServer("Block", on)
end

function Controls.skill(slot: string)
	Action:FireServer("Skill", slot)
end

function Controls.dash()
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not character or not humanoid or not root or humanoid.Health <= 0 or humanoid.SeatPart or humanoid.PlatformStand then
		return
	end
	local now = workspace:GetServerTimeNow()
	if now < (character:GetAttribute("CD_Dash") or 0) or now < (character:GetAttribute("StunUntil") or 0) or character:GetAttribute("Blocking") then
		return
	end
	character:SetAttribute("CD_Dash", now + Config.Dash.Cooldown) -- la valeur du serveur remplacera celle-ci
	Action:FireServer("Dash")

	-- mouvement appliqué tout de suite, sans attendre le serveur
	local move = humanoid.MoveDirection
	local direction = if move.Magnitude > 0.1 then move.Unit else root.CFrame.LookVector
	local attachment = Instance.new("Attachment")
	attachment.Parent = root
	local force = Instance.new("LinearVelocity")
	force.Attachment0 = attachment
	force.RelativeTo = Enum.ActuatorRelativeTo.World
	force.VelocityConstraintMode = Enum.VelocityConstraintMode.Plane
	force.PrimaryTangentAxis = Vector3.xAxis
	force.SecondaryTangentAxis = Vector3.zAxis
	force.PlaneVelocity = Vector2.new(direction.X, direction.Z) * Config.Dash.Speed
	force.MaxForce = 1e6
	force.Parent = root
	task.delay(Config.Dash.Duration, function()
		force:Destroy()
		attachment:Destroy()
	end)
end

function Controls.start()
	UserInputService.InputBegan:Connect(function(input, processed)
		if processed then
			return
		end
		if input.UserInputType == Enum.UserInputType.MouseButton1 or input.KeyCode == Enum.KeyCode.ButtonR2 then
			attacking = true
		elseif input.KeyCode == Enum.KeyCode.F or input.KeyCode == Enum.KeyCode.ButtonL2 then
			Controls.setBlock(true)
		elseif input.KeyCode == Enum.KeyCode.Q or input.KeyCode == Enum.KeyCode.ButtonB then
			Controls.dash()
		elseif SKILL_KEYS[input.KeyCode] then
			Controls.skill(SKILL_KEYS[input.KeyCode])
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 or input.KeyCode == Enum.KeyCode.ButtonR2 then
			attacking = false
		elseif input.KeyCode == Enum.KeyCode.F or input.KeyCode == Enum.KeyCode.ButtonL2 then
			Controls.setBlock(false)
		end
	end)
	-- Appui maintenu : le serveur impose de toute façon la cadence
	while true do
		local character = player.Character
		if character then
			if attacking then
				Action:FireServer("Attack")
			elseif blocking and not character:GetAttribute("Blocking") then
				Action:FireServer("Block", true)
			end
		end
		task.wait(0.1)
	end
end

return Controls
