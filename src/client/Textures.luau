-- Cartes de couleur, de relief (normal map) et de rugosité, calculées au lancement.
-- Fonctions pures : chaque carte est un buffer RGBA, répétable sans raccord.
local Textures = {}

export type Maps = { Size: number, Color: buffer?, Normal: buffer?, Roughness: buffer?, Metalness: buffer? }

local PERIOD = 128

local function lattice(seed: number): { number }
	local rng = Random.new(seed)
	local values = table.create(PERIOD * PERIOD, 0)
	for i = 1, PERIOD * PERIOD do
		values[i] = rng:NextNumber()
	end
	return values
end

-- Bruit de valeur périodique : px et py sont le nombre de cellules sur toute l'image
local function noise(l: { number }, u: number, v: number, px: number, py: number): number
	local x, y = (u % 1) * px, (v % 1) * py
	local x0, y0 = math.floor(x), math.floor(y)
	local fx, fy = x - x0, y - y0
	fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
	local x1, y1 = (x0 + 1) % px, (y0 + 1) % py
	x0, y0 = x0 % px, y0 % py
	local a, b = l[y0 * PERIOD + x0 + 1], l[y0 * PERIOD + x1 + 1]
	local c, d = l[y1 * PERIOD + x0 + 1], l[y1 * PERIOD + x1 + 1]
	return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy
end

-- Distances aux deux points les plus proches (gravillons, fissures)
local function cells(l: { number }, u: number, v: number, p: number): (number, number)
	local x, y = (u % 1) * p, (v % 1) * p
	local cx, cy = math.floor(x), math.floor(y)
	local first, second = 9, 9
	for j = -1, 1 do
		for i = -1, 1 do
			local k = ((cy + j) % p) * PERIOD + (cx + i) % p + 1
			local dx = cx + i + l[k] - x
			local dy = cy + j + l[(k + 4099) % #l + 1] - y
			local d = dx * dx + dy * dy
			if d < first then
				first, second = d, first
			elseif d < second then
				second = d
			end
		end
	end
	return math.sqrt(first), math.sqrt(second)
end

local function ridge(n: number): number
	return 1 - math.abs(n * 2 - 1)
end

local function byte(x: number): number
	return math.clamp(math.floor(x * 255 + 0.5), 0, 255)
end

local function write(b: buffer, i: number, r: number, g: number, bl: number, a: number)
	buffer.writeu32(b, i * 4, byte(r) + byte(g) * 256 + byte(bl) * 65536 + byte(a) * 16777216)
end

-- sample(u, v) -> hauteur, rugosité, rouge, vert, bleu
type Sample = (number, number) -> (number, number, number, number, number)

local function bake(size: number, strength: number, sample: Sample): Maps
	local count = size * size
	local height = table.create(count, 0)
	local color, normal, rough = buffer.create(count * 4), buffer.create(count * 4), buffer.create(count * 4)
	for y = 0, size - 1 do
		for x = 0, size - 1 do
			local i = y * size + x
			local h, r, cr, cg, cb = sample((x + 0.5) / size, (y + 0.5) / size)
			height[i + 1] = h
			write(rough, i, r, r, r, 1)
			write(color, i, cr, cg, cb, 1)
		end
		if y % 16 == 15 then
			task.wait() -- étalé sur plusieurs images pour ne pas figer le jeu
		end
	end
	for y = 0, size - 1 do
		local up, down = (y - 1) % size * size, (y + 1) % size * size
		for x = 0, size - 1 do
			local dx = (height[y * size + (x + 1) % size + 1] - height[y * size + (x - 1) % size + 1]) * strength
			local dy = (height[down + x + 1] - height[up + x + 1]) * strength
			local inverse = 1 / math.sqrt(dx * dx + dy * dy + 1)
			-- format OpenGL : le vert pointe vers le haut de l'image
			write(normal, y * size + x, 0.5 - dx * inverse / 2, 0.5 + dy * inverse / 2, 0.5 + inverse / 2, 1)
		end
	end
	return { Size = size, Color = color, Normal = normal, Roughness = rough }
end

local bakers: { [string]: (number) -> Maps } = {}

function bakers.Bitume(size)
	local l = lattice(11)
	return bake(size, 1.7, function(u, v)
		local near = cells(l, u, v, 70)
		local stone = 1 - math.clamp(near * 1.5, 0, 1)
		local tint = l[(math.floor(v * 70) * PERIOD + math.floor(u * 70)) + 1]
		local wear = noise(l, u, v, 5, 5) * 0.6 + noise(l, u + 0.3, v, 11, 11) * 0.4
		local crack = ridge(noise(l, u + noise(l, u, v, 9, 9) * 0.08, v, 4, 4))
		crack = math.clamp((crack - 0.975) * 40, 0, 1)
		local h = stone * 0.7 + noise(l, u, v, 90, 90) * 0.25 - crack * 0.9
		local c = 0.17 + stone * 0.07 * tint + wear * 0.09 - crack * 0.1
		return h, 0.86 + noise(l, u, v, 60, 60) * 0.12 - wear * 0.1, c, c, c * 1.05
	end)
end

function bakers.Roche(size)
	local l = lattice(23)
	return bake(size, 4, function(u, v)
		local wu, wv = u + noise(l, u, v, 6, 6) * 0.1, v + noise(l, u + 0.5, v, 6, 6) * 0.1
		local a, b = cells(l, wu, wv, 5)
		local crack = 1 - math.clamp((b - a) * 7, 0, 1)
		local h, amplitude, p = 0, 0.5, 6
		for _ = 1, 4 do
			h += ridge(noise(l, wu, wv, p, p)) * amplitude
			amplitude, p = amplitude * 0.5, p * 2
		end
		h -= crack * 0.55
		local c = 0.3 + h * 0.24
		local moss = math.clamp(noise(l, u, v, 4, 4) * 2.4 - 1.5, 0, 0.6)
		return h, 0.78 + noise(l, u, v, 40, 40) * 0.2, c * (1.04 - moss * 0.45), c * (0.98 + moss * 0.05), c * (0.94 - moss * 0.7)
	end)
end

function bakers.Ecorce(size)
	local l = lattice(37)
	return bake(size, 4.5, function(u, v)
		local warp = u + (noise(l, u, v, 5, 5) - 0.5) * 0.12
		local groove = ridge(noise(l, warp, v, 14, 4))
		local plate = ridge(noise(l, warp + 0.4, v, 24, 9))
		local grain = noise(l, warp, v, 70, 18)
		local h = groove * 0.6 + plate * 0.28 + grain * 0.14
		local c = 0.1 + h * 0.36
		return h, 0.95 - h * 0.12, c * 1.12, c * 0.86, c * 0.64
	end)
end

function bakers.Eau(size)
	local l = lattice(41)
	local tau = math.pi * 2
	local maps = bake(size, 1.6, function(u, v)
		local h = 0
		for i, w in { { 1, 2 }, { 3, 1 }, { -2, 4 }, { 5, -3 }, { 4, 6 }, { -7, 3 } } do
			h += math.sin(tau * (u * w[1] + v * w[2] + l[i])) * 0.5 / (1 + i * 0.5)
		end
		return h, 0.05, 0.1, 0.27, 0.3
	end)
	return maps
end

function bakers.Pneu(size)
	-- v fait le tour de la section : sculptures sur la bande de roulement, flanc lisse
	return bake(size, 3, function(u, v)
		local tread = v > 0.3 and v < 0.7
		local shift = if v > 0.5 then 0.5 else 0
		local groove = tread and ((u * 4 + shift + math.abs(v - 0.5) * 1.2) % 1 < 0.18 or math.abs(v - 0.5) < 0.012)
		local h = if groove then 0 else 1
		return h, 0.93, 0.05 + h * 0.02, 0.05 + h * 0.02, 0.055 + h * 0.02
	end)
end

-- Bouquet de feuilles à fond transparent
function bakers.Feuilles(size)
	local count = size * size
	local color, normal, rough = buffer.create(count * 4), buffer.create(count * 4), buffer.create(count * 4)
	for i = 0, count - 1 do
		write(color, i, 0.42, 0.45, 0.14, 0) -- couleur sous la transparence : pas de liseré noir
		write(normal, i, 0.5, 0.5, 1, 1)
		write(rough, i, 0.62, 0.62, 0.62, 1)
	end
	local rng = Random.new(5)
	for leaf = 1, 80 do
		local around, r = rng:NextNumber(0, math.pi * 2), math.sqrt(rng:NextNumber()) * 0.38
		local cx, cy = 0.5 + math.cos(around) * r, 0.5 + math.sin(around) * r
		local angle = around + rng:NextNumber(-0.9, 0.9)
		local length, width = rng:NextNumber(0.09, 0.13), rng:NextNumber(0.035, 0.05)
		local ca, sa = math.cos(angle), math.sin(angle)
		local shade = 0.62 + leaf / 80 * 0.38
		local warm = rng:NextNumber(0, 0.2)
		for y = math.max(0, math.floor((cy - length) * size)), math.min(size - 1, math.ceil((cy + length) * size)) do
			for x = math.max(0, math.floor((cx - length) * size)), math.min(size - 1, math.ceil((cx + length) * size)) do
				local dx, dy = (x + 0.5) / size - cx, (y + 0.5) / size - cy
				local along, across = (dx * ca + dy * sa) / length, (dy * ca - dx * sa) / width
				if math.abs(along) < 1 then
					local edge = (1 - along * along) * (1 - along * 0.35)
					if math.abs(across) < edge then
						local vein = if math.abs(across) < 0.09 then 1.25 else 1 - 0.12 * math.abs(math.sin((along + math.abs(across) * 0.5) * 9))
						local light = shade * vein
						local i = y * size + x
						write(color, i, (0.5 + warm) * light, (0.56 + warm * 0.3) * light, 0.17 * light, 1)
						local tilt = math.clamp(across, -1, 1) * 0.28
						write(normal, i, 0.5 - sa * tilt, 0.5 - ca * tilt, 0.92, 1)
					end
				end
			end
		end
	end
	return { Size = size, Color = color, Normal = normal, Roughness = rough }
end

-- Ombre de contact : noir au centre, transparent au bord
function bakers.Occlusion(size)
	local color = buffer.create(size * size * 4)
	for y = 0, size - 1 do
		for x = 0, size - 1 do
			local dx, dy = (x + 0.5) / size * 2 - 1, (y + 0.5) / size * 2 - 1
			local fade = math.clamp(1 - math.sqrt(dx * dx + dy * dy), 0, 1)
			write(color, y * size + x, 0.015, 0.015, 0.035, fade * fade * (3 - 2 * fade) * 0.72)
		end
	end
	return { Size = size, Color = color }
end

local function uniform(roughness: number, metalness: number): (number) -> Maps
	return function()
		local size = 8
		local maps = { Size = size, Color = buffer.create(256), Roughness = buffer.create(256), Metalness = buffer.create(256) }
		for i = 0, 63 do
			write(maps.Color, i, 1, 1, 1, 1)
			write(maps.Roughness, i, roughness, roughness, roughness, 1)
			write(maps.Metalness, i, metalness, metalness, metalness, 1)
		end
		return maps
	end
end
bakers.Peinture = uniform(0.14, 0.2) -- vernie
bakers.Chrome = uniform(0.04, 1) -- presque lisse

function Textures.bake(name: string, size: number): Maps
	return bakers[name](size)
end

return Textures
