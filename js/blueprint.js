// Miniature blueprint patterns projected onto the giant chamber walls

export const BLUEPRINT_PATTERNS = [
  {
    name: "Diamond Seal",
    targetScale: 1.45,
    points: [
      [0, -34], [38, 0], [24, 28], [-24, 28], [-38, 0],
    ],
  },
  {
    name: "Vent Arch",
    targetScale: 1.15,
    points: [
      [-36, 30], [-36, -6], [-18, -32], [18, -32], [36, -6], [36, 30],
    ],
  },
  {
    name: "Trident Key",
    targetScale: 1.75,
    points: [
      [0, -36], [14, -10], [38, -14], [20, 14], [12, 32],
      [-12, 32], [-20, 14], [-38, -14], [-14, -10],
    ],
  },
];

export class BlueprintScaler {
  constructor(centerX, centerY, baseSpan = 150) {
    this.centerX = centerX;
    this.centerY = centerY;
    this.baseSpan = baseSpan;
    this.holdDuration = 1.2; // seconds to lock in a pattern
    this.reset();
  }

  reset() {
    this.patternIndex = 0;
    this.scale = 1;
    this.aligned = false;
    this.holdProgress = 0;
    this.completed = false;
  }

  get currentPattern() {
    return BLUEPRINT_PATTERNS[this.patternIndex];
  }

  update(dt, linkage, tracer = null) {
    if (this.completed) return;

    const [a, b] = linkage.nodes;
    const span = Math.hypot(b.x - a.x, b.y - a.y);

    const desiredScale = Math.max(0.5, Math.min(2.2, span / this.baseSpan));
    const lerp = 1 - Math.exp(-8 * dt);
    this.scale += (desiredScale - this.scale) * lerp;

    const target = this.currentPattern.targetScale;
    this.aligned = Math.abs(this.scale - target) < 0.08;

    const readyToLock = this.aligned && (!tracer || tracer.completed);

    if (readyToLock) {
      this.holdProgress += dt / this.holdDuration;
      if (this.holdProgress >= 1) {
        this.holdProgress = 0;
        if (this.patternIndex < BLUEPRINT_PATTERNS.length - 1) {
          this.patternIndex += 1;
        } else {
          this.completed = true;
        }
      }
    } else {
      this.holdProgress = Math.max(0, this.holdProgress - dt * 0.8);
    }
  }

  render(ctx) {
    const pattern = this.currentPattern;

    // Project target stencil onto giant left & right chamber walls
    this.drawWallProjection(ctx, 54, 300, pattern);
    this.drawWallProjection(ctx, 906, 300, pattern);

    ctx.save();
    ctx.translate(this.centerX, this.centerY);

    // Target reference frame (dashed outline)
    this.drawPatternShape(
      ctx,
      pattern.points,
      pattern.targetScale,
      this.aligned ? "rgba(94, 234, 212, 0.8)" : "rgba(251, 191, 36, 0.45)",
      true
    );

    // Active scaled miniature blueprint
    const stroke = this.aligned ? "#5eead4" : "#38bdf8";
    this.drawPatternShape(ctx, pattern.points, this.scale, stroke, false);

    // Diegetic readout & pattern label
    ctx.fillStyle = this.aligned ? "#5eead4" : "#cbd5e1";
    ctx.font = "600 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const status = this.aligned ? " • ALIGNED" : "";
    ctx.fillText(
      `PATTERN ${this.patternIndex + 1}/${BLUEPRINT_PATTERNS.length}: ${pattern.name.toUpperCase()}`,
      0,
      74
    );
    ctx.fillStyle = this.aligned ? "#5eead4" : "#94a3b8";
    ctx.fillText(
      `SCALE ${this.scale.toFixed(2)}× / ${pattern.targetScale.toFixed(2)}×${status}`,
      0,
      92
    );

    // Lock-in progress bar when aligned
    if (this.holdProgress > 0) {
      const barW = 120;
      const barH = 5;
      ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
      ctx.fillRect(-barW / 2, 104, barW, barH);
      ctx.fillStyle = "#5eead4";
      ctx.fillRect(-barW / 2, 104, barW * this.holdProgress, barH);
    }

    ctx.restore();
  }

  drawWallProjection(ctx, x, y, pattern) {
    ctx.save();
    ctx.translate(x, y);
    const wallScale = 0.88;
    ctx.scale(wallScale, wallScale);

    ctx.strokeStyle = this.aligned
      ? "rgba(94, 234, 212, 0.72)"
      : "rgba(56, 189, 248, 0.28)";
    ctx.fillStyle = this.aligned
      ? "rgba(94, 234, 212, 0.14)"
      : "rgba(56, 189, 248, 0.05)";
    ctx.lineWidth = 2;

    const pts = pattern.points;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  drawPatternShape(ctx, points, scale, color, dashed) {
    ctx.save();
    ctx.scale(scale, scale);

    if (dashed) {
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5 / scale;
    } else {
      ctx.fillStyle = this.aligned
        ? "rgba(94, 234, 212, 0.14)"
        : "rgba(56, 189, 248, 0.12)";
      ctx.lineWidth = 2 / scale;
    }

    ctx.strokeStyle = color;

    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0], points[i][1]);
    }
    ctx.closePath();
    if (!dashed) ctx.fill();
    ctx.stroke();

    // Inner alignment crosshair
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.moveTo(-16, 0);
    ctx.lineTo(16, 0);
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 16);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.restore();
  }
}
