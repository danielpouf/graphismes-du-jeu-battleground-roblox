local modules = script.Parent
for _, name in { "Effects", "Poses", "Controls", "Hud", "Realism", "Graphics", "Reflection", "Driving", "SunShafts", "MotionBlur" } do
	-- un module en erreur ne bloque pas les autres
	task.spawn(function()
		(require(modules:WaitForChild(name)) :: any).start()
	end)
end
