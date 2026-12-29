// Chamber-ballast pantograph mechanism with connected scissor linkages

export class PantographRig {
  constructor(anchorX, anchorY, maxReach = 340) {
    this.anchorX = anchorX;
    this.anchorY = anchorY;
    this.maxReach = maxReach;

    // Current tracked tip position
    this.tipX = anchorX;
    this.tipY = anchorY + 210;

    // Smooth target position
    this.targetX = this.tipX;
    this.targetY = this.tipY;

    // Idle sway timer
    this.time = 0;

    // Rail offset for the sliding ballast carriage
    this.carriageX = anchorX;

    // Chamber ballast fill level (0 = purged/light, 1 = flooded/heavy)
    this.ballastLevel = 0.5;
    this.frictionMode = "normal";
  }

  setTarget(x, y) {
    this.targetX = x;
    this.targetY = y;
  }

  reset() {
    this.tipX = this.anchorX;
    this.tipY = this.anchorY + 210;
    this.targetX = this.tipX;
    this.targetY = this.tipY;
    this.carriageX = this.anchorX;
  }

  update(dt, isIdle = false, frictionMode = "normal") {
    this.time += dt;

    let goalX = this.targetX;
    let goalY = this.targetY;

    if (isIdle) {
      goalX = this.anchorX + Math.sin(this.time * 0.7) * 140;
      goalY = this.anchorY + 215 + Math.cos(this.time * 0.5) * 45;
    }

    // Constrain target to stay within realistic pantograph reach
    const dx = goalX - this.anchorX;
    const dy = Math.max(85, goalY - this.anchorY);
    const dist = Math.hypot(dx, dy);
    if (dist > this.maxReach) {
      const s = this.maxReach / dist;
      goalX = this.anchorX + dx * s;
      goalY = this.anchorY + dy * s;
    } else {
      goalY = this.anchorY + dy;
    }

    // Mechanical response based on room friction mode
    this.frictionMode = frictionMode;
    const response =
      frictionMode === "high" ? 1.4 : frictionMode === "zero" ? 14.0 : 5.5;
    const lerp = 1 - Math.exp(-response * dt);
    this.tipX += (goalX - this.tipX) * lerp;
    this.tipY += (goalY - this.tipY) * lerp;

    // Ballast level reacts to room state + arm extension
    const ext = Math.min(1, dist / this.maxReach);
    const modeBase = frictionMode === "high" ? 0.85 : frictionMode === "zero" ? 0.12 : 0.45;
    const targetBallast = Math.max(0.05, Math.min(1, modeBase + (ext - 0.5) * 0.25));
    this.ballastLevel += (targetBallast - this.ballastLevel) * (1 - Math.exp(-4 * dt));

    // Ballast carriage slides slightly along the overhead girder rail
    const desiredCarriageX = Math.max(210, Math.min(750, this.anchorX + (this.tipX - this.anchorX) * 0.45));
    this.carriageX += (desiredCarriageX - this.carriageX) * lerp;
  }

  render(ctx) {
    const topX = this.carriageX;
    const topY = this.anchorY;
    const botX = this.tipX;
    const botY = this.tipY;

    const dx = botX - topX;
    const dy = botY - topY;
    const dist = Math.max(60, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);

    // Perpendicular unit vector for scissor diamond elbows
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);

    // Compute scissor spread based on extension (compressing vertically widens elbows)
    const ext = Math.min(1, dist / this.maxReach);
    const spread = 34 + (1 - ext) * 68;

    const midX = (topX + botX) * 0.5;
    const midY = (topY + botY) * 0.5;

    const elbowL = { x: midX + perpX * spread, y: midY + perpY * spread };
    const elbowR = { x: midX - perpX * spread, y: midY - perpY * spread };

    // Upper secondary diamond joint
    const upperMidX = topX + dx * 0.25;
    const upperMidY = topY + dy * 0.25;
    const upperL = { x: upperMidX + perpX * (spread * 0.52), y: upperMidY + perpY * (spread * 0.52) };
    const upperR = { x: upperMidX - perpX * (spread * 0.52), y: upperMidY - perpY * (spread * 0.52) };

    ctx.save();

    // Overhead rail track
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.5;
    ctx.fillRect(190, this.anchorY - 2, 580, 10);
    ctx.strokeRect(190, this.anchorY - 2, 580, 10);

    // Flexible hydraulic pressure conduit behind linkages
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(topX, topY + 12);
    ctx.quadraticCurveTo(elbowL.x + 12, elbowL.y, botX, botY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw linkage struts
    this.drawStrut(ctx, topX, topY + 12, elbowL.x, elbowL.y, 7);
    this.drawStrut(ctx, topX, topY + 12, elbowR.x, elbowR.y, 7);
    this.drawStrut(ctx, elbowL.x, elbowL.y, botX, botY, 6);
    this.drawStrut(ctx, elbowR.x, elbowR.y, botX, botY, 6);

    // Cross-brace scissor rods for mechanical stability
    this.drawStrut(ctx, upperL.x, upperL.y, upperR.x, upperR.y, 4, "#475569");
    this.drawStrut(ctx, elbowL.x, elbowL.y, elbowR.x, elbowR.y, 4, "#475569");

    // Sliding ballast counterweight carriage
    this.drawCarriage(ctx, topX, topY);

    // Lower coupling claw / tip housing
    this.drawTip(ctx, botX, botY);

    // Pivot pins
    this.drawPin(ctx, topX, topY + 12, 6);
    this.drawPin(ctx, elbowL.x, elbowL.y, 5.5);
    this.drawPin(ctx, elbowR.x, elbowR.y, 5.5);
    this.drawPin(ctx, upperL.x, upperL.y, 4);
    this.drawPin(ctx, upperR.x, upperR.y, 4);
    this.drawPin(ctx, botX, botY, 6);

    ctx.restore();
  }

  drawStrut(ctx, x1, y1, x2, y2, width, color = "#64748b") {
    ctx.save();
    ctx.lineCap = "round";

    // Dark outer casing
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = width + 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Metallic rod body
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Inner specular highlight
    ctx.strokeStyle = "rgba(226, 232, 240, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.restore();
  }

  drawCarriage(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.5;
    ctx.fillRect(x - 36, y - 4, 72, 22);
    ctx.strokeRect(x - 36, y - 4, 72, 22);

    // Ballast tanks showing live fill level tied to scaling & room state
    const tankColor =
      this.frictionMode === "high"
        ? "#f59e0b"
        : this.frictionMode === "zero"
          ? "#5eead4"
          : "#38bdf8";
    const fillH = Math.max(2, Math.round(12 * this.ballastLevel));

    for (const tx of [x - 28, x + 14]) {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(tx, y + 1, 14, 12);
      ctx.fillStyle = tankColor;
      ctx.fillRect(tx, y + 1 + (12 - fillH), 14, fillH);
    }

    // Center indicator light
    ctx.fillStyle = tankColor;
    ctx.beginPath();
    ctx.arc(x, y + 7, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawTip(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle coupling glow
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 18);
    glow.addColorStop(0, "rgba(94, 234, 212, 0.5)");
    glow.addColorStop(1, "rgba(94, 234, 212, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPin(ctx, x, y, r) {
    ctx.fillStyle = "#f59e0b";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
