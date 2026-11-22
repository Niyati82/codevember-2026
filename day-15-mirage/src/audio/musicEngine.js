// Background music engine: two looping tracks (calm ambient, energetic gaming) with smooth crossfades.
//
//  - Each track plays through its own Web Audio GainNode. (iPhones/iPads ignore audio.volume, so
//    a plain volume fade would not work there; gain nodes work everywhere.)
//  - A track that fades out is PAUSED, not stopped, so when it comes back it resumes from where it left off.
//  - Fades are interruptible: tapping the key quickly just reverses the fade, with no restart or click.
//  - Browsers block sound until the first user gesture, so nothing plays until unlock() succeeds.
//
// No React and no DOM globals are used directly, so this can be tested with fake audio objects.

export const MUSIC = {
  ambient: { volume: 0.35 }, // the ambient master is loud (-12 LUFS), so it is trimmed to sit behind the action track
  gaming: { volume: 0.55 }, // gaming master is about -14.6 LUFS
  ambientFadeOut: 2.5, // seconds: ambient leaves slowly when you start moving faster
  gamingFadeIn: 1.5,
  gamingFadeOut: 1.5,
  ambientFadeIn: 2.5, // ambient comes back slowly when you let go
  masterFade: 0.5, // the music button's fade
  restartGamingOnPress: false, // true = the gaming track starts from the beginning on every press
};

const NAMES = ["ambient", "gaming"];

export function createMusicEngine(opts) {
  const { AudioContextClass, createAudio, urls } = opts;
  const cfg = { ...MUSIC, ...(opts.cfg || {}) };
  const setTimer = opts.setTimeoutFn || ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = opts.clearTimeoutFn || ((id) => clearTimeout(id));
  const warn = opts.warn || ((...a) => console.warn(...a));

  let ctx = null;
  let master = null;
  let tracks = null;
  let started = false; // audio is allowed and running
  let enabled = true; // the on/off button
  let forward = false; // is the forward key held
  let disposed = false;
  let applied = null; // 'ambient' | 'gaming' | 'off' | null: what the audio is currently doing
  const listeners = new Set();

  const getState = () => ({ started, enabled, waiting: enabled && !started });
  const emit = () => {
    const s = getState();
    listeners.forEach((fn) => fn(s));
  };

  function init() {
    ctx = new AudioContextClass();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    tracks = {};
    for (const name of NAMES) {
      const el = createAudio(urls[name]);
      el.loop = true;
      el.preload = "auto";
      if (el.addEventListener)
        el.addEventListener("error", () =>
          warn(`Background music: could not load the ${name} track.`)
        );
      const src = ctx.createMediaElementSource(el);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(gain);
      gain.connect(master);
      tracks[name] = { el, src, gain, pauseTimer: null, wantOff: true };
    }
  }

  // Smoothly moves a parameter to `target`, starting from wherever it is right now.
  function fade(param, target, seconds) {
    const t = ctx.currentTime;
    const v = param.value;
    param.cancelScheduledValues(t);
    param.setValueAtTime(v, t);
    if (seconds <= 0) param.setValueAtTime(target, t);
    else param.setTargetAtTime(target, t, seconds / 4); // reaches ~98% after `seconds`
  }

  function safePlay(el) {
    const p = el.play();
    if (p && p.catch)
      p.catch((err) => warn("Background music could not start:", err));
  }

  function fadeIn(name, seconds) {
    const tr = tracks[name];
    if (tr.pauseTimer) {
      clearTimer(tr.pauseTimer); // it was on its way out: keep playing
      tr.pauseTimer = null;
    }
    tr.wantOff = false;
    if (tr.el.paused) {
      if (name === "gaming" && cfg.restartGamingOnPress) tr.el.currentTime = 0;
      safePlay(tr.el); // resumes from where it was paused
    }
    fade(tr.gain.gain, cfg[name].volume, seconds);
  }

  function fadeOut(name, seconds) {
    const tr = tracks[name];
    if (tr.wantOff) return; // already fading out, or already silent
    tr.wantOff = true;
    fade(tr.gain.gain, 0, seconds);
    tr.pauseTimer = setTimer(() => {
      tr.pauseTimer = null;
      if (!tr.wantOff || disposed) return;
      tr.el.pause(); // keep the position, so it can resume later
      tr.gain.gain.cancelScheduledValues(ctx.currentTime);
      tr.gain.gain.setValueAtTime(0, ctx.currentTime);
    }, seconds * 1000 + 80);
  }

  function apply() {
    if (!started || disposed) return;
    const want = !enabled ? "off" : forward ? "gaming" : "ambient";
    if (want === applied) return;
    const prev = applied;
    applied = want;
    if (want === "off") {
      fade(master.gain, 0, cfg.masterFade);
      NAMES.forEach((n) => fadeOut(n, cfg.masterFade));
      return;
    }
    if (prev === null || prev === "off") fade(master.gain, 1, cfg.masterFade);
    const toGaming = want === "gaming";
    fadeIn(want, toGaming ? cfg.gamingFadeIn : cfg.ambientFadeIn);
    fadeOut(
      toGaming ? "ambient" : "gaming",
      toGaming ? cfg.ambientFadeOut : cfg.gamingFadeOut
    );
  }

  return {
    getState,
    isStarted: () => started,
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    // Call from a user gesture (key press, click, touch). Resolves true once audio is running.
    async unlock() {
      if (disposed) return false;
      if (!ctx) init();
      try {
        await ctx.resume();
      } catch (e) {
        /* stays suspended; the next gesture tries again */
      }
      if (disposed || ctx.state !== "running") return false;
      if (!started) {
        started = true;
        applied = null;
        apply();
        emit();
      }
      return true;
    },

    // The forward key (Up Arrow / W), read from the existing game input.
    setForward(v) {
      forward = !!v;
      apply();
    },

    // The music button.
    setEnabled(v) {
      enabled = !!v;
      apply();
      emit();
    },

    dispose() {
      disposed = true;
      listeners.clear();
      if (!tracks) return;
      for (const name of NAMES) {
        const tr = tracks[name];
        if (tr.pauseTimer) clearTimer(tr.pauseTimer);
        tr.el.pause();
        if (tr.el.removeAttribute) tr.el.removeAttribute("src");
        if (tr.el.load) tr.el.load();
        if (tr.src.disconnect) tr.src.disconnect();
        if (tr.gain.disconnect) tr.gain.disconnect();
      }
      if (master && master.disconnect) master.disconnect();
      if (ctx && ctx.close) ctx.close().catch(() => {});
    },
  };
}
