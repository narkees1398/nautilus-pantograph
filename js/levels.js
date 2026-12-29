// Level definitions for Nautilus Pantograph

export const LEVEL_1 = {
  id: 1,
  name: "Abyssal Threshold",
  subtitle: "Align the two-node pantograph & trace the chamber blueprint",
  initialFriction: "normal",
  blueprintCenter: { x: 480, y: 315 },
  baseSpan: 150,
  pantographMaxReach: 350,
  playerSpawn: { x: 480, y: 210 },
  controlsHint: "WASD/Arrows: Move & Trace  •  Q/E or Scroll: Scale  •  Click: Pulse  •  Tab: High/Zero Friction",
};

export function drawLevelBanner(ctx, level, width, height) {
  ctx.save();

  // Top-center subtle level title
  ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
  ctx.fillRect(width / 2 - 150, 32, 300, 24);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 12px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`LEVEL ${level.id}: ${level.name.toUpperCase()}`, width / 2, 44);

  // Bottom-left compact controls hint bar
  ctx.fillStyle = "rgba(15, 23, 42, 0.7)";
  ctx.fillRect(14, height - 32, 560, 20);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 11px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(level.controlsHint, 22, height - 22);

  ctx.restore();
}
