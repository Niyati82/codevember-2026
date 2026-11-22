import React, { useEffect, useState } from "react";
import { THEME } from "../config/constants";

function InstructionUi() {
  const [visible, setVisible] = useState(false);
  const [display, setDisplay] = useState(true);

  const [showSecondInstruction, setShowSecondInstruction] = useState(false);
  const [secondVisible, setSecondVisible] = useState(false);

  useEffect(() => {
    // Fade in first instruction
    const showTimer = setTimeout(() => {
      setVisible(true);
    }, 100);

    // Start fading out first instruction after 5 seconds
    const fadeTimer = setTimeout(() => {
      setVisible(false);
    }, 5000);

    // Remove first instruction and trigger second instruction
    const hideTimer = setTimeout(() => {
      setDisplay(false);
      setShowSecondInstruction(true);
    }, 6000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  // Fade in second instruction after it is rendered
  useEffect(() => {
    if (!showSecondInstruction) return;

    const timer = setTimeout(() => {
      setSecondVisible(true);
    }, 100);

    return () => clearTimeout(timer);
  }, [showSecondInstruction]);

  return (
    <>
      {/* First instruction */}
      <div
        style={{
          display: display ? "block" : "none",
          backgroundColor: THEME.sceneBackground,
          left: "50%",
          bottom: "2%",
          transform: "translate(-50%, -50%)",
          position: "absolute",
          zIndex: 1000,
          color: "#dee2e6",
          padding: "0.8em",
          borderRadius: "0.5em",
          fontSize: "1.2em",
          pointerEvents: "none",
          textAlign: "center",
          fontWeight: "normal",
          opacity: visible ? 1 : 0,
          transition: "opacity 1s ease",
        }}
      >
        Let's help the ghost find its way to the Crystal! Use ↑ (Up Arrow Key)
        to move towards the Crystal.
      </div>

      {/* Second instruction */}
      {showSecondInstruction && (
        <div
          style={{
            backgroundColor: THEME.sceneBackground,
            left: "2%",
            bottom: "2%",
            position: "absolute",
            zIndex: 1000,
            color: "#dee2e6",
            padding: "0.8em",
            borderRadius: "0.5em",
            fontSize: "0.9em",
            pointerEvents: "none",
            textAlign: "center",
            fontWeight: "normal",
            opacity: secondVisible ? 1 : 0,
            transition: "opacity 1s ease",
          }}
        >
          Press ↑ (Up Arrow Key) to move towards the Crystal
        </div>
      )}
    </>
  );
}

export default InstructionUi;
