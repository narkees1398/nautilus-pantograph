// Environmental thermal vent hazards for Level 2+

export class VentHazards {
  constructor(floorY = 468) {
    this.floorY = floorY;
    this.vents = [
      { x: 220, width: 46, period: 5.5, offset: 0.0 },
      { x: 480, width: 58, period: 6.2, offset: 2.1 },
      { x: 745, width: 46, period: 5.0, offset: 3.8 },
    ];
    this.reset();
  }

  reset() {
    this.time = 0;
    this.hull = 100;
    this.hitFlash = 0;
  }

  getVentState(vent) {
    const cycle = (this.time + vent.offset) % vent.period;
    const warnStart = vent.period - 2.6;
    const eruptStart = vent.period - 1.4;
    if (cycle >= eruptStart) return "erupt";
    if (cycle >= warnStart) return "warn";
    return "calm";
  }

  update(dt, player, active) {
    if (!active) return false;
    this.time += dt;
    this.hitFlash = Math.max(0, this.hitFlash - dt * 3);

    for (const v of this.vents) {
      if (this.getVentState(v) === "erupt") {
        const halfW = v.width * 0.52;
        if (Math.abs(player.x - v.x) < halfW + player.radius * 0.7 && player.y > 140) {
          this.hull = Math.max(0, this.hull - 28 * dt);
          this.hitFlash = 1;
          player.vy -= 260 * dt;
        }
      }
    }

    return this.hull <= 0;
  }

  render(ctx, width, active) {
    if (!active) return;

    ctx.save();
    for (const v of this.vents) {
      const state = this.getVentState(v);
      const halfW = v.width * 0.52;

      if (state === "warn") {
        const pulse = 0.25 + Math.abs(Math.sin(this.time * 10)) * 0.35;
        ctx.fillStyle = `rgba(251, 191, 36, ${pulse * 0.35})`;
        ctx.fillRect(v.x - halfW, 140, halfW * 2, this.floorY - 140);
        ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.strokeRect(v.x - halfW, 140, halfW * 2, this.floorY - 140);
        ctx.setLineDash([]);
      } else if (state === "erupt") {
        const g = ctx.createLinearGradient(v.x, this.floorY, v.x, 120);
        g.addColorStop(0, "rgba(249, 115, 22, 0.72)");
        g.addColorStop(0.55, "rgba(251, 146, 60, 0.42)");
        g.addColorStop(1, "rgba(253, 186, 116, 0.08)");
        ctx.fillStyle = g;
        ctx.fillRect(v.x - halfW, 120, halfW * 2, this.floorY - 120);
      }
    }

    // Hull integrity bar (top-right inside chamber)
    const barW = 136;
    const barX = width - barW - 16;
    const barY = 52;
    ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
    ctx.fillRect(barX, barY, barW, 16);
    ctx.fillStyle = this.hull > 40 ? "#5eead4" : "#f97316";
    ctx.fillRect(barX + 2, barY + 2, (barW - 4) * (this.hull / 100), 12);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "600 10px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`HULL ${Math.round(this.hull)}%`, barX + barW / 2, barY + 8);

    if (this.hitFlash > 0) {
      ctx.fillStyle = `rgba(249, 115, 22, ${this.hitFlash * 0.22})`;
      ctx.fillRect(0, 0, width, this.floorY + 72);
    }

    ctx.restore();
  }
}
