// Scale-driven miniature blueprint tied to the two-node pantograph arm span

export class BlueprintScaler {
  constructor(centerX, centerY, baseSpan = 150) {
    this.centerX = centerX;
    this.centerY = centerY;
    this.baseSpan = baseSpan;
    this.scale = 1;
    this.targetScale = 1.45; // reference target ring
    this.aligned = false;
  }

  update(dt, linkage) {
    const [a, b] = linkage.nodes;
    const span = Math.hypot(b.x - a.x, b.y - a.y);

    // Map node span directly to blueprint scale factor (0.5x – 2.2x)
    const desiredScale = Math.max(0.5, Math.min(2.2, span / this.baseSpan));
    const lerp = 1 - Math.exp(-8 * dt);
    this.scale += (desiredScale - this.scale) * lerp;

    this.aligned = Math.abs(this.scale - this.targetScale) < 0.08;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.centerX, this.centerY);

    // Target reference frame (dashed outline)
    this.drawBlueprintShape(
      ctx,
      this.targetScale,
      this.aligned ? "rgba(94, 234, 212, 0.75)" : "rgba(251, 191, 36, 0.45)",
      true
    );

    // Active scaled miniature blueprint
    const stroke = this.aligned ? "#5eead4" : "#38bdf8";
    this.drawBlueprintShape(ctx, this.scale, stroke, false);

    // Diegetic scale readout
    ctx.fillStyle = this.aligned ? "#5eead4" : "#cbd5e1";
    ctx.font = "600 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const status = this.aligned ? " • ALIGNED" : "";
    ctx.fillText(
      `SCALE ${this.scale.toFixed(2)}× / ${this.targetScale.toFixed(2)}×${status}`,
      0,
      78
    );

    ctx.restore();
  }

  drawBlueprintShape(ctx, scale, color, dashed) {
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

    // Schematic chamber frame (outer diamond/arch)
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(38, 0);
    ctx.lineTo(24, 28);
    ctx.lineTo(-24, 28);
    ctx.lineTo(-38, 0);
    ctx.closePath();
    if (!dashed) ctx.fill();
    ctx.stroke();

    // Inner Nautilus spiral-cross detail
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.moveTo(-18, 0);
    ctx.lineTo(18, 0);
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 18);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.restore();
  }
}
