import { TrenchEnvironment } from "./environment.js";
import { GameState, GameStateManager } from "./gameState.js";
import { Player } from "./player.js";
import { PantographRig } from "./pantograph.js";
import { TwoNodeLinkage } from "./linkageSystem.js";
import { BlueprintScaler } from "./blueprint.js";
import { BlueprintTracer } from "./blueprintTracer.js";
import { PuzzleValidator } from "./puzzleValidator.js";
import { LEVELS, drawLevelBanner } from "./levels.js";
import { VentHazards } from "./hazards.js";
import { DepthGradientHazard } from "./depthGradient.js";
import { SoundFX } from "./audio.js";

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

  let currentLevelIndex = 0;
  let currentLevel = LEVELS[currentLevelIndex];

  const environment = new TrenchEnvironment(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  const stateManager = new GameStateManager(GameState.MENU);
  const sfx = new SoundFX();
  const pantograph = new PantographRig(LOGICAL_WIDTH / 2, 28, currentLevel.pantographMaxReach);
  const linkage = new TwoNodeLinkage(chamberBounds);
  const blueprint = new BlueprintScaler(currentLevel.blueprintCenter.x, currentLevel.blueprintCenter.y, currentLevel.baseSpan);
  const tracer = new BlueprintTracer(currentLevel.blueprintCenter.x, currentLevel.blueprintCenter.y);
  const validator = new PuzzleValidator(currentLevel.blueprintCenter.x, currentLevel.blueprintCenter.y);
  const hazards = new VentHazards(chamberBounds.maxY);
  const depthGradient = new DepthGradientHazard(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  const player = new Player(currentLevel.playerSpawn.x, currentLevel.playerSpawn.y, chamberBounds);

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
  const hudLevel = document.getElementById("hud-level");
  const hudBlueprint = document.getElementById("hud-blueprint");
  const hudBallast = document.getElementById("hud-ballast");
  const btnFriction = document.getElementById("btn-friction");
  const btnMute = document.getElementById("btn-mute");
  btnMute.addEventListener("click", () => {
    sfx.unlock();
    const muted = sfx.toggleMute();
    btnMute.textContent = muted ? "SFX: Off" : "SFX: On";
  });
  const frictionModes = ["normal", "high", "zero"];
  let frictionMode = "normal";
  let modeBannerTimer = 0;

  function setFrictionMode(mode) {
    frictionMode = mode;
    modeBannerTimer = 1.4;
    sfx.playModeSwitch(mode);
    const label =
      mode === "high" ? "Friction: High" : mode === "zero" ? "Friction: Zero" : "Friction: Normal";
    btnFriction.textContent = label;
    btnFriction.classList.toggle("active", mode === "high");
    btnFriction.classList.toggle("zero", mode === "zero");
  }

  function alternateRoomState() {
    setFrictionMode(frictionMode === "high" ? "zero" : "high");
  }

  function cycleFrictionMode() {
    const next = frictionModes[(frictionModes.indexOf(frictionMode) + 1) % frictionModes.length];
    setFrictionMode(next);
  }

  btnFriction.addEventListener("click", cycleFrictionMode);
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
    if (state === GameState.VICTORY) {
      sfx.playVictory();
      const el = document.getElementById("victory-summary");
      el.textContent = `${currentLevel.name} cleared — ${Math.round(hazards.hull)}% hull remaining.`;
    }
    if (state === GameState.GAME_OVER) {
      sfx.playGameOver();
      const el = document.getElementById("gameover-summary");
      el.textContent = `Hull breached in ${currentLevel.name} (Pattern ${blueprint.patternIndex + 1}/3).`;
    }
    if (state === GameState.PLAYING && prevState !== GameState.PAUSED) {
      currentLevel = LEVELS[currentLevelIndex];
      pantograph.maxReach = currentLevel.pantographMaxReach;
      blueprint.centerX = currentLevel.blueprintCenter.x;
      blueprint.centerY = currentLevel.blueprintCenter.y;
      blueprint.baseSpan = currentLevel.baseSpan;
      tracer.centerX = currentLevel.blueprintCenter.x;
      tracer.centerY = currentLevel.blueprintCenter.y;
      validator.centerX = currentLevel.blueprintCenter.x;
      validator.centerY = currentLevel.blueprintCenter.y;
      player.startX = currentLevel.playerSpawn.x;
      player.startY = currentLevel.playerSpawn.y;
      setFrictionMode(currentLevel.initialFriction);

      player.reset();
      pantograph.reset();
      linkage.reset();
      blueprint.reset();
      tracer.reset();
      validator.reset();
      hazards.reset();
      depthGradient.reset();
    }
  });

  // Button bindings
  document.getElementById("btn-start").addEventListener("click", () => {
    currentLevelIndex = 0;
    stateManager.start();
  });
  document.getElementById("btn-start-l2").addEventListener("click", () => {
    currentLevelIndex = 1;
    stateManager.start();
  });
  function instantRestart() {
    stateManager.setState(GameState.PLAYING);
    currentLevel = LEVELS[currentLevelIndex];
    pantograph.maxReach = currentLevel.pantographMaxReach;
    blueprint.centerX = currentLevel.blueprintCenter.x;
    blueprint.centerY = currentLevel.blueprintCenter.y;
    blueprint.baseSpan = currentLevel.baseSpan;
    tracer.centerX = currentLevel.blueprintCenter.x;
    tracer.centerY = currentLevel.blueprintCenter.y;
    validator.centerX = currentLevel.blueprintCenter.x;
    validator.centerY = currentLevel.blueprintCenter.y;
    player.startX = currentLevel.playerSpawn.x;
    player.startY = currentLevel.playerSpawn.y;
    setFrictionMode(currentLevel.initialFriction);

    player.reset();
    pantograph.reset();
    linkage.reset();
    blueprint.reset();
    tracer.reset();
    validator.reset();
    hazards.reset();
    depthGradient.reset();
  }

  document.getElementById("btn-restart").addEventListener("click", instantRestart);
  document.getElementById("btn-pause").addEventListener("click", () => stateManager.pause());
  document.getElementById("btn-resume").addEventListener("click", () => stateManager.resume());
  document.getElementById("btn-next-level").addEventListener("click", () => {
    currentLevelIndex = (currentLevelIndex + 1) % LEVELS.length;
    stateManager.start();
  });
  document.getElementById("btn-restart-victory").addEventListener("click", () => stateManager.start());
  document.getElementById("btn-restart-gameover").addEventListener("click", () => stateManager.start());
  document.getElementById("btn-menu-from-pause").addEventListener("click", () => stateManager.returnToMenu());
  document.getElementById("btn-menu-from-victory").addEventListener("click", () => stateManager.returnToMenu());
  document.getElementById("btn-menu-from-gameover").addEventListener("click", () => stateManager.returnToMenu());

  // Keyboard controls
  window.addEventListener("keydown", (e) => {
    sfx.unlock();
    input.keys.add(e.code);

    if (e.key === "Escape" || e.key.toLowerCase() === "p") {
      stateManager.togglePause();
    } else if (e.key.toLowerCase() === "r" && !stateManager.is(GameState.MENU)) {
      instantRestart();
    } else if (e.key.toLowerCase() === "f" && stateManager.is(GameState.PLAYING)) {
      cycleFrictionMode();
    } else if (e.code === "Tab" && stateManager.is(GameState.PLAYING)) {
      e.preventDefault();
      alternateRoomState();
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
      sfx.unlock();
      player.triggerPulse();
      sfx.playPulse();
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
      const spanRate = frictionMode === "high" ? 42 : frictionMode === "zero" ? 185 : 120;
      if (input.keys.has("KeyE")) linkage.adjustSpan(spanRate * dt);
      if (input.keys.has("KeyQ")) linkage.adjustSpan(-spanRate * dt);

      player.update(dt, input);
      linkage.update(dt, player, frictionMode);
      const prevTraced = tracer.tracedCount;
      const prevPattern = blueprint.patternIndex;
      tracer.update(dt, blueprint, player);
      if (tracer.tracedCount > prevTraced) sfx.playCheckpoint();
      blueprint.update(dt, linkage, tracer);
      if (blueprint.patternIndex > prevPattern) sfx.playPatternComplete();
      validator.validate(linkage, blueprint, tracer);
      if (hazards.update(dt, player, currentLevel.hasHazards)) {
        stateManager.gameOver();
      }
      if (depthGradient.update(dt, player, hazards, currentLevel.hasHazards)) {
        stateManager.gameOver();
      }
      if (currentLevel.hasHazards && depthGradient.activeHit) {
        sfx.playHazardWarning();
      }
      if (blueprint.completed) {
        stateManager.victory();
      }
      pantograph.setTarget(player.x, player.y);
      pantograph.update(dt, false, frictionMode);
    } else if (!stateManager.is(GameState.PAUSED)) {
      pantograph.update(dt, true, "normal");
    }

    environment.render(ctx);
    if (stateManager.is(GameState.PLAYING) || stateManager.is(GameState.PAUSED)) {
      if (frictionMode === "high") {
        ctx.fillStyle = "rgba(217, 119, 6, 0.08)";
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      } else if (frictionMode === "zero") {
        ctx.fillStyle = "rgba(94, 234, 212, 0.07)";
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }
    }
    pantograph.render(ctx);

    if (stateManager.is(GameState.PLAYING) || stateManager.is(GameState.PAUSED)) {
      blueprint.render(ctx);
      tracer.render(ctx, blueprint);
      linkage.render(ctx);
      player.render(ctx);
      validator.render(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      depthGradient.render(ctx, currentLevel.hasHazards);
      hazards.render(ctx, LOGICAL_WIDTH, currentLevel.hasHazards);
      drawLevelBanner(ctx, currentLevel, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Keep HTML HUD readouts in sync
      const levelText = `LVL ${currentLevel.id}/${LEVELS.length}`;
      const bpText = `BP ${blueprint.patternIndex + 1}/3`;
      const ballastText = `BALLAST ${Math.round(pantograph.ballastLevel * 100)}%`;
      if (hudLevel.textContent !== levelText) hudLevel.textContent = levelText;
      if (hudBlueprint.textContent !== bpText) hudBlueprint.textContent = bpText;
      if (hudBallast.textContent !== ballastText) hudBallast.textContent = ballastText;
    }

    if (modeBannerTimer > 0 && stateManager.is(GameState.PLAYING)) {
      modeBannerTimer = Math.max(0, modeBannerTimer - dt);
      const alpha = Math.min(1, modeBannerTimer / 0.4);
      const text =
        frictionMode === "high"
          ? "HIGH-FRICTION CHAMBER"
          : frictionMode === "zero"
            ? "ZERO-FRICTION CHAMBER"
            : "NORMAL CHAMBER";
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
      ctx.fillRect(LOGICAL_WIDTH / 2 - 135, 56, 270, 30);
      ctx.fillStyle =
        frictionMode === "high" ? "#fbbf24" : frictionMode === "zero" ? "#5eead4" : "#e2e8f0";
      ctx.font = "700 13px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, LOGICAL_WIDTH / 2, 71);
      ctx.restore();
    }

    requestAnimationFrame(loop);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(loop);
}

document.addEventListener("DOMContentLoaded", initGame);
