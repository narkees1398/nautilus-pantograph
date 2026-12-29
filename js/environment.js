// Abyssal trench vent environment renderer

export class TrenchEnvironment {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;

    // Hydrothermal vents along the trench floor
    this.vents = [
      { x: 220, width: 46, height: 68, intensity: 1.0 },
      { x: 480, width: 62, height: 92, intensity: 1.25 },
      { x: 745, width: 42, height: 60, intensity: 0.9 },
    ];

    // Rising plume / bubble particles from vents
    this.plumeParticles = [];
    for (const vent of this.vents) {
      for (let i = 0; i < 14; i++) {
        this.plumeParticles.push(this.createPlumeParticle(vent, Math.random()));
      }
    }

    // Floating marine snow / bioluminescent specks
    this.snow = Array.from({ length: 55 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 1.8,
      speedY: -6 + Math.random() * 18,
      drift: (Math.random() - 0.5) * 10,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.15 + Math.random() * 0.45,
      tint: Math.random() > 0.78 ? "#5eead4" : "#cbd5e1",
    }));

    // Precomputed distant trench wall silhouette points
    this.farLeftRidge = [
      [0, 0], [180, 0], [140, 110], [195, 220], [150, 340], [210, 440], [0, 540],
    ];
    this.farRightRidge = [
      [width, 0], [width - 175, 0], [width - 135, 130], [width - 190, 240],
      [width - 145, 360], [width - 205, 455], [width, 540],
    ];

    // Uneven trench floor ridge
    this.floorPoints = [
      [0, 470], [90, 482], [175, 468], [260, 486], [355, 478],
      [430, 492], [530, 488], [620, 472], [710, 485], [810, 470],
      [895, 482], [960, 466], [960, 540], [0, 540],
    ];
  }

  createPlumeParticle(vent, progress = 0) {
    return {
      vent,
      progress, // 0 at vent lip -> 1 high in column
      offsetX: (Math.random() - 0.5) * (vent.width * 0.55),
      driftAmp: 6 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      speed: 0.16 + Math.random() * 0.18,
      baseSize: 4 + Math.random() * 9,
      isBubble: Math.random() > 0.65,
    };
  }

  update(dt) {
    this.time += dt;

    for (const p of this.plumeParticles) {
      p.progress += p.speed * dt;
      if (p.progress >= 1) {
        Object.assign(p, this.createPlumeParticle(p.vent, 0));
      }
    }

    for (const s of this.snow) {
      s.y += s.speedY * dt;
      s.x += (s.drift + Math.sin(this.time * 0.8 + s.phase) * 6) * dt;
      if (s.y < -4) s.y = this.height + 4;
      if (s.y > this.height + 4) s.y = -4;
      if (s.x < -4) s.x = this.width + 4;
      if (s.x > this.width + 4) s.x = -4;
    }
  }

  render(ctx) {
    this.drawBackdrop(ctx);
    this.drawLightShafts(ctx);
    this.drawFarTrenchWalls(ctx);
    this.drawChamberStructures(ctx);
    this.drawPlumes(ctx);
    this.drawFloor(ctx);
    this.drawVents(ctx);
    this.drawMarineSnow(ctx);
    this.drawVignette(ctx);
  }

  drawBackdrop(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, "#020617");
    grad.addColorStop(0.45, "#051929");
    grad.addColorStop(0.78, "#082738");
    grad.addColorStop(1, "#1a1418");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle deep volcanic haze from center vent
    const pulse = 0.9 + Math.sin(this.time * 1.4) * 0.1;
    const haze = ctx.createRadialGradient(
      this.width * 0.5,
      this.height - 40,
      30,
      this.width * 0.5,
      this.height - 40,
      380 * pulse
    );
    haze.addColorStop(0, "rgba(251, 146, 60, 0.22)");
    haze.addColorStop(0.45, "rgba(234, 88, 12, 0.08)");
    haze.addColorStop(1, "rgba(2, 6, 23, 0)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  drawLightShafts(ctx) {
    ctx.save();
    const shafts = [
      { x: 260, w: 90, alpha: 0.045 },
      { x: 470, w: 140, alpha: 0.06 },
      { x: 690, w: 80, alpha: 0.035 },
    ];
    for (const s of shafts) {
      const sway = Math.sin(this.time * 0.35 + s.x * 0.01) * 18;
      const g = ctx.createLinearGradient(s.x, 0, s.x + 80, this.height * 0.85);
      g.addColorStop(0, `rgba(94, 234, 212, ${s.alpha})`);
      g.addColorStop(1, "rgba(94, 234, 212, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(s.x - s.w * 0.4 + sway, 0);
      ctx.lineTo(s.x + s.w * 0.4 + sway, 0);
      ctx.lineTo(s.x + s.w * 1.15 + sway * 1.5, this.height * 0.9);
      ctx.lineTo(s.x - s.w * 0.55 + sway * 1.5, this.height * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawPolygon(ctx, points, fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0], points[i][1]);
    }
    ctx.closePath();
    ctx.fill();
  }

  drawFarTrenchWalls(ctx) {
    this.drawPolygon(ctx, this.farLeftRidge, "#061523");
    this.drawPolygon(ctx, this.farRightRidge, "#061523");

    // Subtle rim highlight along inner edges
    ctx.strokeStyle = "rgba(56, 189, 248, 0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(180, 0);
    for (let i = 2; i < this.farLeftRidge.length - 1; i++) {
      ctx.lineTo(this.farLeftRidge[i][0], this.farLeftRidge[i][1]);
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(this.width - 175, 0);
    for (let i = 2; i < this.farRightRidge.length - 1; i++) {
      ctx.lineTo(this.farRightRidge[i][0], this.farRightRidge[i][1]);
    }
    ctx.stroke();
  }

  drawChamberStructures(ctx) {
    // Left and right industrial chamber bulkheads anchored to trench walls
    this.drawBulkhead(ctx, 0, 120, 108, 360, "left");
    this.drawBulkhead(ctx, this.width - 108, 120, 108, 360, "right");

    // Upper overhead chamber arch girder spanning the trench opening
    ctx.save();
    ctx.fillStyle = "#16202e";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.fillRect(0, 0, this.width, 28);
    ctx.strokeRect(0, 0, this.width, 28);

    // Structural rivets / cross-struts along top beam
    ctx.fillStyle = "#475569";
    for (let x = 24; x < this.width; x += 64) {
      ctx.beginPath();
      ctx.arc(x, 14, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawBulkhead(ctx, x, y, w, h, side) {
    ctx.save();

    // Main steel chamber housing
    const bodyGrad = ctx.createLinearGradient(x, y, x + w, y);
    if (side === "left") {
      bodyGrad.addColorStop(0, "#0f172a");
      bodyGrad.addColorStop(1, "#243244");
    } else {
      bodyGrad.addColorStop(0, "#243244");
      bodyGrad.addColorStop(1, "#0f172a");
    }
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(x, y, w, h);

    // Brass / steel trim edge
    const edgeX = side === "left" ? x + w - 8 : x;
    ctx.fillStyle = "#3b4c63";
    ctx.fillRect(edgeX, y, 8, h);

    // Horizontal reinforcement ribs
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.5;
    for (let ry = y + 36; ry < y + h; ry += 88) {
      ctx.fillRect(x, ry, w, 14);
      ctx.strokeRect(x, ry, w, 14);
    }

    // Glowing chamber portholes
    const portX = side === "left" ? x + 52 : x + w - 52;
    const portPositions = [y + 84, y + 172, y + 260];
    for (const py of portPositions) {
      const glow = ctx.createRadialGradient(portX, py, 2, portX, py, 26);
      glow.addColorStop(0, "rgba(56, 189, 248, 0.55)");
      glow.addColorStop(0.5, "rgba(14, 165, 233, 0.2)");
      glow.addColorStop(1, "rgba(14, 165, 233, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(portX, py, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#0ea5e9";
      ctx.beginPath();
      ctx.arc(portX, py, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Pipe flange connecting down into floor
    const pipeX = side === "left" ? x + w - 28 : x + 12;
    ctx.fillStyle = "#334155";
    ctx.fillRect(pipeX, y + h - 40, 16, 70);

    ctx.restore();
  }

  drawPlumes(ctx) {
    ctx.save();
    for (const p of this.plumeParticles) {
      const ventTopY = this.height - 52 - p.vent.height;
      const y = ventTopY - p.progress * 260;
      const sway = Math.sin(this.time * 1.8 + p.phase + p.progress * 4) * p.driftAmp * p.progress;
      const x = p.vent.x + p.offsetX + sway;

      if (p.isBubble) {
        const r = Math.max(1.5, p.baseSize * 0.32 * (1 - p.progress * 0.3));
        const alpha = (1 - p.progress) * 0.55;
        ctx.strokeStyle = `rgba(186, 230, 253, ${alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const r = p.baseSize * (1 + p.progress * 2.1);
        const alpha = (1 - p.progress) * 0.24 * p.vent.intensity;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        if (p.progress < 0.22) {
          g.addColorStop(0, `rgba(251, 146, 60, ${alpha * 1.3})`);
          g.addColorStop(1, "rgba(15, 23, 42, 0)");
        } else {
          g.addColorStop(0, `rgba(71, 85, 105, ${alpha})`);
          g.addColorStop(1, "rgba(15, 23, 42, 0)");
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawFloor(ctx) {
    const floorGrad = ctx.createLinearGradient(0, 460, 0, this.height);
    floorGrad.addColorStop(0, "#1e293b");
    floorGrad.addColorStop(0.5, "#0f172a");
    floorGrad.addColorStop(1, "#020617");
    this.drawPolygon(ctx, this.floorPoints, floorGrad);

    // Subtle ridge highlight along trench floor
    ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.floorPoints[0][0], this.floorPoints[0][1]);
    for (let i = 1; i < this.floorPoints.length - 2; i++) {
      ctx.lineTo(this.floorPoints[i][0], this.floorPoints[i][1]);
    }
    ctx.stroke();
  }

  drawVents(ctx) {
    const baseY = this.height - 50;
    for (const v of this.vents) {
      const topY = baseY - v.height;
      const halfW = v.width / 2;

      // Volcanic chimney body
      const chimneyGrad = ctx.createLinearGradient(v.x - halfW, topY, v.x + halfW, baseY);
      chimneyGrad.addColorStop(0, "#334155");
      chimneyGrad.addColorStop(0.5, "#1e293b");
      chimneyGrad.addColorStop(1, "#0f172a");

      ctx.fillStyle = chimneyGrad;
      ctx.beginPath();
      ctx.moveTo(v.x - halfW * 1.15, baseY + 12);
      ctx.lineTo(v.x - halfW * 0.55, topY);
      ctx.lineTo(v.x + halfW * 0.55, topY);
      ctx.lineTo(v.x + halfW * 1.15, baseY + 12);
      ctx.closePath();
      ctx.fill();

      // Flickering vent mouth glow
      const flicker = 0.85 + Math.sin(this.time * 5.2 + v.x) * 0.15;
      const mouthGlow = ctx.createRadialGradient(v.x, topY, 2, v.x, topY, v.width * 0.9 * flicker);
      mouthGlow.addColorStop(0, "rgba(253, 186, 116, 0.85)");
      mouthGlow.addColorStop(0.35, "rgba(249, 115, 22, 0.35)");
      mouthGlow.addColorStop(1, "rgba(249, 115, 22, 0)");
      ctx.fillStyle = mouthGlow;
      ctx.beginPath();
      ctx.arc(v.x, topY, v.width * 0.9 * flicker, 0, Math.PI * 2);
      ctx.fill();

      // Bright inner ember lip
      ctx.fillStyle = "#fdba74";
      ctx.beginPath();
      ctx.ellipse(v.x, topY + 1, halfW * 0.45, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawMarineSnow(ctx) {
    ctx.save();
    for (const s of this.snow) {
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawVignette(ctx) {
    const vig = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      this.height * 0.32,
      this.width / 2,
      this.height / 2,
      this.width * 0.65
    );
    vig.addColorStop(0, "rgba(2, 6, 23, 0)");
    vig.addColorStop(1, "rgba(2, 6, 23, 0.55)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);
  }
}
