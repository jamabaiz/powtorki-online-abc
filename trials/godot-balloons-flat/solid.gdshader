// A letter in fake 3D: for every pixel, a ray is followed through the letter, which is only a map of distances from its edges.
shader_type canvas_item;
render_mode unshaded;
uniform sampler2D map : filter_linear, repeat_disable;
uniform sampler2D mirror : filter_linear_mipmap, repeat_enable;
// The lower left corner of the letter in its own units, its size, and its place in the map.
uniform vec4 box;
uniform vec4 place;
// The square on the stage that holds the picture, and the way from the stage into the letter.
uniform vec2 spot;
uniform vec2 reach;
uniform float plane;
uniform vec3 eye;
uniform mat3 inward;
// For a piece of a letter: the points that share the letter among them.
uniform int piece = -1;
uniform vec2 seeds[6];
// Linear, as are all colours here until the layers are mixed.
uniform vec3 light;
uniform vec3 dark;
uniform float shade = 1.0;
uniform float glow = 0.0;
uniform float roughness = 0.5;
uniform float metal = 0.0;
uniform float coat = 0.0;
uniform float coat_roughness = 0.0;
uniform float opacity = 1.0;
uniform float shine = 1.0;
uniform bool neon = false;
const vec3 SUN = vec3(-0.3276, 0.5241, 0.7862);
const vec3 SUN_COLOR = vec3(1.0, 0.922, 0.791) * 0.4775;
varying vec2 q;

vec3 room(vec3 n) {
	vec3 sides = mix(vec3(0.866, 0.522, 0.655), vec3(0.715, 1.677, 1.721), step(0.0, n));
	return vec3(0.155 + 0.55 * dot(n * n, sides));
}
vec3 mirrored(vec3 d, float rough) {
	return 0.55 * min(vec3(3.0), textureLod(mirror, vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159265), 1.0 + 6.0 * sqrt(rough)).rgb);
}
float gloss(vec3 n, vec3 v, float rough) {
	vec3 h = normalize(v + SUN);
	float a = max(0.002, rough * rough), nh = max(0.0, dot(n, h)), nl = max(0.0, dot(n, SUN)), nv = max(0.05, dot(n, v));
	float d = nh * nh * (a * a - 1.0) + 1.0;
	return a * a / (d * d) * 0.5 / max(0.05, mix(2.0 * nl * nv, nl + nv, a)) * nl;
}

// How far a point is from the edge of a layer, seen from the front.
float edge(vec2 p, int layer) {
	vec2 inside = clamp(p, box.xy + 0.0052, box.xy + box.zw - 0.0052);
	vec2 k = (inside - box.xy) / box.zw;
	vec3 t = textureLod(map, place.xy + vec2(k.x, 1.0 - k.y) * place.zw, 0.0).rgb;
	float d = (layer == 0 ? 0.12 * t.r - 0.06 : layer == 1 ? 0.12 * t.g - 0.03 : 0.2 * t.b - 0.03) + distance(p, inside);
	if (piece >= 0) for (int i = 0; i < 6; i++) if (i != piece) d = max(d, dot(p - 0.5 * (seeds[i] + seeds[piece]), normalize(seeds[i] - seeds[piece])));
	return d;
}
// The layers: how deep the middle of each lies, half its thickness, and how round its edges are.
const vec3 LAYERS[3] = { vec3(0.02, 0.11, 0.035), vec3(-0.06, 0.05, 0.012), vec3(-0.09, 0.04, 0.012) };
float solid(vec3 p, int layer) {
	vec3 l = LAYERS[layer];
	vec2 w = vec2(edge(p.xy, layer), abs(p.z - l.x) - l.y) + l.z;
	return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - l.z;
}
vec3 facing(vec3 p, int layer) {
	vec3 l = LAYERS[layer];
	float g = 0.014;
	vec2 to = vec2(edge(p.xy + vec2(g, 0), layer) - edge(p.xy - vec2(g, 0), layer), edge(p.xy + vec2(0, g), layer) - edge(p.xy - vec2(0, g), layer));
	float z = p.z - l.x;
	vec2 w = vec2(edge(p.xy, layer), abs(z) - l.y) + l.z;
	vec3 n = w.x <= 0.0 || length(to) < 0.001 ? vec3(0, 0, z < 0.0 ? -1.0 : 1.0) : normalize(vec3(normalize(to) * w.x, max(w.y, 0.0) * sign(z)));
	// The front is slightly arched, so the room glides over it and its lower part is darker.
	return layer == 0 ? normalize(n + vec3(p.xy * vec2(0.35, 0.75), 0)) : n;
}

vec4 layer_of(int layer, vec3 from, vec3 way, float pixel, vec3 seen) {
	vec3 l = LAYERS[layer];
	vec3 low = vec3(box.xy, l.x - l.y), high = vec3(box.xy + box.zw, l.x + l.y);
	vec3 a = (low - from) / way, b = (high - from) / way;
	vec3 near = min(a, b), far = max(a, b);
	float t = max(near.x, max(near.y, near.z)), end = min(far.x, min(far.y, far.z));
	if (t > end) return vec4(0.0);
	float best = 1.0, at = t;
	for (int i = 0; i < 14; i++) {
		float d = solid(from + way * t, layer);
		if (d < best) { best = d; at = t; }
		if (d < 0.0006) break;
		t += d;
		if (t > end) break;
	}
	float cover = clamp(1.0 - best / pixel, 0.0, 1.0);
	if (cover <= 0.0) return vec4(0.0);
	vec3 p = from + way * at;
	vec3 n = normalize(facing(p, layer) * inward);
	if (dot(n, seen) < 0.0) n = normalize(n - seen * dot(n, seen) * 1.01);
	vec3 color = layer == 0 ? mix(dark, light, smoothstep(-0.5, 0.5, p.y)) * shade : layer == 1 ? vec3(1.0) : vec3(0.0242, 0.0103, 0.1022);
	if (layer == 1 && neon) return vec4(light, cover);
	bool body = layer == 0;
	float rough = body ? roughness : 0.6, m = body ? metal : 0.0, c = body ? coat : 0.0;
	float rim = pow(1.0 - clamp(dot(seen, n), 0.0, 1.0), 5.0);
	vec3 bounce = reflect(-seen, n), f = mix(vec3(0.04), color, m);
	vec3 sum = color * ((body ? glow : 0.0) + room(n) * (1.0 - m) + SUN_COLOR * max(0.0, dot(n, SUN)) * (1.0 - m))
		+ mirrored(bounce, rough) * (body ? shine : 1.0) * mix(vec3(0.04 + 0.4 * rim * (1.0 - rough)), color, m)
		+ SUN_COLOR * f * gloss(n, seen, rough);
	if (c > 0.0) sum += c * (mirrored(bounce, coat_roughness) * (0.04 + 0.96 * rim) + SUN_COLOR * 0.04 * gloss(n, seen, coat_roughness));
	return vec4(sum, cover * (body ? opacity : 1.0));
}

void vertex() { q = VERTEX; }
void fragment() {
	vec3 point = vec3(spot + q * reach, plane);
	vec3 way = inward * (point - eye);
	// The letter is at the origin of its own space; `spot` and `eye` are already given from there.
	vec3 from = inward * eye;
	float far = length(way);
	float pixel = length(dFdx(q) * reach) * far / distance(point, eye);
	way = normalize(way);
	way += step(abs(way), vec3(1e-5)) * 1e-5;
	vec3 seen = normalize(eye - point);
	vec4 sum = vec4(0.0);
	bool behind = way.z > 0.0;
	for (int i = 0; i < 3; i++) {
		vec4 c = layer_of(behind ? 2 - i : i, from, way, pixel, seen);
		// Mixed as the screen would mix them, which keeps clear letters bright.
		vec3 rgb = min(c.rgb, vec3(1.0));
		rgb = mix(rgb * 12.92, 1.055 * pow(rgb, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, rgb));
		sum += vec4(rgb * c.a, c.a) * (1.0 - sum.a);
		if (sum.a > 0.996) break;
	}
	if (sum.a < 0.0052) discard;
	COLOR = vec4(sum.rgb / sum.a, sum.a);
}
