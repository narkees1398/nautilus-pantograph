// Two-node interactive linkage system connected by a spring tether

export class TwoNodeLinkage {
  constructor(bounds) {
    this.bounds = bounds;
    this.restLength = 150;
    this.springK = 8.5;
    this.damping = 3.2;
    this.time = 0;
    this.ripple = 0; // visual pulse along tether when disturbed
    this.reset();
  }

  reset() {
    this.restLength = 150;
    this.nodes = [
      {
        id: "A",
        x: 340,
        y: 280,
        vx: 0,
        vy: 0,
        radius: 18,
        glow: 0,
      },
      {
        id: "B",
        x: 620,
        y: 280,
        vx: 0,
        vy: 0,
        radius: 18,
        glow: 0,
      },
    ];
    this.ripple = 0;
  }

  adjustSpan(delta) {
    this.restLength = Math.max(75, Math.min(340, this.restLength + delta));
    const [a, b] = this.nodes;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = dx / dist;
    const ny = dy / dist;
    const push = delta * 1.6;
    a.vx -= nx * push;
    a.vy -= ny * push;
    b.vx += nx * push;
    b.vy += ny * push;
    this.ripple = Math.min(1, this.ripple + 0.35);
  }

  applyPulse(originX, originY, maxRadius = 150, force = 320) {
    let hit = false;
    for (const node of this.nodes) {
      const dx = node.x - originX;
      const dy = node.y - originY;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.001 && dist < maxRadius) {
        const strength = (1 - dist / maxRadius) * force;
        node.vx += (dx / dist) * strength;
        node.vy += (dy / dist) * strength;
        node.glow = 1;
        hit = true;
      }
    }
    if (hit) {
      this.ripple = 1;
    }
  }

  update(dt, player, frictionMode = "normal") {
    this.time += dt;
    this.ripple = Math.max(0, this.ripple - dt * 1.4);

    const [a, b] = this.nodes;
    const springScale = frictionMode === "high" ? 0.35 : frictionMode === "zero" ? 1.15 : 1;
    const pushScale = frictionMode === "high" ? 0.4 : frictionMode === "zero" ? 1.35 : 1;

    // Spring tether force between node A and node B
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const stretch = dist - this.restLength;
    const nx = dx / dist;
    const ny = dy / dist;

    const springForce = stretch * this.springK * springScale;
    a.vx += nx * springForce * dt;
    a.vy += ny * springForce * dt;
    b.vx -= nx * springForce * dt;
    b.vy -= ny * springForce * dt;

    // Player collision push interaction
    if (player) {
      for (const node of this.nodes) {
        const pdx = node.x - player.x;
        const pdy = node.y - player.y;
        const pdist = Math.hypot(pdx, pdy);
        const minDist = node.radius + player.radius + 2;

        if (pdist > 0.001 && pdist < minDist) {
          const pnx = pdx / pdist;
          const pny = pdy / pdist;
          const overlap = minDist - pdist;

          // Separate node from player
          node.x += pnx * overlap * 0.85;
          node.y += pny * overlap * 0.85;

          // Transfer momentum (reduced under high friction)
          node.vx += (pnx * 190 + player.vx * 0.35) * pushScale;
          node.vy += (pny * 190 + player.vy * 0.35) * pushScale;
          node.glow = 1;
          this.ripple = Math.min(1, this.ripple + 0.5);
        }
      }
    }

    // Integrate motion, apply drag & keep inside bounds
    const activeDamping =
      frictionMode === "high" ? 9.5 : frictionMode === "zero" ? 0.12 : this.damping;
    const damp = Math.exp(-activeDamping * dt);
    for (const node of this.nodes) {
      node.vx *= damp;
      node.vy *= damp;
      node.x += node.vx * dt;
      node.y += node.vy * dt;
      node.glow = Math.max(0, node.glow - dt * 2.2);

      // Gentle buoyancy sway
      node.y += Math.sin(this.time * 2 + (node.id === "A" ? 0 : Math.PI)) * 6 * dt;

      if (node.x < this.bounds.minX + node.radius) {
        node.x = this.bounds.minX + node.radius;
        node.vx = Math.abs(node.vx) * 0.6;
      } else if (node.x > this.bounds.maxX - node.radius) {
        node.x = this.bounds.maxX - node.radius;
        node.vx = -Math.abs(node.vx) * 0.6;
      }

      if (node.y < this.bounds.minY + node.radius) {
        node.y = this.bounds.minY + node.radius;
        node.vy = Math.abs(node.vy) * 0.6;
      } else if (node.y > this.bounds.maxY - node.radius) {
        node.y = this.bounds.maxY - node.radius;
        node.vy = -Math.abs(node.vy) * 0.6;
      }
    }
  }

  render(ctx) {
    const [a, b] = this.nodes;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const tension = Math.min(1, Math.abs(dist - this.restLength) / 140);

    ctx.save();

    // Tether line color shifts from calm teal to high-tension amber
    const r = Math.round(94 + (251 - 94) * tension);
    const g = Math.round(234 + (146 - 234) * tension);
    const bl = Math.round(212 + (60 - 212) * tension);

    // Outer glow tether
    ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${0.28 + this.ripple * 0.35})`;
    ctx.lineWidth = 8 + this.ripple * 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // Inner linkage cable
    ctx.strokeStyle = `rgb(${r}, ${g}, ${bl})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // Traveling pulse bead along tether
    const t = (this.time * 0.9) % 1;
    const px = a.x + (b.x - a.x) * t;
    const py = a.y + (b.y - a.y) * t;
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.arc(px, py, 3 + this.ripple * 2, 0, Math.PI * 2);
    ctx.fill();

    // Draw each linked node
    for (const node of this.nodes) {
      const pulse = 1 + Math.sin(this.time * 3.2) * 0.06 + node.glow * 0.18;
      const glowRadius = node.radius * (1.7 + node.glow * 0.8);

      const halo = ctx.createRadialGradient(node.x, node.y, 4, node.x, node.y, glowRadius);
      halo.addColorStop(0, `rgba(${r}, ${g}, ${bl}, ${0.45 + node.glow * 0.35})`);
      halo.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(node.x, node.y, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Metallic outer casing
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = `rgb(${r}, ${g}, ${bl})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner brass ring
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * 0.65 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Node label
      ctx.fillStyle = "#f1f5f9";
      ctx.font = "700 12px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(node.id, node.x, node.y + 0.5);
    }

    ctx.restore();
  }
}
