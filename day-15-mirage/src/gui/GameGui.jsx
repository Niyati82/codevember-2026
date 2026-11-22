import { useEffect } from "react";
import GUI from "lil-gui";
import { game } from "../gameplay/gameState";

// Small control panel. It edits the shared `game.settings` object directly; the per-frame
// controller reads those values, so changes show up on the next frame with no scene rebuild.
export default function GameGui() {
  useEffect(() => {
    const s = game.settings;
    const gui = new GUI({ title: "MIRAGE", width: 220 });
    gui.domElement.classList.add("glossy-gui");

    const tunnel = gui.addFolder("Tunnel");
    tunnel
      .add(s, "shape", {
        Diamond: "diamond",
        Circle: "circle",
        Pentagon: "pentagon",
        Square: "square",
      })
      .name("Shape");
    const colorCtrl = tunnel
      .add(s, "color", {
        Red: "red",
        Yellow: "yellow",
        Green: "green",
        Cyan: "cyan",
      })
      .name("Color");
    tunnel.add(s, "autoCycle").name("Auto color cycle");

    const speed = gui.addFolder("Speed");
    speed.add(s, "idleSpeed", 0.5, 10, 0.1).name("Idle"); // min 0.5: the tunnel never stops
    speed.add(s, "activeSpeed", 0.5, 10, 0.1).name("Active");

    const timing = gui.addFolder("Color timing");
    timing.add(s, "colorTransition", 0.1, 4, 0.1).name("Transition (s)");
    timing.add(s, "cycleInterval", 1, 15, 0.5).name("Cycle every (s)");

    // Hand keyboard focus back to the scene after a control is used, so W / arrows keep working.
    gui.onFinishChange(() => {
      const el = document.activeElement;
      if (el && el !== document.body && typeof el.blur === "function")
        el.blur();
    });

    // When the cycle changes the color, show it in the dropdown.
    const offColor = game.on("color", () => colorCtrl.updateDisplay());

    if (window.matchMedia("(max-width: 600px)").matches) gui.close();

    return () => {
      offColor();
      gui.destroy();
    };
  }, []);

  return null;
}
