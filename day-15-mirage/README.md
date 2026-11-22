# Glossy

Endless neon geometric tunnel (React + Vite + React Three Fiber).

## Run

Requires Node 20.19+ (Vite 7).

    npm install
    npm run dev

If npm reports a peer-dependency conflict, check the current peer ranges with
`npm view @react-three/fiber peerDependencies` and `npm view @react-three/drei peerDependencies`
and align `react`, `three` and the two packages to them.

## Controls

| Input | Action |
| --- | --- |
| W / Up Arrow | Move forward (speed eases from idle 2 up to 4) |
| A / Left, D / Right | Drift sideways (subtle, clamped) |
| Release | Speed eases back to idle; the tunnel never stops |

Colors cycle RED, YELLOW, GREEN, CYAN every 5 seconds **only while forward is held**. Releasing forward
freezes the color and resets the timer; resuming starts a fresh 5 seconds.

The lil-gui panel (top right) controls shape, color, auto-cycle, idle/active speed, color transition
time and cycle interval, all live.

Speeds are in "speed units": one unit is 12.5 world units per second (`GAMEPLAY.speedUnit`).
Defaults live in `GAMEPLAY` in `src/config/constants.js`.

## Structure

- `src/gameplay/` - keyboard, motion, color director, shape morph, per-frame controller, shared state
- `src/gui/` - lil-gui panel
- `src/tunnel/` - frames, walls, floor, reflections (shape and color are shader uniforms)
- `src/crystal/` - vanishing-point crystal
- `src/ghost/` - ghost runner (the reference artwork's light, `ghost-light.png`, animated in a shader on a camera-facing quad; reads the forward key, never changes movement)
- `src/core/` - preload, cache

## Status

- Stage 1: setup, loading screen, preload/warm-up pipeline.
- Crystal target at the vanishing point (solid faceted glass).
- Stage 2: neon frame tunnel, polished floor strip with soft reflections, fast continuous travel.
- Ghost runner: the ghost from the reference image (cut out as pure light, so it stays see-through), in the tunnel foreground with its head toward the crystal and its tail toward the viewer. Idle: slow drift, flowing ripple. Forward held: tail stretches and smears, glow and particles rise; eases back on release. Tune in `GHOST` in `src/config/constants.js`.
- Gameplay: keyboard movement, speed ramps, color cycling, live shape morphing, lil-gui controls.
