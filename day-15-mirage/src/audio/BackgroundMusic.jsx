import { useCallback, useEffect, useRef, useState } from "react";
import { game } from "../gameplay/gameState";
import { createMusicEngine } from "./musicEngine";
import ambientUrl from "./music/slow_ambient.mp3";
import gamingUrl from "./music/fast_ambient.mp3";
import "../styles/global.css";

// Background music with a music on/off button (bottom right).
//   - slow_ambient plays quietly in the background.
//   - While forward is held (Up Arrow / W: the existing `game.input.forward` flag, read only),
//     slow_ambient fades out and gaming_audio fades in. On release it swaps back, and slow_ambient
//     resumes from where it stopped.
//   - Browsers block sound until the first key press or click, so it starts at that moment
//     (immediately on mount if the browser already allows it).

const PREF_KEY = "glossy-music";
const readPref = () => {
  try {
    return localStorage.getItem(PREF_KEY) !== "off";
  } catch {
    return true;
  }
};
const writePref = (on) => {
  try {
    localStorage.setItem(PREF_KEY, on ? "on" : "off");
  } catch {
    /* storage unavailable: the preference just won't persist */
  }
};

const FORWARD_KEYS = new Set(["ArrowUp", "KeyW"]);
const GESTURES = ["pointerdown", "mousedown", "touchend", "keydown", "click"];

export default function BackgroundMusic() {
  const engineRef = useRef(null);
  const [ui, setUi] = useState({ enabled: true, waiting: true });

  useEffect(() => {
    const engine = createMusicEngine({
      AudioContextClass: window.AudioContext || window.webkitAudioContext,
      createAudio: (url) => new Audio(url),
      urls: { ambient: ambientUrl, gaming: gamingUrl },
    });
    engineRef.current = engine;
    engine.setEnabled(readPref());
    engine.setForward(game.input.forward);
    const off = engine.onChange(setUi);
    setUi(engine.getState());

    // The first key press / click / touch unlocks audio. If that gesture is the forward key itself,
    // start straight on the gaming track (the game's own key handler has not run yet at this point).
    const removeGestures = () =>
      GESTURES.forEach((g) => window.removeEventListener(g, onGesture, true));
    function onGesture(e) {
      if (
        e.target &&
        e.target.closest &&
        e.target.closest("[data-music-toggle]")
      )
        return; // the button handles its own click
      engine.setForward(
        game.input.forward || (e.type === "keydown" && FORWARD_KEYS.has(e.code))
      );
      engine.unlock().then((ok) => ok && removeGestures());
    }
    GESTURES.forEach((g) => window.addEventListener(g, onGesture, true));

    // If the browser already allows audio for this page, start right away.
    const ua = navigator.userActivation;
    if (!ua || ua.hasBeenActive)
      engine.unlock().then((ok) => ok && removeGestures());

    // Follow the forward key. Cheap: one boolean compare every 50 ms, and no React re-render.
    const timer = setInterval(() => engine.setForward(game.input.forward), 50);

    return () => {
      clearInterval(timer);
      removeGestures();
      off();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const toggle = useCallback((e) => {
    const engine = engineRef.current;
    if (!engine) return;
    const next = !engine.getState().enabled;
    writePref(next);
    engine.setForward(game.input.forward);
    engine.setEnabled(next);
    if (next) engine.unlock(); // this click is a user gesture, so it can start the audio
    e.currentTarget.blur(); // keep keyboard focus on the game (arrow keys, space)
  }, []);

  const on = ui.enabled;
  const title = !on
    ? "Music off"
    : ui.waiting
    ? "Music on (starts at your first key press or click)"
    : "Music on";

  return (
    <button
      type="button"
      data-music-toggle
      className={`music-btn${on ? "" : " music-btn--off"}${
        on && ui.waiting ? " music-btn--waiting" : ""
      }`}
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? "Turn music off" : "Turn music on"}
      title={title}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5H4z" fill="currentColor" />
        {on ? (
          <>
            <path
              d="M15.8 9a4.2 4.2 0 0 1 0 6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M18.3 6.5a7.7 7.7 0 0 1 0 11"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </>
        ) : (
          <path
            d="M16 9.5l5 5M21 9.5l-5 5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        )}
      </svg>
    </button>
  );
}
