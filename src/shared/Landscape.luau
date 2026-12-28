-- Forme du terrain : fonctions pures, partagées par le serveur et le client.
local Landscape = {}

Landscape.Half = 256
Landscape.WaterLevel = 0
Landscape.Lagoon = Vector3.new(58, 0, -40)
Landscape.LagoonRadius = Vector2.new(42, 34)
Landscape.RoadRadius = 150
Landscape.RoadHalfWidth = 12

local SEED = 37.7

local function noise(x: number, z: number, scale: number, offset: number): number
	return math.noise(x / scale + SEED, z / scale - SEED, offset)
end

local function smooth(a: number, b: number, x: number): number
	local t = math.clamp((x - a) / (b - a), 0, 1)
	return t * t * (3 - 2 * t)
end

local function mix(a: number, b: number, t: number): number
	return a + (b - a) * t
end

-- 1 au bord de la lagune, moins de 1 dans l'eau
function Landscape.lagoonDistance(x: number, z: number): number
	local dx = (x - Landscape.Lagoon.X) / Landscape.LagoonRadius.X
	local dz = (z - Landscape.Lagoon.Z) / Landscape.LagoonRadius.Y
	return math.sqrt(dx * dx + dz * dz)
end

function Landscape.roadDistance(x: number, z: number): number
	return math.abs(math.sqrt(x * x + z * z) - Landscape.RoadRadius)
end

function Landscape.height(x: number, z: number): number
	local r = math.sqrt(x * x + z * z)
	-- Trois échelles : collines, reliefs rocheux, petites bosses
	local hills = noise(x, z, 130, 1) * 16 * mix(0.45, 1, smooth(60, 130, r))
	local rocky = noise(x, z, 42, 2)
	local mounds = rocky * 5 * mix(0.55, 1, smooth(40, 110, r))
	local bumps = noise(x, z, 13, 3) * 1.1 + noise(x, z, 6.5, 4) * 0.4
	local h = 9 + hills + mounds + bumps

	-- La route suit les collines, avec un léger bombé irrégulier
	local onRoad = 1 - smooth(Landscape.RoadHalfWidth, Landscape.RoadHalfWidth + 14, Landscape.roadDistance(x, z))
	h = mix(h, 9 + hills + noise(x, z, 24, 5) * 0.7, onRoad)

	-- Falaises autour de la carte, basses à l'est et à l'ouest pour laisser passer le soleil rasant
	local open = smooth(0.6, 0.9, math.abs(x) / math.max(r, 1))
	h += smooth(198, 245, r) * (46 + noise(x, z, 30, 6) * 22) * mix(1, 0.12, open)

	-- Berges de la lagune
	return mix(Landscape.WaterLevel + 0.5 + bumps * 0.25, h, smooth(1, 1.65, Landscape.lagoonDistance(x, z)))
end

function Landscape.normal(x: number, z: number): Vector3
	local e = 2
	return Vector3.new(
		Landscape.height(x - e, z) - Landscape.height(x + e, z),
		2 * e,
		Landscape.height(x, z - e) - Landscape.height(x, z + e)
	).Unit
end

function Landscape.material(x: number, z: number): Enum.Material
	if Landscape.roadDistance(x, z) < Landscape.RoadHalfWidth then
		return Enum.Material.Asphalt
	elseif Landscape.lagoonDistance(x, z) < 1.3 then
		return Enum.Material.Sand
	elseif Landscape.normal(x, z).Y < 0.82 or noise(x, z, 42, 2) > 0.42 then
		return Enum.Material.Rock
	elseif noise(x, z, 20, 7) > 0.3 then
		return Enum.Material.Ground
	elseif noise(x, z, 28, 8) > 0.25 then
		return Enum.Material.LeafyGrass
	end
	return Enum.Material.Grass
end

return Landscape
