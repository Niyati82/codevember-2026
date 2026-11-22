// Keyboard input: W / Up = forward, A / Left and D / Right = sideways.
// Uses event.code, so it works on any keyboard layout. Arrow keys are blocked from scrolling the page.

const FORWARD = ['KeyW', 'ArrowUp']
const LEFT = ['KeyA', 'ArrowLeft']
const RIGHT = ['KeyD', 'ArrowRight']
const TRACKED = new Set([...FORWARD, ...LEFT, ...RIGHT])
const NO_SCROLL = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
const TEXT_INPUT_TYPES = new Set(['text', 'number', 'search', 'email', 'url', 'password', 'tel'])

// Don't steal keys while someone is typing into a field (for example a lil-gui number box).
function isTyping(e) {
  const t = e.target
  if (!t || !t.tagName) return false
  if (t.isContentEditable || t.tagName === 'TEXTAREA') return true
  return t.tagName === 'INPUT' && TEXT_INPUT_TYPES.has((t.type || 'text').toLowerCase())
}

/**
 * Starts listening and returns a function that removes every listener.
 * `input` is the shared { forward, left, right } object that gets updated.
 */
export function attachKeyboard(input, target = globalThis.window, doc = globalThis.document) {
  const down = new Set()
  const any = (codes) => codes.some((c) => down.has(c))
  const sync = () => {
    input.forward = any(FORWARD)
    input.left = any(LEFT)
    input.right = any(RIGHT)
  }

  const onKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return
    if (NO_SCROLL.has(e.code)) e.preventDefault()
    if (TRACKED.has(e.code)) {
      down.add(e.code)
      sync()
    }
  }
  const onKeyUp = (e) => {
    if (TRACKED.has(e.code)) {
      down.delete(e.code)
      sync()
    }
  }
  // Releasing a key while another window has focus never fires keyup, so clear everything.
  const reset = () => {
    down.clear()
    sync()
  }
  const onVisibility = () => {
    if (doc && doc.hidden) reset()
  }

  target.addEventListener('keydown', onKeyDown)
  target.addEventListener('keyup', onKeyUp)
  target.addEventListener('blur', reset)
  if (doc) doc.addEventListener('visibilitychange', onVisibility)

  return () => {
    target.removeEventListener('keydown', onKeyDown)
    target.removeEventListener('keyup', onKeyUp)
    target.removeEventListener('blur', reset)
    if (doc) doc.removeEventListener('visibilitychange', onVisibility)
    reset()
  }
}
