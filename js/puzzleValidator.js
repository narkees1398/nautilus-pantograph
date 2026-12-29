// Puzzle validation system checking linkage positions, scaling accuracy, and traced pattern

export class PuzzleValidator {
  constructor(centerX, centerY) {
    this.centerX = centerX;
    this.centerY = centerY;
    this.reset();
  }

  reset() {
    this.linkageValid = false;
    this.scaleValid = false;
    this.traceValid = false;
    this.isValid = false;
    this.score = 0;
  }

  validate(linkage, blueprint, tracer) {
    const [a, b] = linkage.nodes;
    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5;
    const offset = Math.hypot(midX - this.centerX, midY - this.centerY);

    // 1. Linkage nodes positioned within chamber around the blueprint
    this.linkageValid = offset < 240;

    // 2. Scaling accuracy matches the active pattern target
    this.scaleValid = blueprint.aligned;

    // 3. Pattern vertices traced accurately
    this.traceValid = tracer.completed;

    const checks = [this.linkageValid, this.scaleValid, this.traceValid];
    const passed = checks.filter(Boolean).length;
    this.score = Math.round((passed / checks.length) * 100);
    this.isValid = passed === checks.length;

    return this.isValid;
  }

  render(ctx, width, height) {
    const x = width - 160;
    const y = height - 86;

    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.strokeStyle = this.isValid
      ? "rgba(94, 234, 212, 0.7)"
      : "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.fillRect(x, y, 146, 72);
    ctx.strokeRect(x, y, 146, 72);

    ctx.font = "600 11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    const items = [
      ["LINKAGE", this.linkageValid],
      ["SCALE", this.scaleValid],
      ["TRACE", this.traceValid],
    ];

    items.forEach(([label, ok], i) => {
      const rowY = y + 16 + i * 19;
      ctx.fillStyle = ok ? "#5eead4" : "#94a3b8";
      ctx.fillText(ok ? `✓ ${label}` : `○ ${label}`, x + 12, rowY);
    });

    ctx.textAlign = "right";
    ctx.fillStyle = this.isValid ? "#5eead4" : "#e2e8f0";
    ctx.fillText(`${this.score}%`, x + 134, y + 16);

    ctx.restore();
  }
}
