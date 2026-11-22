// Shared configuration. Later stages read shapes and palettes from here.

export const THEME = {
  loadingBackground: "#050a1f", // dark navy loading screen
  sceneBackground: "#02040c",
};

// Morph order: DIAMOND -> CIRCLE -> PENTAGON -> SQUARE -> repeat
export const SHAPES = ["diamond", "circle", "pentagon", "square"];

export const PALETTES = {
  diamond: { primary: "#19e6e0", secondary: "#7ffbff" }, // cyan / turquoise
  circle: { primary: "#2f7bff", secondary: "#1ed6c4" }, // electric blue / teal
  pentagon: { primary: "#9a4dff", secondary: "#ff3fe0" }, // violet / magenta
  square: { primary: "#ffa31a", secondary: "#ff6a00" }, // amber / orange
};

// Vanishing-point crystal. Colors are fixed (icy blue/cyan) and do not follow the tunnel palette.
export const CRYSTAL = {
  blue: "#ff0040",
  cyan: "#b8002e",
  violet: "#653BFF",
  white: "#ffb3c6",
  distance: 60, // world units in front of the camera; constant, so it never gets closer
  height: 5, // full height of the gem in world units
  spinSpeed: 0.26, // rad/s
  pulseSpeed: 1.6, // rad/s
};

// Tunnel colors the player can pick or cycle through. `primary` drives ring glow, wall light and
// floor accents; `core` is the hot center of each neon line.
export const COLORS = {
  red: { primary: "#ff2d3d", core: "#ffb3ab" },
  yellow: { primary: "#ffcf1f", core: "#fff2a6" },
  green: { primary: "#2dff6e", core: "#bfffd0" },
  cyan: { primary: "#19e6e0", core: "#7ffbff" },
};
export const COLOR_ORDER = ["red", "yellow", "green", "cyan"]; // cycle order, then repeats

// Gameplay defaults (the lil-gui panel edits these live). Speeds are in "speed units";
// one unit is `speedUnit` world units per second.
export const GAMEPLAY = {
  startShape: "diamond",
  startColor: "cyan",
  autoCycle: true,
  idleSpeed: 2,
  activeSpeed: 4,
  speedUnit: 3.5,
  speedTimeConstant: 0.35, // seconds; how quickly speed eases toward its target
  lateralLimit: 1.3, // max sideways offset, world units (the floor is wider than this)
  lateralSpeed: 3, // max sideways speed, world units per second
  lateralTimeConstant: 0.15,
  cycleInterval: 5, // seconds of forward movement per color
  colorTransition: 1.2, // seconds to fade between colors
  shapeTransition: 1.1, // seconds to morph between shapes
};

// Tunnel (Stage 2). Frames are unit-sized shapes scaled by `radius`.
const RADIUS = 5;
const FLOOR_Y = -RADIUS * 0.45; // the floor cuts the shape; each frame ends where it meets the floor
export const TUNNEL = {
  radius: RADIUS, // frame circumradius, world units
  floorY: FLOOR_Y,
  eyeHeight: 1.3, // camera height above the floor
  frameCount: 30, // complete closed frames alive at once
  spacing: 2.5, // distance between frames
  ribbonWidth: 0.9, // neon ribbon width (core + glow)
  fogDensity: 0.01,
  panelLength: 5, // floor panel length; a multiple of `spacing`
};
export const TUNNEL_LENGTH = TUNNEL.frameCount * TUNNEL.spacing;
export const EYE_Y = TUNNEL.floorY + TUNNEL.eyeHeight;

// Ghost runner. The ghost is the light layer cut out of the reference artwork (ghost-light.png),
// drawn on a camera-facing quad and animated in a shader. Positions are in "screen-height units":
// 1 = half the screen height, origin = screen center, y up.
export const GHOST = {
  // Where the ghost sits inside the cut-out texture, in pixels of the original 1672x941 artwork.
  art: {
    x0: 180,
    y0: 425,
    w: 1024,
    h: 516,
    apexX: 1024,
    apexY: 442,
    imgH: 1041,
  },
  scale: 1.2, // 1 = same size relative to the screen height as in the reference image
  distance: 6, // quad distance in front of the camera (only affects draw order; size follows the field of view)
  headTop: -0.32, // apex of the head; the crystal's tip is at about -0.29, so it stays just clear
  headEnd: 0.32, // how far below the apex the head extends (this part never stretches)
  cyan: "#59dcff", // tint for the drifting particles
  blue: "#3a74ff",
  inner: "#e8fbff",
  stretchRun: 1.35, // how much longer the tail gets while running
  blurRun: 0.045, // motion smear along the tail while running
  driftAmp: 0.22, // idle left/right drift of the head
  runDriftFactor: 0.35, // drift amount left while running
  waveAmpIdle: 0.1, // sideways waves along the tail
  waveAmpRun: 0.28,
  runWaveSpeed: 2.6, // wave and flow speed multiplier while running
  runGlow: 0.25, // extra brightness while running
  riseTime: 0.35, // seconds to ease into running
  fallTime: 0.55, // seconds to ease back to idle
  particleIdleRate: 0.1, // drifting particle flow, relative
  particleRunRate: 0.45,
  tailLag: 0.9, // seconds of delay per unit of tail length (the tail follows the head's drift)
};

export const MUSIC = {
  normal: "/music/ambient.mp3",
  fast: "/music/gaming_audio.mp3",
};

export const AUDIO_CONFIG = {
  fastThreshold: 1.5,
  fadeSpeed: 0.5,
  normalVolume: 0.35,
  fastVolume: 0.4,
};
