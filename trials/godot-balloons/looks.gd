## The four themes: colours, letters and motion. The numbers are those of the web game.
class_name Looks

const THEMES := ["pastoral", "disco", "space", "underwater"]
const NEON: Array[Color] = [Color("#ff5fb8"), Color("#45e0ff"), Color("#ffe45c"), Color("#8dff8a")]
## The light and the dark colour of a letter.
const PALETTE := [
	[Color("#ff7a59"), Color("#e8114a")], [Color("#ffd23f"), Color("#ff8800")], [Color("#7be05a"), Color("#0f9d4c")],
	[Color("#4cc9ff"), Color("#1560f0")], [Color("#ff7ad9"), Color("#c9128f")], [Color("#b48bff"), Color("#6420d8")], [Color("#3fe0bd"), Color("#00808c")],
]
const LOOKS := {
	pastoral = { sky = Color("#a5d9f5"), sun = Color("#ffd35c"), sun_at = Vector2(5.2, 3), strip = Color("#2f78b0"), layers = [Color("#86c0e6"), Color("#d6eefb"), Color("#ffffff")],
		font = "fredoka", finish = "enamel", exit = "puzzle", pace = 1.0, sway = 1.0, gravity = 6.5, scraps = [] },
	disco = { sky = Color("#2c1f63"), sun = Color("#d9d4ff"), sun_at = Vector2(4.6, 2.7), strip = Color("#140c36"), layers = [Color("#443089"), Color("#352374"), Color("#241758")],
		font = "block", finish = "neon", exit = "confetti", pace = 1.6, sway = 1.2, gravity = 6.5, scraps = NEON },
	space = { sky = Color("#141b4d"), sun = Color("#ff9a5e"), sun_at = Vector2(4.6, 2.7), strip = Color("#0c1033"), layers = [Color("#6f6bb3"), Color("#524f96"), Color("#383775")],
		font = "slab", finish = "metal", exit = "flip", pace = 0.5, sway = 1.9, gravity = 1.3, scraps = [Color("#ffe9a8"), Color.WHITE] },
	underwater = { sky = Color("#43b4d3"), sun = Color("#d8f6ff"), sun_at = Vector2(4.6, 2.7), strip = Color("#b98a4e"), layers = [Color("#2f95bd"), Color("#2179a3"), Color("#175f87")],
		font = "plump", finish = "jelly", exit = "leap", pace = 0.8, sway = 1.4, gravity = -5.0, scraps = [Color.WHITE, Color("#d8f6ff"), Color.WHITE], bubbles = true },
}
## How long the next balloon waits after each exit.
const CLEARS := { leap = 0.5, puzzle = 0.75, confetti = 0.35, flip = 0.75 }
const FINISHES := {
	enamel = { roughness = 0.38, coat = 0.5, coat_roughness = 0.25 },
	neon = { roughness = 0.38, coat = 1.0, coat_roughness = 0.25, shade = 0.5, glow = 0.25 },
	metal = { roughness = 0.2, metal = 0.8, shine = 1.8, glow = 0.18 },
	jelly = { roughness = 0.04, coat = 1.0, coat_roughness = 0.03, glow = 0.22, opacity = 0.8 },
}

static func colors_of(i: int) -> Array: return PALETTE[i % PALETTE.size()]
static func next(theme: String) -> String: return THEMES[(THEMES.find(theme) + 1) % THEMES.size()]
static func ease_in(k: float) -> float: return k * k * k
static func ease_out(k: float) -> float: return 1 - pow(1 - k, 3)
## Overshoots once and settles.
static func ease_back(k: float) -> float: return 1 + 2.2 * pow(k - 1, 3) + 1.2 * pow(k - 1, 2)
