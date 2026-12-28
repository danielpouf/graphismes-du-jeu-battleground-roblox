-- Tous les réglages du jeu sont ici.
local Config = {}

Config.BotCount = 4
Config.RespawnTime = 4
Config.KillCreditTime = 10
Config.UltPerDamage = 1.1 -- jauge gagnée par point de dégât infligé (moitié pour les dégâts subis)

Config.Speed = { Normal = 20, Attack = 9, Block = 7, Stun = 0 }
Config.JumpPower = 50

Config.M1 = {
	Damage = 4,
	FinisherDamage = 7,
	Interval = 0.36,
	ComboReset = 1.2,
	FinisherCooldown = 1.3,
	Windup = 0.1,
	Stun = 0.55,
	Size = Vector3.new(6, 7, 7),
}

Config.Block = { GuardMax = 100, GuardRegen = 14, BreakStun = 1.6 }
Config.Dash = { Cooldown = 2, Speed = 85, Duration = 0.2, Invulnerable = 0.2 }

-- Rendu. Passe un réglage à false s'il est trop lourd pour l'appareil visé.
Config.Graphics = {
	DetailedMeshes = true, -- relief, rugosité, feuillages, carrosseries, occlusion
	SunShafts = true, -- rayons du soleil coupés par les arbres
	MotionBlur = true, -- plusieurs instants par image au bord de la route
	-- Ciel : importe assets/ciel/*.png dans Studio, puis colle ici les identifiants "rbxassetid://..."
	SkySide = "",
	SkyUp = "",
	SkyDown = "",
}

export type Skill = {
	Name: string,
	Kind: string,
	Cooldown: number,
	Damage: number,
	Color: Color3,
	Radius: number?,
	Hits: number?,
	Range: number?,
	Speed: number?,
	Breaks: boolean?,
	GuardBreak: boolean?,
}

-- Kind : Rush, Barrage, Uppercut, Slam, Projectile, Vortex, Meteor, Storm (voir Skills.luau)
local ORANGE, RED = Color3.fromRGB(255, 150, 60), Color3.fromRGB(255, 80, 50)
local CYAN, VIOLET = Color3.fromRGB(110, 215, 255), Color3.fromRGB(165, 130, 255)

Config.ClassOrder = { "Brasier", "Tempete" }
Config.Classes = {
	Brasier = {
		Label = "Brasier",
		Description = "Corps-à-corps brutal",
		Color = ORANGE,
		Skills = {
			{ Name = "Ruée", Kind = "Rush", Cooldown = 7, Damage = 12, Speed = 95, Color = ORANGE },
			{ Name = "Rafale", Kind = "Barrage", Cooldown = 10, Damage = 2, Hits = 8, Range = 8, Color = ORANGE },
			{ Name = "Uppercut", Kind = "Uppercut", Cooldown = 9, Damage = 11, Color = RED },
			{ Name = "Séisme", Kind = "Slam", Cooldown = 14, Damage = 15, Radius = 15, Breaks = true, GuardBreak = true, Color = RED },
		} :: { Skill },
		Ultimate = { Name = "Météore", Kind = "Meteor", Cooldown = 5, Damage = 45, Radius = 25, Breaks = true, GuardBreak = true, Color = RED } :: Skill,
	},
	Tempete = {
		Label = "Tempête",
		Description = "Mobile, à distance",
		Color = CYAN,
		Skills = {
			{ Name = "Éclair", Kind = "Projectile", Cooldown = 6, Damage = 11, Range = 90, Speed = 130, Color = CYAN },
			{ Name = "Lames", Kind = "Barrage", Cooldown = 11, Damage = 1.8, Hits = 8, Range = 13, Color = CYAN },
			{ Name = "Vortex", Kind = "Vortex", Cooldown = 14, Damage = 10, Radius = 20, Color = VIOLET },
			{ Name = "Foudre", Kind = "Rush", Cooldown = 8, Damage = 10, Speed = 125, Color = VIOLET },
		} :: { Skill },
		Ultimate = { Name = "Ouragan", Kind = "Storm", Cooldown = 5, Damage = 5, Hits = 11, Radius = 22, Breaks = true, Color = CYAN } :: Skill,
	},
}

return Config
