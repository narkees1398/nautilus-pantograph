// Blueprint tracing & collision detection system

export class BlueprintTracer {
  constructor(centerX, centerY) {
    this.centerX = centerX;
    this.centerY = centerY;
    this.hitRadius = 26;
    this.time = 0;
    this.reset();
  }

  reset() {
    this.patternIndex = -1;
    this.tracedCount = 0;
    this.completed = false;
  }

  getWorldVertices(blueprint) {
    const pts = blueprint.currentPattern.points;
    const s = blueprint.scale;
    return pts.map(([x, y]) => ({
      x: this.centerX + x * s,
      y: this.centerY + y * s,
    }));
  }

  update(dt, blueprint, player) {
    this.time += dt;

    // Reset tracing when the active pattern changes
    if (this.patternIndex !== blueprint.patternIndex) {
      this.patternIndex = blueprint.patternIndex;
      this.tracedCount = 0;
      this.completed = false;
    }

    if (this.completed || !player) return;

    const vertices = this.getWorldVertices(blueprint);
    const target = vertices[this.tracedCount];
    if (!target) {
      this.completed = true;
      return;
    }

    // Circle-to-circle collision check between player vessel and next blueprint vertex
    const dx = player.x - target.x;
    const dy = player.y - target.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= player.radius + this.hitRadius) {
      this.tracedCount += 1;
      if (this.tracedCount >= vertices.length) {
        this.completed = true;
      }
    }
  }

  getAccuracy(blueprint) {
    const total = blueprint.currentPattern.points.length;
    if (total === 0) return 0;
    return Math.round((this.tracedCount / total) * 100);
  }

  render(ctx, blueprint) {
    const vertices = this.getWorldVertices(blueprint);
    if (vertices.length === 0) return;

    ctx.save();

    // Draw traced path segments in bright emerald/teal
    if (this.tracedCount > 0) {
      ctx.strokeStyle = "#5eead4";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(vertices[0].x, vertices[0].y);
      for (let i = 1; i < Math.min(this.tracedCount, vertices.length); i++) {
        ctx.lineTo(vertices[i].x, vertices[i].y);
      }
      if (this.completed) {
        ctx.closePath();
      }
      ctx.stroke();
    }

    // Draw vertex checkpoints
    for (let i = 0; i < vertices.length; i++) {
      const v = vertices[i];
      const isDone = i < this.tracedCount;
      const isNext = i === this.tracedCount && !this.completed;

      if (isNext) {
        const pulse = 1 + Math.sin(this.time * 6) * 0.25;
        ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(v.x, v.y, 12 * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = isDone ? "#5eead4" : isNext ? "#fbbf24" : "rgba(148, 163, 184, 0.45)";
      ctx.beginPath();
      ctx.arc(v.x, v.y, isNext ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Small trace readout below the blueprint scale text
    ctx.fillStyle = this.completed ? "#5eead4" : "#94a3b8";
    ctx.font = "600 11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const acc = this.getAccuracy(blueprint);
    ctx.fillText(
      `TRACE ${this.tracedCount}/${vertices.length} (${acc}%)`,
      this.centerX,
      this.centerY + 120
    );

    ctx.restore();
  }
}
