// Moving crushing depth pressure gradient hazard for Level 2+

export class DepthGradientHazard {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.bandHeight = 96;
    this.reset();
  }

  reset() {
    this.time = 0;
    this.bandY = 70;
    this.activeHit = false;
  }

  update(dt, player, hazards, active) {
    if (!active) return false;
    this.time += dt;

    // Smoothly sweep the crushing pressure band between upper & lower chamber
    const center = 215 + Math.sin(this.time * 0.55) * 120;
    this.bandY = center - this.bandHeight * 0.5;

    const top = this.bandY;
    const bottom = this.bandY + this.bandHeight;

    this.activeHit = player.y + player.radius > top && player.y - player.radius < bottom;

    if (this.activeHit) {
      hazards.hull = Math.max(0, hazards.hull - 18 * dt);
      hazards.hitFlash = Math.max(hazards.hitFlash, 0.55);
      // Heavy downward crushing drift
      player.vy += 120 * dt;
    }

    return hazards.hull <= 0;
  }

  render(ctx, active) {
    if (!active) return;

    const top = this.bandY;
    const bottom = this.bandY + this.bandHeight;

    ctx.save();

    // Translucent crushing pressure gradient band
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, "rgba(190, 18, 60, 0)");
    g.addColorStop(0.5, this.activeHit ? "rgba(225, 29, 72, 0.34)" : "rgba(136, 19, 55, 0.24)");
    g.addColorStop(1, "rgba(190, 18, 60, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(108, top, this.width - 216, this.bandHeight);

    // Dashed warning border lines
    ctx.strokeStyle = this.activeHit
      ? "rgba(251, 113, 133, 0.85)"
      : "rgba(244, 63, 94, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(108, top + 6);
    ctx.lineTo(this.width - 108, top + 6);
    ctx.moveTo(108, bottom - 6);
    ctx.lineTo(this.width - 108, bottom - 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small warning label
    ctx.fillStyle = "rgba(253, 164, 175, 0.85)";
    ctx.font = "600 10px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText("CRUSHING DEPTH ZONE", this.width - 118, top + 16);

    ctx.restore();
  }
}
