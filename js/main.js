import { TrenchEnvironment } from "./environment.js";
import { GameState, GameStateManager } from "./gameState.js";
import { Player } from "./player.js";
import { PantographRig } from "./pantograph.js";
import { TwoNodeLinkage } from "./linkageSystem.js";
import { BlueprintScaler } from "./blueprint.js";
import { BlueprintTracer } from "./blueprintTracer.js";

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

  const chamberBounds = {
    minX: 108,
    maxX: LOGICAL_WIDTH - 108,
    minY: 28,
    maxY: 468,
  };

  const environment = new TrenchEnvironment(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  const stateManager = new GameStateManager(GameState.MENU);
  const pantograph = new PantographRig(LOGICAL_WIDTH / 2, 28, 350);
  const linkage = new TwoNodeLinkage(chamberBounds);
  const blueprint = new BlueprintScaler(LOGICAL_WIDTH / 2, 315, 150);
  const tracer = new BlueprintTracer(LOGICAL_WIDTH / 2, 315);
  const player = new Player(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 40, chamberBounds);

  // Input state
  const input = {
    keys: new Set(),
    mouse: { x: LOGICAL_WIDTH / 2, y: LOGICAL_HEIGHT / 2, active: false },
  };

  function toLogicalCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
      y: ((clientY - rect.top) / rect.height) * LOGICAL_HEIGHT,
    };
  }

  // UI elements
  const hud = document.getElementById("hud");
  const btnFriction = document.getElementById("btn-friction");
  let highFriction = false;

  function setHighFriction(enabled) {
    highFriction = enabled;
    btnFriction.textContent = enabled ? "Friction: High" : "Friction: Normal";
    btnFriction.classList.toggle("active", enabled);
  }

  btnFriction.addEventListener("click", () => setHighFriction(!highFriction));
  const overlays = {
    [GameState.MENU]: document.getElementById("overlay-menu"),
    [GameState.PAUSED]: document.getElementById("overlay-paused"),
    [GameState.VICTORY]: document.getElementById("overlay-victory"),
    [GameState.GAME_OVER]: document.getElementById("overlay-gameover"),
  };

  // Sync overlays & HUD with active game state
  stateManager.subscribe((state, prevState) => {
    hud.classList.toggle("hidden", state !== GameState.PLAYING);
    for (const [key, el] of Object.entries(overlays)) {
      el.classList.toggle("hidden", key !== state);
    }
    if (state === GameState.PLAYING && prevState !== GameState.PAUSED) {
      player.reset();
      pantograph.reset();
      linkage.reset();
      blueprint.reset();
      tracer.reset();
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

  // Keyboard controls
  window.addEventListener("keydown", (e) => {
    input.keys.add(e.code);

    if (e.key === "Escape" || e.key.toLowerCase() === "p") {
      stateManager.togglePause();
    } else if (e.key.toLowerCase() === "f" && stateManager.is(GameState.PLAYING)) {
      setHighFriction(!highFriction);
    } else if (
      (e.key === "Enter" || e.key === " ") &&
      stateManager.is(GameState.MENU)
    ) {
      e.preventDefault();
      stateManager.start();
    } else if (
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code) &&
      stateManager.is(GameState.PLAYING)
    ) {
      e.preventDefault();
    }
  });

  window.addEventListener("keyup", (e) => {
    input.keys.delete(e.code);
  });

  // Mouse controls
  canvas.addEventListener("mousemove", (e) => {
    const pos = toLogicalCoords(e.clientX, e.clientY);
    input.mouse.x = pos.x;
    input.mouse.y = pos.y;
    input.mouse.active = true;
  });

  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 0 && stateManager.is(GameState.PLAYING)) {
      const pos = toLogicalCoords(e.clientX, e.clientY);
      input.mouse.x = pos.x;
      input.mouse.y = pos.y;
      input.mouse.active = true;
      player.triggerPulse();
      linkage.applyPulse(player.x, player.y, 170, 340);
    }
  });

  canvas.addEventListener("wheel", (e) => {
    if (stateManager.is(GameState.PLAYING)) {
      e.preventDefault();
      linkage.adjustSpan(e.deltaY < 0 ? 16 : -16);
    }
  }, { passive: false });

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

    if (!stateManager.is(GameState.PAUSED)) {
      environment.update(dt);
    }

    if (stateManager.is(GameState.PLAYING)) {
      const spanRate = highFriction ? 42 : 120;
      if (input.keys.has("KeyE")) linkage.adjustSpan(spanRate * dt);
      if (input.keys.has("KeyQ")) linkage.adjustSpan(-spanRate * dt);

      player.update(dt, input);
      linkage.update(dt, player, highFriction);
      blueprint.update(dt, linkage);
      tracer.update(dt, blueprint, player);
      if (blueprint.completed) {
        stateManager.victory();
      }
      pantograph.setTarget(player.x, player.y);
      pantograph.update(dt, false, highFriction);
    } else if (!stateManager.is(GameState.PAUSED)) {
      pantograph.update(dt, true, false);
    }

    environment.render(ctx);
    if (highFriction && (stateManager.is(GameState.PLAYING) || stateManager.is(GameState.PAUSED))) {
      ctx.fillStyle = "rgba(217, 119, 6, 0.08)";
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
    pantograph.render(ctx);

    if (stateManager.is(GameState.PLAYING) || stateManager.is(GameState.PAUSED)) {
      blueprint.render(ctx);
      tracer.render(ctx, blueprint);
      linkage.render(ctx);
      player.render(ctx);
    }

    requestAnimationFrame(loop);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(loop);
}

document.addEventListener("DOMContentLoaded", initGame);
