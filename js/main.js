import { TrenchEnvironment } from "./environment.js";

const LOGICAL_WIDTH = 960;
const LOGICAL_HEIGHT = 540;

function initGame() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Could not find #game-canvas element.");
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize 2D rendering context.");
  }

  const environment = new TrenchEnvironment(LOGICAL_WIDTH, LOGICAL_HEIGHT);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let lastTime = performance.now();

  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    environment.update(dt);
    environment.render(ctx);

    requestAnimationFrame(loop);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(loop);
}

document.addEventListener("DOMContentLoaded", initGame);
