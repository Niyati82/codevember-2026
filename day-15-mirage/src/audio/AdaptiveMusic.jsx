import React, { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { game } from "../game/gameState";
import { MUSIC } from "../config/constants";



export default function AdaptiveMusic({ active }) {
  const audioRef = useRef(null);
  const targetRef = useRef("normal");
  const startedRef = useRef(false);

  useEffect(() => {
    const normal = new Audio(MUSIC.normal);
    const fast = new Audio(MUSIC.fast);

    normal.loop = true;
    fast.loop = true;

    normal.volume = 0;
    fast.volume = 0;

    normal.preload = "auto";
    fast.preload = "auto";

    audioRef.current = { normal, fast };

    return () => {
      normal.pause();
      fast.pause();

      normal.src = "";
      fast.src = "";

      audioRef.current = null;
      startedRef.current = false;
    };
  }, []);

  useFrame((_, delta) => {
    if (!active || !audioRef.current) return;

    const { normal, fast } = audioRef.current;

    // Current player speed
    const speed = game.runtime.currentSpeed ?? 0;

    // Determine which music should play
    const target = speed >= AUDIO_CONFIG.fastThreshold ? "fast" : "normal";

    targetRef.current = target;

    // Start audio on the first valid gameplay movement,
    // avoiding browser autoplay restrictions.
    if (!startedRef.current && game.input.forward) {
      normal.play().catch(() => {});
      fast.play().catch(() => {});
      startedRef.current = true;
    }

    if (!startedRef.current) return;

    // Crossfade smoothly between tracks
    const fade = AUDIO_CONFIG.fadeSpeed * delta;

    const normalTarget = target === "normal" ? AUDIO_CONFIG.normalVolume : 0;

    const fastTarget = target === "fast" ? AUDIO_CONFIG.fastVolume : 0;

    normal.volume +=
      Math.sign(normalTarget - normal.volume) *
      Math.min(fade, Math.abs(normalTarget - normal.volume));

    fast.volume +=
      Math.sign(fastTarget - fast.volume) *
      Math.min(fade, Math.abs(fastTarget - fast.volume));
  });

  return null;
}
