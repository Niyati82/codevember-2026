import { GAMEPLAY } from '../config/constants'

// One plain mutable object holds all live gameplay state. The per-frame controller and the
// lil-gui panel read and write it directly, so nothing here goes through React state and
// the animation never triggers a re-render.
export function createGameState() {
  const listeners = { color: new Set() }
  return {
    // Edited by lil-gui, read every frame.
    settings: {
      shape: GAMEPLAY.startShape,
      color: GAMEPLAY.startColor,
      autoCycle: GAMEPLAY.autoCycle,
      idleSpeed: GAMEPLAY.idleSpeed,
      activeSpeed: GAMEPLAY.activeSpeed,
      colorTransition: GAMEPLAY.colorTransition,
      cycleInterval: GAMEPLAY.cycleInterval,
    },
    // Written by the keyboard module.
    input: { forward: false, left: false, right: false },
    // Written by the controller.
    runtime: { speed: GAMEPLAY.idleSpeed, travel: 0, lateral: 0, lateralVel: 0, colorTimer: 0 },
    // The controller announces automatic color changes so the GUI can refresh its dropdown.
    on(event, fn) {
      listeners[event].add(fn)
      return () => listeners[event].delete(fn)
    },
    emit(event) {
      listeners[event].forEach((fn) => fn())
    },
  }
}

export const game = createGameState()
