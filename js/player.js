// Player character: compact Nautilus diving vessel with keyboard & mouse controls

export class Player {
  constructor(x, y, bounds) {
    this.startX = x;
    this.startY = y;
    this.bounds = bounds; // { minX, maxX, minY, maxY }
    this.radius = 22;
    this.reset();
  }

  reset() {
    this.x = this.startX;
    this.y = this.startY;
    this.vx = 0;
    this.vy = 0;
    this.aimAngle = 0;
    this.facing = 1; // 1 = right, -1 = left
    this.time = 0;
    this.pulseTimer = 0;
    this.pulseRadius = 0;
  }

  triggerPulse() {
    if (this.pulseTimer > 0) return;
    this.pulseTimer = 0.55;
    this.pulseRadius = this.radius;

    // Gentle impulse toward aim direction
    this.vx += Math.cos(this.aimAngle) * 140;
    this.vy += Math.sin(this.aimAngle) * 140;
  }

  update(dt, input) {
    this.time += dt;

    // Keyboard movement vector
    let mx = 0;
    let my = 0;
    if (input.keys.has("ArrowLeft") || input.keys.has("KeyA")) mx -= 1;
    if (input.keys.has("ArrowRight") || input.keys.has("KeyD")) mx += 1;
    if (input.keys.has("ArrowUp") || input.keys.has("KeyW")) my -= 1;
    if (input.keys.has("ArrowDown") || input.keys.has("KeyS")) my += 1;

    if (mx !== 0 && my !== 0) {
      const inv = 1 / Math.SQRT2;
      mx *= inv;
      my *= inv;
    }

    const accel = 950;
    const drag = 4.2;

    this.vx += mx * accel * dt;
    this.vy += my * accel * dt;

    // Underwater drag
    const damp = Math.exp(-drag * dt);
    this.vx *= damp;
    this.vy *= damp;

    // Apply velocity
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Clamp inside chamber bounds
    if (this.x < this.bounds.minX + this.radius) {
      this.x = this.bounds.minX + this.radius;
      this.vx = 0;
    } else if (this.x > this.bounds.maxX - this.radius) {
      this.x = this.bounds.maxX - this.radius;
      this.vx = 0;
    }

    if (this.y < this.bounds.minY + this.radius) {
      this.y = this.bounds.minY + this.radius;
      this.vy = 0;
    } else if (this.y > this.bounds.maxY - this.radius) {
      this.y = this.bounds.maxY - this.radius;
      this.vy = 0;
    }

    // Aim headlamp toward mouse cursor
    if (input.mouse.active) {
      const dx = input.mouse.x - this.x;
      const dy = input.mouse.y - this.y;
      if (dx * dx + dy * dy > 4) {
        this.aimAngle = Math.atan2(dy, dx);
        this.facing = dx >= 0 ? 1 : -1;
      }
    } else if (mx !== 0) {
      this.facing = mx > 0 ? 1 : -1;
      this.aimAngle = mx > 0 ? 0 : Math.PI;
    }

    // Update sonar pulse ring
    if (this.pulseTimer > 0) {
      this.pulseTimer = Math.max(0, this.pulseTimer - dt);
      this.pulseRadius += 240 * dt;
    }
  }

  render(ctx) {
    const bob = Math.sin(this.time * 2.6) * 3;
    const drawY = this.y + bob;

    ctx.save();

    // Sonar pulse ring (from mouse click)
    if (this.pulseTimer > 0) {
      const alpha = this.pulseTimer / 0.55;
      ctx.strokeStyle = `rgba(94, 234, 212, ${alpha * 0.8})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.x, drawY, this.pulseRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Directional headlamp beam aimed at cursor
    ctx.save();
    ctx.translate(this.x, drawY);
    ctx.rotate(this.aimAngle);
    const beamGrad = ctx.createLinearGradient(16, 0, 220, 0);
    beamGrad.addColorStop(0, "rgba(253, 224, 71, 0.28)");
    beamGrad.addColorStop(0.5, "rgba(94, 234, 212, 0.12)");
    beamGrad.addColorStop(1, "rgba(94, 234, 212, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(14, -6);
    ctx.lineTo(220, -68);
    ctx.lineTo(220, 68);
    ctx.lineTo(14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Vessel body
    ctx.translate(this.x, drawY);
    ctx.scale(this.facing, 1);

    // Rear propeller fin
    const propWobble = Math.sin(this.time * 24) * 3;
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.lineTo(-34, -10 + propWobble);
    ctx.lineTo(-34, 10 - propWobble);
    ctx.lineTo(-24, 4);
    ctx.closePath();
    ctx.fill();

    // Upper pantograph mast accent
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-4, -16);
    ctx.lineTo(4, -26);
    ctx.lineTo(12, -20);
    ctx.stroke();

    // Main hull
    const hullGrad = ctx.createLinearGradient(0, -18, 0, 18);
    hullGrad.addColorStop(0, "#f59e0b");
    hullGrad.addColorStop(0.55, "#b45309");
    hullGrad.addColorStop(1, "#78350f");
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Hull seam / belt
    ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-22, 2);
    ctx.lineTo(22, 2);
    ctx.stroke();

    // Glowing cockpit viewport
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(9, -2, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Specular highlight on glass
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.beginPath();
    ctx.arc(6.5, -4.5, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
