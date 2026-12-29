import { TrenchEnvironment } from "./environment.js";
import { GameState, GameStateManager } from "./gameState.js";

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
  const stateManager = new GameStateManager(GameState.MENU);

  // UI elements
  const hud = document.getElementById("hud");
  const overlays = {
    [GameState.MENU]: document.getElementById("overlay-menu"),
    [GameState.PAUSED]: document.getElementById("overlay-paused"),
    [GameState.VICTORY]: document.getElementById("overlay-victory"),
    [GameState.GAME_OVER]: document.getElementById("overlay-gameover"),
  };

  // Sync overlays & HUD with active game state
  stateManager.subscribe((state) => {
    hud.classList.toggle("hidden", state !== GameState.PLAYING);
    for (const [key, el] of Object.entries(overlays)) {
      el.classList.toggle("hidden", key !== state);
    }
  });

  // Button bindings
  document.getElementById("btn-start").addEventListener("click", () => stateManager.start());
  document.getElementById("btn-pause").addEventListener("click", () => stateManager.pause());
  document.getElementById("btn-resume").addEventListener("click", () => stateManager.resume());
  document.getElementById("btn-restart-victory").addEventListener("click", () => stateManager.start());
  document.getElementById("btn-restart-gameover").addEventListener("click", () => stateManager.start());
  document.getElementById("btn-menu-from-pause").addEventListener("click", () => stateManager.returnToMenu());
  document.getElementById("btn-menu-from-victory").addEventListener("click", () => stateManager.returnToMenu());
  document.getElementById("btn-menu-from-gameover").addEventListener("click", () => stateManager.returnToMenu());

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" || e.key.toLowerCase() === "p") {
      stateManager.togglePause();
    } else if (
      (e.key === "Enter" || e.key === " ") &&
      stateManager.is(GameState.MENU)
    ) {
      e.preventDefault();
      stateManager.start();
    }
  });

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

    // Keep animating backdrop on menu; freeze simulation while paused
    if (!stateManager.is(GameState.PAUSED)) {
      environment.update(dt);
    }
    environment.render(ctx);

    requestAnimationFrame(loop);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(loop);
}

document.addEventListener("DOMContentLoaded", initGame);
