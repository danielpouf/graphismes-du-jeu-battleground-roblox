-- Géométrie : fonctions pures qui renvoient sommets, normales, UV, occlusion et triangles.
local Shapes = {}

export type Shape = {
	v: { Vector3 },
	n: { Vector3 },
	uv: { Vector2 },
	ao: { number }, -- 1 = éclairé, 0 = creux noir
	t: { { number } },
	size: Vector3,
	center: Vector3,
}

local function empty(): Shape
	return { v = {}, n = {}, uv = {}, ao = {}, t = {}, size = Vector3.one, center = Vector3.zero }
end

local function vertex(s: Shape, p: Vector3, n: Vector3, u: number, v: number, ao: number?): number
	table.insert(s.v, p)
	table.insert(s.n, n)
	table.insert(s.uv, Vector2.new(u, v))
	table.insert(s.ao, ao or 1)
	return #s.v
end

-- Le triangle est retourné si besoin pour faire face à ses normales
local function triangle(s: Shape, a: number, b: number, c: number)
	local face = (s.v[b] - s.v[a]):Cross(s.v[c] - s.v[a])
	if face.Magnitude < 1e-5 then
		return
	end
	if face:Dot(s.n[a] + s.n[b] + s.n[c]) < 0 then
		b, c = c, b
	end
	table.insert(s.t, { a, b, c })
end

local function quad(s: Shape, a: number, b: number, c: number, d: number)
	triangle(s, a, b, c)
	triangle(s, a, c, d)
end

-- Centre la forme sur sa boîte englobante, comme le fait un MeshPart
local function finish(s: Shape): Shape
	local low, high = s.v[1], s.v[1]
	for _, p in s.v do
		low, high = low:Min(p), high:Max(p)
	end
	s.center, s.size = (low + high) / 2, high - low
	for i, p in s.v do
		s.v[i] = p - s.center
	end
	return s
end

-- Grille de rows × columns sommets ; normales tirées de la surface, orientées par outward
local function grid(s: Shape, rows: number, columns: number, point: (number, number) -> (Vector3, number, number, number?), outward: (Vector3) -> Vector3)
	local positions: { { Vector3 } } = {}
	for i = 0, rows + 1 do
		positions[i] = {}
		for j = 0, columns + 1 do
			positions[i][j] = (point(math.clamp(i, 1, rows), j))
		end
	end
	local first = #s.v
	local vote = 0
	for i = 1, rows do
		for j = 1, columns do
			local p, u, v, ao = point(i, j)
			local n = (positions[i + 1][j] - positions[i - 1][j]):Cross(positions[i][j + 1] - positions[i][j - 1])
			local out = outward(p)
			if n.Magnitude > 1e-5 then
				n = n.Unit
				vote += math.sign(n:Dot(out))
			else
				n = Vector3.zero
			end
			vertex(s, p, n, u, v, ao)
		end
	end
	-- Le sens est le même sur toute la surface : la majorité décide
	local flip = if vote < 0 then -1 else 1
	for i = first + 1, #s.v do
		local n = s.n[i]
		s.n[i] = if n == Vector3.zero then outward(s.v[i]).Unit else n * flip
	end
	for i = 0, rows - 2 do
		for j = 1, columns - 1 do
			local a, b, c, d = first + i * columns + j, 0, 0, 0
			b, c, d = a + 1, a + columns + 1, a + columns
			-- (ligne × colonne) donne la normale : a, d, c tourne dans ce sens
			for _, face in { { a, d, c }, { a, c, b } } do
				local area = (s.v[face[2]] - s.v[face[1]]):Cross(s.v[face[3]] - s.v[face[1]]).Magnitude
				if area > 1e-5 then
					table.insert(s.t, if flip == 1 then face else { face[1], face[3], face[2] })
				end
			end
		end
	end
end

local function merge(into: Shape, other: Shape, cf: CFrame)
	local first = #into.v
	for i, p in other.v do
		vertex(into, cf * (p + other.center), cf:VectorToWorldSpace(other.n[i]), other.uv[i].X, other.uv[i].Y, other.ao[i])
	end
	for _, t in other.t do
		table.insert(into.t, { t[1] + first, t[2] + first, t[3] + first })
	end
end

-- Copie renversée haut/bas, pour les reflets exacts
function Shapes.flipped(s: Shape): Shape
	local r = empty()
	local flip = Vector3.new(1, -1, 1)
	for i, p in s.v do
		vertex(r, p * flip, s.n[i] * flip, s.uv[i].X, s.uv[i].Y, s.ao[i])
	end
	for _, t in s.t do
		table.insert(r.t, { t[1], t[3], t[2] })
	end
	r.size, r.center = s.size, s.center * flip
	return r
end

-- Tronc : base en y = 0, hauteur 17, racines évasées et sombres
function Shapes.trunk(seed: number): Shape
	local s = empty()
	local sides, rings, height = 14, 10, 17
	local function point(i: number, j: number)
		local t, a = (i - 1) / (rings - 1), (j - 1) / sides * math.pi * 2
		local flare = 1.5 * math.exp(-t * 9)
		local root = flare * (0.55 + 0.45 * math.cos(a * 5 + seed))
		local r = 1.05 - 0.6 * t + root + math.noise(math.cos(a) * 1.4 + seed, t * 5, math.sin(a) * 1.4) * 0.35
		local bend = Vector3.new(math.sin(t * 2.4 + seed), 0, math.cos(t * 1.9 + seed) - math.cos(seed)) * t * 0.7
		local ao = math.clamp(0.42 + t * 3, 0, 1) * (1 - 0.45 * math.clamp((t - 0.6) / 0.4, 0, 1))
		return Vector3.new(math.cos(a) * r, t * height, math.sin(a) * r) + bend, (j - 1) / sides * 2, -t * 4, ao
	end
	grid(s, rings, sides + 1, point, function(p)
		return Vector3.new(p.X, 0.01, p.Z)
	end)
	return finish(s)
end

-- Houppier : bouquets de feuilles sur plusieurs boules, sombres au cœur et dessous
function Shapes.crown(seed: number): Shape
	local s = empty()
	local rng = Random.new(seed)
	for lump = 1, 7 do
		local a = lump * 2.4
		local center = if lump == 7 then Vector3.new(0, 3.4, 0) else Vector3.new(math.cos(a) * 3.7, rng:NextNumber(-1.6, 1.8), math.sin(a) * 3.7)
		local radius = rng:NextNumber(3, 3.9)
		for _ = 1, 26 do
			local out = rng:NextUnitVector()
			local p = center + out * radius * rng:NextNumber(0.55, 1)
			-- normale arrondie : le feuillage prend la lumière comme un volume
			local normal = (p + Vector3.new(0, 1.2, 0)).Unit
			local side = out:Cross(rng:NextUnitVector())
			side = if side.Magnitude > 0.05 then side.Unit else Vector3.xAxis
			local up = side:Cross(out + rng:NextUnitVector() * 0.6)
			up = if up.Magnitude > 0.05 then up.Unit else Vector3.yAxis
			local half = rng:NextNumber(1.9, 2.7)
			local ao = math.clamp(0.36 + (p.Magnitude / 8) ^ 2 * 0.65 + p.Y * 0.045, 0.22, 1)
			for face = -1, 1, 2 do
				local corners = {}
				for k, c in { { -1, -1 }, { 1, -1 }, { 1, 1 }, { -1, 1 } } do
					corners[k] = vertex(s, p + (side * c[1] + up * c[2]) * half, normal, (c[1] + 1) / 2, (1 - c[2]) / 2, ao)
				end
				-- deux faces de sens opposés, même normale : visible des deux côtés
				local list = if face == 1 then { { 1, 2, 3 }, { 1, 3, 4 } } else { { 1, 3, 2 }, { 1, 4, 3 } }
				for _, t in list do
					table.insert(s.t, { corners[t[1]], corners[t[2]], corners[t[3]] })
				end
			end
		end
	end
	return finish(s)
end

-- Rocher : sphère cabossée et facettée, tient dans un cube de côté 1 environ
function Shapes.rock(seed: number): Shape
	local s = empty()
	local rows, columns = 13, 20
	grid(s, rows, columns + 1, function(i, j)
		local polar, a = (i - 1) / (rows - 1) * math.pi, (j - 1) / columns * math.pi * 2
		local d = Vector3.new(math.sin(polar) * math.cos(a), math.cos(polar), math.sin(polar) * math.sin(a))
		local r = 0.5 + math.noise(d.X * 1.3 + seed, d.Y * 1.3, d.Z * 1.3) * 0.32 + math.noise(d.X * 3.1, d.Y * 3.1 + seed, d.Z * 3.1) * 0.14
		-- plans de cassure
		for k = 1, 5 do
			local axis = Vector3.new(math.sin(k * 2.1 + seed), math.cos(k * 1.3 + seed), math.sin(k * 3.7 + seed * 2)).Unit
			local along = d:Dot(axis)
			if along > 0.2 then
				r = math.min(r, 0.43 / along)
			end
		end
		return d * r, (j - 1) / columns * 3, (i - 1) / (rows - 1) * 1.5, math.clamp(0.75 + r * 0.5 - 0.2, 0.5, 1)
	end, function(p)
		return p
	end)
	return finish(s)
end

export type Sampler = (number, number) -> (Vector3, Vector3) -- position et normale du sol

-- Bande de route entre deux angles, moulée sur le terrain
function Shapes.road(from: number, to: number, radius: number, halfWidth: number, sampler: Sampler): Shape
	local s = empty()
	local rows, columns = math.ceil((to - from) * radius / 2.5) + 1, 13
	for i = 0, rows - 1 do
		local a = from + (to - from) * i / (rows - 1)
		for j = 0, columns - 1 do
			local x = j / (columns - 1) * 2 - 1
			local ragged = if math.abs(x) == 1 then math.noise(a * 40, x * 3) * 1.6 else 0
			local r = radius + x * halfWidth + x * ragged
			local p, n = sampler(math.cos(a) * r, math.sin(a) * r)
			local lift = if math.abs(x) == 1 then -0.35 else 0.22 -- le bord plonge sous le sol
			vertex(s, p + n * lift, n, a * radius / 14, r / 14, if math.abs(x) > 0.8 then 0.72 else 1)
		end
	end
	for i = 0, rows - 2 do
		for j = 1, columns - 1 do
			local a = i * columns + j
			quad(s, a, a + 1, a + columns + 1, a + columns)
		end
	end
	return finish(s)
end

-- Taches d'occlusion moulées sur le sol ; spots = { { x, z, rayon } }
function Shapes.occlusion(spots: { { number } }, sampler: Sampler): Shape
	local s = empty()
	local cells = 6
	for _, spot in spots do
		local first = #s.v
		for i = 0, cells do
			for j = 0, cells do
				local u, v = i / cells, j / cells
				local p, n = sampler(spot[1] + (u * 2 - 1) * spot[3], spot[2] + (v * 2 - 1) * spot[3])
				vertex(s, p + n * 0.16, n, u, v)
			end
		end
		for i = 0, cells - 1 do
			for j = 1, cells do
				local a = first + i * (cells + 1) + j
				quad(s, a, a + 1, a + cells + 2, a + cells + 1)
			end
		end
	end
	return finish(s)
end

-- Rectangle horizontal, UV répétées tous les "tile" studs
function Shapes.plane(x: number, z: number, tile: number?): Shape
	local s = empty()
	local t = tile or 0
	local corners = {}
	for k, c in { { -1, -1 }, { 1, -1 }, { 1, 1 }, { -1, 1 } } do
		local u = if t > 0 then c[1] * x / 2 / t else (c[1] + 1) / 2
		local v = if t > 0 then c[2] * z / 2 / t else (c[2] + 1) / 2
		corners[k] = vertex(s, Vector3.new(c[1] * x / 2, 0, c[2] * z / 2), Vector3.yAxis, u, v)
	end
	quad(s, corners[1], corners[2], corners[3], corners[4])
	return finish(s)
end

-- Barre aux bords arrondis
local function bar(size: Vector3): Shape
	local s = empty()
	local function round(x: number): number
		return math.sign(x) * math.abs(x) ^ 0.4
	end
	grid(s, 9, 17, function(i, j)
		local polar, a = (i - 1) / 8 * math.pi, (j - 1) / 16 * math.pi * 2
		local ring = round(math.sin(polar))
		return Vector3.new(round(math.cos(polar)) / 2, ring * round(math.cos(a)) / 2, ring * round(math.sin(a)) / 2) * size, j / 17, i / 9
	end, function(p)
		return p / size
	end)
	return finish(s)
end
Shapes.bar = bar

-- Carrosserie : sections successives le long de la voiture, habitacle creusé
function Shapes.body(): Shape
	local s = empty()
	-- z, demi-largeur, bas, haut, creux de l'habitacle
	local sections = {
		{ -7.42, 0.004, 0.45, 0.454, 0 }, { -7.42, 2.3, -0.35, 1.25, 0 }, { -7.2, 2.62, -0.5, 1.42, 0 }, { -6.4, 2.82, -0.6, 1.58, 0 },
		{ -4.8, 2.92, -0.65, 1.72, 0 }, { -3, 3, -0.7, 1.82, 0 }, { -2.2, 3, -0.7, 1.84, 0 }, { -1.8, 3, -0.7, 1.84, 1.25 },
		{ -0.5, 3, -0.7, 1.72, 1.25 }, { 1.5, 3, -0.7, 1.68, 1.25 }, { 3.3, 3, -0.7, 1.8, 1.25 }, { 3.7, 3, -0.7, 1.86, 0 },
		{ 5.2, 2.92, -0.65, 1.8, 0 }, { 6.6, 2.78, -0.55, 1.6, 0 }, { 7.2, 2.6, -0.45, 1.4, 0 }, { 7.4, 2.3, -0.3, 1.2, 0 }, { 7.4, 0.004, 0.45, 0.454, 0 },
	}
	local columns = 48
	grid(s, #sections, columns + 1, function(i, j)
		local z, half, bottom, top, dip = table.unpack(sections[i])
		local a = (j - 1) / columns * math.pi * 2 - math.pi / 2
		local c, d = math.cos(a), math.sin(a)
		local x = math.sign(c) * math.abs(c) ^ 0.45 * half
		local y = (bottom + top) / 2 + math.sign(d) * math.abs(d) ^ 0.45 * (top - bottom) / 2
		local ao = math.clamp(0.45 + (y + 0.7) * 0.6, 0.45, 1) -- bas de caisse sombre
		if dip > 0 and d > 0 then
			local inside = math.clamp((0.93 - math.abs(x) / half) / 0.12, 0, 1)
			y -= dip * inside
			ao = 1 - 0.65 * inside
		end
		return Vector3.new(x, y, z), (j - 1) / columns, i / #sections, ao
	end, function(p)
		return Vector3.new(p.X, if p.Y > 0.4 then 2 else -2, if math.abs(p.Z) > 7.3 then p.Z * 4 else 0)
	end)
	return finish(s)
end

-- Aile au-dessus d'une roue, axe X, centrée sur le moyeu
function Shapes.fender(): Shape
	local s = empty()
	for _, layer in { { 2.35, 1 }, { 2.2, -1 } } do
		grid(s, 15, 7, function(i, j)
			local a = math.rad(8 + (i - 1) / 14 * 164)
			local x = (j - 1) / 6 * 2 - 1
			local r = layer[1] - math.abs(x) ^ 4 * 0.22
			return Vector3.new(x * 0.95, math.sin(a) * r, math.cos(a) * r), j / 7, i / 15, if layer[2] == 1 then 1 else 0.35
		end, function(p)
			return Vector3.new(0, p.Y, p.Z) * layer[2]
		end)
	end
	return finish(s)
end

local function revolve(profile: { { number } }, sides: number, ao: number): Shape
	local s = empty()
	local middleX, middleR = 0, 0
	for _, p in profile do
		middleX += p[1] / #profile
		middleR += p[2] / #profile
	end
	grid(s, #profile, sides + 1, function(i, j)
		local a = (j - 1) / sides * math.pi * 2
		return Vector3.new(profile[i][1], math.cos(a) * profile[i][2], math.sin(a) * profile[i][2]), (j - 1) / sides * 6, (i - 1) / (#profile - 1), ao
	end, function(p)
		local radial = Vector3.new(0, p.Y, p.Z)
		local r = radial.Magnitude
		return Vector3.new(p.X - middleX, 0, 0) + (if r > 0.01 then radial.Unit else Vector3.zero) * (r - middleR)
	end)
	return finish(s)
end

-- Pneu : rayon 1.8, largeur 1.4, axe X
function Shapes.tire(): Shape
	return revolve({
		{ -0.5, 1.15 }, { -0.66, 1.3 }, { -0.7, 1.5 }, { -0.64, 1.7 }, { -0.5, 1.79 }, { 0, 1.8 },
		{ 0.5, 1.79 }, { 0.64, 1.7 }, { 0.7, 1.5 }, { 0.66, 1.3 }, { 0.5, 1.15 }, { -0.5, 1.15 },
	}, 32, 1)
end

function Shapes.rim(): Shape
	local s = empty()
	merge(s, revolve({ { -0.6, 1.2 }, { -0.6, 1.02 }, { 0.6, 1.02 }, { 0.6, 1.2 }, { -0.6, 1.2 } }, 28, 0.9), CFrame.identity)
	merge(s, bar(Vector3.new(1.25, 0.6, 0.6)), CFrame.identity)
	for i = 1, 5 do
		merge(s, bar(Vector3.new(0.9, 1, 0.24)), CFrame.Angles(i * math.pi * 2 / 5, 0, 0) * CFrame.new(0, 0.6, 0))
	end
	return finish(s)
end

return Shapes
