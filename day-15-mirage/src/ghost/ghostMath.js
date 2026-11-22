// Idle drift of the ghost's head. The same formula runs in the shader (for the tail, with a
// time delay along its length) and here (for the head glow sprites), so they always agree.
export const DRIFT = { a1: 0.5, f1: 0.45, a2: 0.22, f2: 0.97, p2: 1.3 }

export function ghostDrift(t) {
  return DRIFT.a1 * Math.sin(t * DRIFT.f1) + DRIFT.a2 * Math.sin(t * DRIFT.f2 + DRIFT.p2)
}

