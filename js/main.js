const LOGICAL_WIDTH = 960;
const LOGICAL_HEIGHT = 540;

function initCanvas() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Could not find #game-canvas element.");
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize 2D rendering context.");
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render();
  }

  function render() {
    // Background
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle reference grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
    ctx.lineWidth = 1;
    const gridSize = 40;

    ctx.beginPath();
    for (let x = gridSize; x < LOGICAL_WIDTH; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
    }
    for (let y = gridSize; y < LOGICAL_HEIGHT; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
    }
    ctx.stroke();

    // Placeholder title
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 28px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Nautilus Pantograph", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 14);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "400 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      `2D Canvas Ready (${LOGICAL_WIDTH} × ${LOGICAL_HEIGHT})`,
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2 + 18
    );
  }

  window.addEventListener("resize", resize);
  resize();
}

document.addEventListener("DOMContentLoaded", initCanvas);
