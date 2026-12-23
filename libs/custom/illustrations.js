// Lightweight animated micro-illustrations for modalities, section headers, and artifact badges.
(() => {
  const INK = "#2e2b33";
  const INK_SOFT = "rgba(46, 43, 51, 0.32)";
  const PAPER = "#faf9f7";

  const PALETTE = {
    pixels:   { accent: "#cf44db", soft: "#f8e6fa", mid: "#e49ceb" },
    cells:    { accent: "#425fff", soft: "#e8edff", mid: "#9cb0ff" },
    text:     { accent: "#03a39e", soft: "#e2f6f5", mid: "#84d7d4" },
    monomers: { accent: "#8337ed", soft: "#f0e6fe", mid: "#bf97f8" },
  };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function roundRectPath(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function drawCircle(c, x, y, r, fill, stroke, lw = 1.5) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }

  // =========================================================================
  // 1. FOUR TOKEN TYPES (full 160x88 cards)
  // =========================================================================

  // Pixels in images: patch mosaic with a sweeping attribution reticle.
  function drawPixelsCard(c, phase) {
    const pal = PALETTE.pixels;
    const cols = 5, rows = 3;
    const tileW = 22, tileH = 19, gap = 4;
    const startX = (160 - (cols * tileW + (cols - 1) * gap)) / 2;
    const startY = (88 - (rows * tileH + (rows - 1) * gap)) / 2;

    // Scanner smoothly visits salient tiles (1,1) and (3,1) then loops
    const waypoints = [
      { col: 0.4, row: 0.3 },
      { col: 1.0, row: 1.0 },
      { col: 1.0, row: 1.0 },
      { col: 2.2, row: 0.5 },
      { col: 3.0, row: 1.0 },
      { col: 3.0, row: 1.0 },
      { col: 3.7, row: 1.6 },
      { col: 0.4, row: 0.3 },
    ];
    const seg = phase * (waypoints.length - 1);
    const idx = Math.floor(seg);
    const frac = smoothstep(0, 1, seg - idx);
    const w0 = waypoints[idx];
    const w1 = waypoints[Math.min(idx + 1, waypoints.length - 1)];
    const scanCol = lerp(w0.col, w1.col, frac);
    const scanRow = lerp(w0.row, w1.row, frac);

    const salient = [
      { col: 1, row: 1 },
      { col: 3, row: 1 },
    ];

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = startX + col * (tileW + gap);
        const y = startY + r * (tileH + gap);
        const isSalient = salient.some(s => s.col === col && s.row === r);
        const dist = Math.hypot(col - scanCol, r - scanRow);
        const focus = clamp(1 - dist / 1.15, 0, 1);

        roundRectPath(c, x, y, tileW, tileH, 3.5);
        if (isSalient) {
          c.fillStyle = focus > 0.25 ? pal.mid : pal.soft;
        } else {
          c.fillStyle = (col + r) % 2 === 0 ? "#f2eff4" : "#ebe8ee";
        }
        c.fill();
        c.strokeStyle = isSalient && focus > 0.35 ? pal.accent : "rgba(46,43,51,0.22)";
        c.lineWidth = isSalient && focus > 0.35 ? 1.6 : 1.1;
        c.stroke();

        // Subtle histological/terrain internal strokes
        c.beginPath();
        if (isSalient) {
          c.arc(x + tileW * 0.5, y + tileH * 0.5, 4.2 + focus * 1.4, 0, Math.PI * 2);
          c.strokeStyle = pal.accent;
          c.lineWidth = 1.3;
          c.stroke();
        } else if ((col + r * 2) % 3 === 0) {
          c.moveTo(x + 4, y + tileH - 5);
          c.quadraticCurveTo(x + tileW * 0.5, y + 5, x + tileW - 4, y + tileH - 7);
          c.strokeStyle = "rgba(46,43,51,0.18)";
          c.lineWidth = 1.1;
          c.stroke();
        }
      }
    }

    // Sliding attribution viewfinder
    const sx = startX + scanCol * (tileW + gap) - 3;
    const sy = startY + scanRow * (tileH + gap) - 3;
    const sw = tileW + 6, sh = tileH + 6;
    const tick = 5;
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    // 4 crisp corner brackets
    c.moveTo(sx, sy + tick); c.lineTo(sx, sy); c.lineTo(sx + tick, sy);
    c.moveTo(sx + sw - tick, sy); c.lineTo(sx + sw, sy); c.lineTo(sx + sw, sy + tick);
    c.moveTo(sx + sw, sy + sh - tick); c.lineTo(sx + sw, sy + sh); c.lineTo(sx + sw - tick, sy + sh);
    c.moveTo(sx + tick, sy + sh); c.lineTo(sx, sy + sh); c.lineTo(sx, sy + sh - tick);
    c.stroke();
  }

  // Cells in tumors: organic spatial cell graph with propagating niche attribution.
  function drawCellsCard(c, phase) {
    const pal = PALETTE.cells;
    const nodes = [
      { x: 30,  y: 30, r: 9,  salient: false },
      { x: 56,  y: 22, r: 8,  salient: false },
      { x: 46,  y: 56, r: 10, salient: false },
      { x: 80,  y: 42, r: 11, salient: true  },
      { x: 106, y: 27, r: 9.5, salient: true },
      { x: 112, y: 58, r: 10, salient: true  },
      { x: 136, y: 39, r: 8.5, salient: false },
      { x: 78,  y: 70, r: 7.5, salient: false },
    ];
    const edges = [
      [0, 1], [0, 2], [1, 3], [2, 3], [2, 7],
      [3, 4], [3, 5], [4, 5], [4, 6], [5, 6], [3, 7], [5, 7],
    ];

    const pulse = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
    const waveR = 8 + phase * 44;

    // Gentle attribution wave centered on the salient tumor niche
    c.save();
    c.beginPath();
    c.arc(96, 42, waveR, 0, Math.PI * 2);
    c.strokeStyle = `rgba(66, 95, 255, ${(1 - phase) * 0.45})`;
    c.lineWidth = 1.6;
    c.stroke();
    c.restore();

    // Spatial graph edges
    for (const [i, j] of edges) {
      const a = nodes[i], b = nodes[j];
      const hot = a.salient && b.salient;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.strokeStyle = hot ? pal.accent : "rgba(46,43,51,0.22)";
      c.lineWidth = hot ? 1.8 : 1.1;
      c.stroke();
    }

    // Organic cell shapes with subtle breathing
    nodes.forEach((n, idx) => {
      const breathe = Math.sin(phase * Math.PI * 2 + idx * 0.9) * 0.8;
      const rr = n.r + (n.salient ? breathe * 1.1 : breathe * 0.45);
      c.beginPath();
      const pts = 7;
      for (let k = 0; k <= pts; k++) {
        const ang = (k / pts) * Math.PI * 2;
        const wob = 1 + 0.13 * Math.sin(ang * 3 + idx * 1.7);
        const px = n.x + Math.cos(ang) * rr * wob;
        const py = n.y + Math.sin(ang) * rr * wob;
        if (k === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fillStyle = n.salient ? (pulse > 0.35 ? pal.mid : pal.soft) : "#f0eff4";
      c.fill();
      c.strokeStyle = n.salient ? INK : "rgba(46,43,51,0.45)";
      c.lineWidth = n.salient ? 1.7 : 1.2;
      c.stroke();

      // Tiny nucleus dot
      drawCircle(c, n.x + 1.2, n.y - 0.8, n.salient ? 2.6 : 1.9, n.salient ? pal.accent : "rgba(46,43,51,0.28)", null);
    });
  }

  // Text spans in natural language: document lines + longitudinal timeline grounding arc.
  function drawTextCard(c, phase) {
    const pal = PALETTE.text;
    // Mini note sheet
    roundRectPath(c, 16, 12, 128, 46, 5);
    c.fillStyle = "#ffffff";
    c.fill();
    c.strokeStyle = "rgba(46,43,51,0.28)";
    c.lineWidth = 1.3;
    c.stroke();

    // Text line bars
    const lines = [
      { x: 25, y: 22, w: 58 },
      { x: 89, y: 22, w: 44 },
      { x: 25, y: 33, w: 32 },
      { x: 63, y: 33, w: 46, span: 0 },
      { x: 115, y: 33, w: 18 },
      { x: 25, y: 44, w: 42, span: 1 },
      { x: 73, y: 44, w: 54 },
    ];

    const activeSpan = phase < 0.5 ? 0 : 1;
    const localP = (phase % 0.5) / 0.5;
    const hiReveal = smoothstep(0.05, 0.35, localP) * (1 - smoothstep(0.82, 0.98, localP));

    for (const ln of lines) {
      const isHot = ln.span === activeSpan;
      if (isHot && hiReveal > 0.01) {
        roundRectPath(c, ln.x - 2, ln.y - 3, (ln.w + 4) * hiReveal, 8, 3);
        c.fillStyle = pal.mid;
        c.fill();
      }
      c.beginPath();
      c.moveTo(ln.x, ln.y + 1);
      c.lineTo(ln.x + ln.w, ln.y + 1);
      c.strokeStyle = isHot && hiReveal > 0.2 ? INK : "rgba(46,43,51,0.26)";
      c.lineWidth = isHot && hiReveal > 0.2 ? 2.2 : 1.9;
      c.stroke();
    }

    // Longitudinal timeline track below
    const ty = 72;
    c.beginPath();
    c.moveTo(22, ty);
    c.lineTo(138, ty);
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.stroke();

    const ticks = [34, 62, 92, 122];
    const targetTick = activeSpan === 0 ? 2 : 0;
    ticks.forEach((tx, idx) => {
      const hot = idx === targetTick && hiReveal > 0.25;
      drawCircle(c, tx, ty, hot ? 4.3 : 2.8, hot ? pal.accent : "#ffffff", INK, 1.4);
    });

    // Grounding arc linking highlighted span to its dated timeline event
    const src = activeSpan === 0 ? { x: 86, y: 39 } : { x: 46, y: 50 };
    const dst = { x: ticks[targetTick], y: ty - 5 };
    const arcProgress = smoothstep(0.22, 0.58, localP) * (1 - smoothstep(0.82, 0.98, localP));
    if (arcProgress > 0.02) {
      c.save();
      c.globalAlpha = arcProgress;
      c.beginPath();
      c.moveTo(src.x, src.y);
      c.quadraticCurveTo((src.x + dst.x) / 2 + (activeSpan === 0 ? 12 : -10), (src.y + dst.y) / 2 + 4, dst.x, dst.y);
      c.strokeStyle = pal.accent;
      c.lineWidth = 1.7;
      c.setLineDash([3, 2.5]);
      c.stroke();
      c.restore();
    }
  }

  // Monomers in biological sequences: breathing double helix with traveling motif highlight.
  function drawMonomersCard(c, phase) {
    const pal = PALETTE.monomers;
    const x0 = 18, x1 = 142, cy = 44, amp = 17;
    const steps = 11;
    const omega = phase * Math.PI * 2;
    const focusX = lerp(x0 + 18, x1 - 18, 0.5 - 0.5 * Math.cos(omega));

    // Base-pair rungs
    for (let i = 0; i < steps; i++) {
      const u = i / (steps - 1);
      const x = lerp(x0, x1, u);
      const ang = u * Math.PI * 2.5 + omega;
      const yA = cy + Math.sin(ang) * amp;
      const yB = cy - Math.sin(ang) * amp;
      const dist = Math.abs(x - focusX);
      const hot = clamp(1 - dist / 28, 0, 1);

      c.beginPath();
      c.moveTo(x, yA);
      c.lineTo(x, yB);
      c.strokeStyle = hot > 0.3 ? pal.accent : "rgba(46,43,51,0.24)";
      c.lineWidth = hot > 0.3 ? 2.0 : 1.3;
      c.stroke();
    }

    // Two sinusoidal strands
    for (let strand = 0; strand < 2; strand++) {
      c.beginPath();
      for (let k = 0; k <= 48; k++) {
        const u = k / 48;
        const x = lerp(x0, x1, u);
        const ang = u * Math.PI * 2.5 + omega + strand * Math.PI;
        const y = cy + Math.sin(ang) * amp;
        if (k === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = strand === 0 ? INK : pal.accent;
      c.lineWidth = 2.0;
      c.stroke();
    }

    // Monomer beads along strands (salient motif glows violet)
    for (let i = 0; i < steps; i++) {
      const u = i / (steps - 1);
      const x = lerp(x0, x1, u);
      const ang = u * Math.PI * 2.5 + omega;
      const dist = Math.abs(x - focusX);
      const hot = clamp(1 - dist / 28, 0, 1);
      const yA = cy + Math.sin(ang) * amp;
      const yB = cy - Math.sin(ang) * amp;
      const r = 3.1 + hot * 1.6;
      drawCircle(c, x, yA, r, hot > 0.35 ? pal.accent : pal.soft, INK, 1.3);
      drawCircle(c, x, yB, r, hot > 0.35 ? pal.mid : "#ffffff", INK, 1.3);
    }
  }

  // =========================================================================
  // 2. MINI TOKEN BADGES (24x18 icons for per-artifact chips)
  // =========================================================================

  function drawPixelsMini(c, phase) {
    const pal = PALETTE.pixels;
    const active = Math.floor(phase * 4) % 4;
    const coords = [[3, 2], [13, 2], [3, 10], [13, 10]];
    coords.forEach(([x, y], idx) => {
      roundRectPath(c, x, y, 8, 6, 1.5);
      c.fillStyle = idx === active ? pal.accent : pal.soft;
      c.fill();
      c.strokeStyle = idx === active ? INK : pal.accent;
      c.lineWidth = 1.1;
      c.stroke();
    });
  }

  function drawCellsMini(c, phase) {
    const pal = PALETTE.cells;
    const pulse = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
    const pts = [[6, 6], [17, 5], [12, 13]];
    c.beginPath();
    c.moveTo(6, 6); c.lineTo(17, 5); c.lineTo(12, 13); c.closePath();
    c.strokeStyle = pal.accent;
    c.lineWidth = 1.2;
    c.stroke();
    pts.forEach(([x, y], idx) => {
      const hot = idx === 2;
      drawCircle(c, x, y, hot ? 3.2 + pulse * 0.7 : 2.7, hot ? pal.accent : pal.soft, INK, 1.1);
    });
  }

  function drawTextMini(c, phase) {
    const pal = PALETTE.text;
    const slide = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
    // Highlight pill
    roundRectPath(c, 3 + slide * 6, 6.5, 11, 5, 2);
    c.fillStyle = pal.mid;
    c.fill();
    // Three crisp lines
    const ys = [4, 9, 14];
    const ws = [16, 18, 12];
    ys.forEach((y, idx) => {
      c.beginPath();
      c.moveTo(3, y);
      c.lineTo(3 + ws[idx], y);
      c.strokeStyle = idx === 1 ? INK : "rgba(46,43,51,0.45)";
      c.lineWidth = 1.5;
      c.stroke();
    });
  }

  function drawMonomersMini(c, phase) {
    const pal = PALETTE.monomers;
    const omega = phase * Math.PI * 2;
    for (let s = 0; s < 2; s++) {
      c.beginPath();
      for (let k = 0; k <= 16; k++) {
        const u = k / 16;
        const x = 2 + u * 20;
        const y = 9 + Math.sin(u * Math.PI * 2 + omega + s * Math.PI) * 5;
        if (k === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = s === 0 ? INK : pal.accent;
      c.lineWidth = 1.4;
      c.stroke();
    }
    const mx = 12;
    const my = 9 + Math.sin(Math.PI + omega) * 5;
    drawCircle(c, mx, my, 2.3, pal.accent, INK, 1.0);
  }

  // =========================================================================
  // 3. SECTION-HEADER VIGNETTES (156x52)
  // =========================================================================

  // Bio: long-context ribbon -> attribution lens -> test-time steered trajectory.
  function drawBioVignette(c, phase) {
    const omega = phase * Math.PI * 2;
    const steer = 0.5 - 0.5 * Math.cos(omega);

    // Incoming long-context sequence
    c.beginPath();
    for (let k = 0; k <= 26; k++) {
      const u = k / 26;
      const x = 8 + u * 64;
      const y = 27 + Math.sin(u * Math.PI * 3 - omega) * 5.5;
      if (k === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.strokeStyle = "rgba(46,43,51,0.38)";
    c.lineWidth = 1.7;
    c.stroke();

    // Salient tokens traveling along context
    for (let i = 0; i < 4; i++) {
      const u = ((i * 0.25 + phase * 0.8) % 1);
      const x = 10 + u * 60;
      const y = 27 + Math.sin(u * Math.PI * 3 - omega) * 5.5;
      const hot = i % 2 === 0;
      drawCircle(c, x, y, hot ? 3.2 : 2.1, hot ? PALETTE.monomers.accent : "#ffffff", INK, 1.2);
    }

    // Attribution / steering lens at center
    c.save();
    c.beginPath();
    c.ellipse(78, 27, 8, 17, 0, 0, Math.PI * 2);
    c.fillStyle = "rgba(131, 55, 237, 0.12)";
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.7;
    c.stroke();
    c.restore();

    // Unsteered dashed baseline trajectory (drifting down)
    c.save();
    c.setLineDash([3, 3]);
    c.beginPath();
    c.moveTo(86, 27);
    c.quadraticCurveTo(116, 36, 144, 41);
    c.strokeStyle = "rgba(46,43,51,0.28)";
    c.lineWidth = 1.4;
    c.stroke();
    c.restore();

    // Test-time steered trajectory (lifting smoothly toward target star)
    const tipY = lerp(31, 14, steer);
    c.beginPath();
    c.moveTo(86, 27);
    c.quadraticCurveTo(114, lerp(29, 17, steer), 141, tipY);
    c.strokeStyle = PALETTE.text.accent;
    c.lineWidth = 2.0;
    c.stroke();

    // Tiny discovery diamond at target
    const tx = 144, ty = 14;
    const s = 3.5 + steer * 1.4;
    c.beginPath();
    c.moveTo(tx, ty - s);
    c.lineTo(tx + s, ty);
    c.lineTo(tx, ty + s);
    c.lineTo(tx - s, ty);
    c.closePath();
    c.fillStyle = steer > 0.55 ? PALETTE.monomers.accent : PALETTE.monomers.soft;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.3;
    c.stroke();
  }

  // Research Artifacts: 4 modality mini-icons on a track with a gliding prospector lens.
  let researchNudge = 0;
  function drawResearchVignette(c, phase) {
    const p = (phase + researchNudge) % 1;
    const order = ["monomers", "cells", "pixels", "text"];
    const xs = [24, 60, 96, 132];
    const cy = 26;

    // Subtle track
    c.beginPath();
    c.moveTo(16, cy);
    c.lineTo(140, cy);
    c.strokeStyle = "rgba(46,43,51,0.16)";
    c.lineWidth = 1.4;
    c.stroke();

    // Gliding lens position
    const seg = p * 4;
    const idx = Math.floor(seg) % 4;
    const next = (idx + 1) % 4;
    const f = smoothstep(0.18, 0.82, seg - Math.floor(seg));
    const lensX = idx < 3 ? lerp(xs[idx], xs[next], f) : lerp(xs[3], xs[0], f);
    const activePal = PALETTE[order[Math.round(seg) % 4]];

    // Draw each miniature modality glyph
    order.forEach((key, i) => {
      const cx = xs[i];
      const pal = PALETTE[key];
      const dist = Math.abs(cx - lensX);
      const hot = clamp(1 - dist / 22, 0, 1);

      drawCircle(c, cx, cy, 12.5, hot > 0.3 ? pal.soft : "#ffffff", hot > 0.3 ? pal.accent : "rgba(46,43,51,0.22)", hot > 0.3 ? 1.5 : 1.1);

      c.save();
      c.translate(cx - 12, cy - 9);
      if (key === "pixels") drawPixelsMini(c, p);
      else if (key === "cells") drawCellsMini(c, p);
      else if (key === "text") drawTextMini(c, p);
      else drawMonomersMini(c, p);
      c.restore();
    });

    // Prospector magnifying ring
    drawCircle(c, lensX, cy, 15.5, null, INK, 1.8);
    c.beginPath();
    c.moveTo(lensX + 11, cy + 11);
    c.lineTo(lensX + 16, cy + 16);
    c.strokeStyle = activePal.accent;
    c.lineWidth = 2.4;
    c.stroke();
  }

  // Etcetera: 4 motifs visible side-by-side in sequential order with warm gold accents
  // (1) drawing on a tablet, (2) graphic/visual design, (3) architectural photography, (4) sound design.
  function drawEtceteraVignette(c, phase) {
    const GOLD = { accent: "#d49b1a", mid: "#ecc765", soft: "#fbf1d2", glow: "rgba(212, 155, 26, 0.28)" };
    const omega = phase * Math.PI * 2;
    // Soft sequential accent pulse moving left -> right across all 4 motifs
    const focus = phase * 4;
    const weight = (center) => {
      const d = Math.min(Math.abs(focus - center), Math.abs(focus - (center + 4)), Math.abs(focus - (center - 4)));
      return clamp(1 - d / 0.95, 0, 1);
    };
    const w3 = weight(3.5);

    // 1) Drawing on a tablet: sleek tablet screen with a stylus sketching a looping curve
    {
      // Tablet bezel + screen
      roundRectPath(c, 10, 11, 44, 31, 4);
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.stroke();

      // Inner screen border
      roundRectPath(c, 13.5, 14, 37, 25, 2);
      c.strokeStyle = "rgba(46,43,51,0.22)";
      c.lineWidth = 0.9;
      c.stroke();

      // Sketching path on the tablet screen (parametric smooth flourish)
      const drawT = smoothstep(0.05, 0.78, phase);
      const fadeOut = 1 - smoothstep(0.86, 0.99, phase);
      const pts = 28;
      const maxK = Math.max(1, Math.floor(drawT * pts));

      function sketchPt(u) {
        const x = lerp(17, 46, u);
        const y = 27.5 - Math.sin(u * Math.PI * 2.15) * 6.5 - Math.cos(u * Math.PI * 1.1) * 1.6;
        return { x, y };
      }

      c.save();
      c.globalAlpha = fadeOut;
      // Soft gold under-stroke
      c.beginPath();
      for (let k = 0; k <= maxK; k++) {
        const pt = sketchPt(k / pts);
        if (k === 0) c.moveTo(pt.x, pt.y);
        else c.lineTo(pt.x, pt.y);
      }
      c.strokeStyle = GOLD.mid;
      c.lineWidth = 3.0;
      c.stroke();

      // Crisp ink sketch line
      c.beginPath();
      for (let k = 0; k <= maxK; k++) {
        const pt = sketchPt(k / pts);
        if (k === 0) c.moveTo(pt.x, pt.y);
        else c.lineTo(pt.x, pt.y);
      }
      c.strokeStyle = INK;
      c.lineWidth = 1.35;
      c.stroke();
      c.restore();

      // Stylus pen hovering/gliding at the current drawing tip
      const tip = sketchPt(drawT);
      const lift = (1 - fadeOut) * 4;
      const tx = tip.x;
      const ty = tip.y - lift;

      c.save();
      c.translate(tx, ty);
      c.rotate(-0.72);
      // Pen nib
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(4.2, -1.7);
      c.lineTo(4.2, 1.7);
      c.closePath();
      c.fillStyle = GOLD.accent;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.0;
      c.stroke();
      // Pen barrel
      roundRectPath(c, 4.2, -2.1, 15.5, 4.2, 1.4);
      c.fillStyle = "#ffffff";
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      c.stroke();
      // Small gold grip band
      c.beginPath();
      c.moveTo(8, -1.9); c.lineTo(8, 1.9);
      c.strokeStyle = GOLD.accent;
      c.lineWidth = 1.6;
      c.stroke();
      c.restore();
    }

    // 2) Graphic / visual design: Bezier curve with gently swaying gold tangent handles
    c.save();
    c.translate(71, 0);
    {
      const x0 = 12, y0 = 37, x1 = 56, y1 = 16;
      const sway = Math.sin(omega) * 4.2;
      const c1x = 24, c1y = 12 + sway;
      const c2x = 44, c2y = 40 - sway;

      c.strokeStyle = "rgba(46,43,51,0.34)";
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(x0, y0); c.lineTo(c1x, c1y);
      c.moveTo(x1, y1); c.lineTo(c2x, c2y);
      c.stroke();

      c.beginPath();
      c.moveTo(x0, y0);
      c.bezierCurveTo(c1x, c1y, c2x, c2y, x1, y1);
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.stroke();

      drawCircle(c, c1x, c1y, 2.6, GOLD.mid, INK, 1.1);
      drawCircle(c, c2x, c2y, 2.6, GOLD.accent, INK, 1.1);
      roundRectPath(c, x0 - 2.3, y0 - 2.3, 4.6, 4.6, 0.8);
      c.fillStyle = "#ffffff"; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.1; c.stroke();
      roundRectPath(c, x1 - 2.3, y1 - 2.3, 4.6, 4.6, 0.8);
      c.fillStyle = "#ffffff"; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.1; c.stroke();
    }
    c.restore();

    // 3) Architectural photography: simple half-timbered home + gold triangulating aperture window
    c.save();
    c.translate(71, 0);
    {
      const cx = 105, baseY = 42;
      const wallL = 88, wallR = 122, eaveY = 23, peakY = 10;

      // Ground line
      c.beginPath();
      c.moveTo(80, baseY); c.lineTo(130, baseY);
      c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke();

      // House main wall + gable fill
      c.beginPath();
      c.moveTo(wallL, baseY);
      c.lineTo(wallL, eaveY);
      c.lineTo(cx, peakY);
      c.lineTo(wallR, eaveY);
      c.lineTo(wallR, baseY);
      c.closePath();
      c.fillStyle = "#f7f4ec";
      c.fill();
      c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke();

      // Simple half-timber framing (horizontal beams, posts, diagonal braces)
      c.strokeStyle = "rgba(46,43,51,0.68)";
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(wallL, eaveY); c.lineTo(wallR, eaveY);
      c.moveTo(wallL, 32); c.lineTo(wallR, 32);
      c.moveTo(cx, peakY + 1); c.lineTo(cx, eaveY);
      c.moveTo(cx - 8, 17); c.lineTo(cx - 4, eaveY);
      c.moveTo(cx + 8, 17); c.lineTo(cx + 4, eaveY);
      c.moveTo(97, eaveY); c.lineTo(97, baseY);
      c.moveTo(113, eaveY); c.lineTo(113, baseY);
      c.moveTo(wallL, 32); c.lineTo(97, eaveY);
      c.moveTo(wallR, 32); c.lineTo(113, eaveY);
      c.stroke();

      // Small door/window accent
      roundRectPath(c, cx - 3.5, 34, 7, 8, 1);
      c.fillStyle = GOLD.soft;
      c.fill();
      c.strokeStyle = INK; c.lineWidth = 1.1; c.stroke();

      // Overhanging pitched roofline
      c.beginPath();
      c.moveTo(wallL - 3.5, eaveY + 2);
      c.lineTo(cx, peakY - 1);
      c.lineTo(wallR + 3.5, eaveY + 2);
      c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke();

      // Triangulating aperture viewfinder seeking a good framing spot
      const spots = [
        { x: 96,  y: 29 },
        { x: 114, y: 31 },
        { x: 105, y: 21 }, // sweet spot: gable + diagonal timbers
        { x: 105, y: 21 },
        { x: 96,  y: 29 },
      ];
      const seg = phase * (spots.length - 1);
      const si = Math.floor(seg);
      const sf = smoothstep(0.08, 0.92, seg - si);
      const s0 = spots[si];
      const s1 = spots[Math.min(si + 1, spots.length - 1)];
      const fx = lerp(s0.x, s1.x, sf);
      const fy = lerp(s0.y, s1.y, sf);

      const locked = smoothstep(1.85, 2.15, seg) * (1 - smoothstep(2.85, 3.15, seg));
      const shutter = smoothstep(2.38, 2.52, seg) * (1 - smoothstep(2.52, 2.72, seg));

      if (locked > 0.05) {
        c.save();
        c.globalAlpha = locked * 0.55;
        c.setLineDash([2, 2]);
        c.strokeStyle = GOLD.accent;
        c.lineWidth = 0.95;
        c.beginPath();
        c.moveTo(wallL, eaveY); c.lineTo(fx, fy);
        c.moveTo(wallR, eaveY); c.lineTo(fx, fy);
        c.moveTo(cx, peakY); c.lineTo(fx, fy);
        c.stroke();
        c.restore();
      }

      const hw = 9.5 - shutter * 1.2, hh = 7.5 - shutter * 0.9, tk = 3.2;
      c.strokeStyle = GOLD.accent;
      c.lineWidth = locked > 0.25 ? 1.55 : 1.3;
      c.beginPath();
      c.moveTo(fx - hw, fy - hh + tk); c.lineTo(fx - hw, fy - hh); c.lineTo(fx - hw + tk, fy - hh);
      c.moveTo(fx + hw - tk, fy - hh); c.lineTo(fx + hw, fy - hh); c.lineTo(fx + hw, fy - hh + tk);
      c.moveTo(fx - hw, fy + hh - tk); c.lineTo(fx - hw, fy + hh); c.lineTo(fx - hw + tk, fy + hh);
      c.moveTo(fx + hw - tk, fy + hh); c.lineTo(fx + hw, fy + hh); c.lineTo(fx + hw, fy + hh - tk);
      c.stroke();

      const apR = 3.4 - shutter * 1.5;
      drawCircle(c, fx, fy, apR, shutter > 0.2 ? GOLD.glow : null, GOLD.accent, 1.2);
      for (let b = 0; b < 3; b++) {
        const ba = (b / 3) * Math.PI * 2 + phase * Math.PI;
        c.beginPath();
        c.moveTo(fx + Math.cos(ba) * (apR * 0.45), fy + Math.sin(ba) * (apR * 0.45));
        c.lineTo(fx + Math.cos(ba + 0.7) * apR, fy + Math.sin(ba + 0.7) * apR);
        c.strokeStyle = GOLD.accent;
        c.lineWidth = 0.95;
        c.stroke();
      }
    }
    c.restore();

    // 4) Sound design: flowing acoustic waveform + gold equalizer bars
    c.save();
    c.translate(71, 0);
    {
      const x0 = 152, x1 = 200, midY = 26;
      const shift = phase * Math.PI * 6;

      for (let i = 0; i < 9; i++) {
        const u = i / 8;
        const x = lerp(x0 + 3, x1 - 3, u);
        const env = Math.sin(u * Math.PI);
        const h = (2.5 + 11 * Math.abs(Math.sin(u * Math.PI * 2.5 + shift))) * env;
        c.beginPath();
        c.moveTo(x, midY - h);
        c.lineTo(x, midY + h);
        c.strokeStyle = w3 > 0.3 ? GOLD.accent : GOLD.mid;
        c.lineWidth = 2.0;
        c.stroke();
      }

      c.beginPath();
      for (let k = 0; k <= 28; k++) {
        const u = k / 28;
        const x = lerp(x0, x1, u);
        const env = Math.sin(u * Math.PI);
        const y = midY + Math.sin(u * Math.PI * 4 + shift) * 10.5 * env;
        if (k === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.stroke();
    }
    c.restore();
  }

  // =========================================================================
  // 4. SHARED ANIMATION ENGINE (Retina, IntersectionObserver, reduced motion)
  // =========================================================================

  const RENDERERS = {
    "card-pixels":     { w: 160, h: 88, period: 5200, draw: drawPixelsCard },
    "card-cells":      { w: 160, h: 88, period: 4400, draw: drawCellsCard },
    "card-text":       { w: 160, h: 88, period: 5600, draw: drawTextCard },
    "card-monomers":   { w: 160, h: 88, period: 4800, draw: drawMonomersCard },
    "mini-pixels":     { w: 24,  h: 18, period: 2800, draw: drawPixelsMini },
    "mini-cells":      { w: 24,  h: 18, period: 3000, draw: drawCellsMini },
    "mini-text":       { w: 24,  h: 18, period: 3200, draw: drawTextMini },
    "mini-monomers":   { w: 24,  h: 18, period: 3000, draw: drawMonomersMini },
    "section-bio":      { w: 156, h: 52, period: 5400, draw: drawBioVignette },
    "section-research": { w: 156, h: 52, period: 7600, draw: drawResearchVignette },
    "section-etcetera": { w: 281, h: 52, period: 8000, draw: drawEtceteraVignette },
  };

  function initIllustrations() {
    const canvases = document.querySelectorAll("canvas[data-illust]");
    if (!canvases.length) return;

    const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const instances = [];

    canvases.forEach((canvas, idx) => {
      const kind = canvas.getAttribute("data-illust");
      const spec = RENDERERS[kind];
      if (!spec) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = spec.w * dpr;
      canvas.height = spec.h * dpr;
      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const inst = {
        canvas,
        ctx,
        spec,
        visible: true,
        paused: prefersReduced,
        elapsed: (idx * 370) % spec.period, // gentle phase offset so badges don't blink in lockstep
        lastTs: null,
      };

      // Initial frame (even when reduced motion is enabled)
      ctx.clearRect(0, 0, spec.w, spec.h);
      spec.draw(ctx, (inst.elapsed % spec.period) / spec.period);
      instances.push(inst);
    });

    // React subtly when switching Research Artifacts tabs
    document.querySelectorAll("#research ul.tab-nav .button").forEach((btn) => {
      btn.addEventListener("click", () => {
        researchNudge = (researchNudge + 0.25) % 1;
      });
    });

    // Pause off-screen canvases for zero wasted CPU
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          const inst = instances.find((i) => i.canvas === entry.target);
          if (inst) {
            inst.visible = entry.isIntersecting;
            if (!entry.isIntersecting) inst.lastTs = null;
          }
        }
      }, { rootMargin: "40px" });
      instances.forEach((inst) => io.observe(inst.canvas));
    }

    function tick(ts) {
      for (const inst of instances) {
        if (inst.paused || !inst.visible) continue;
        // Skip hidden tab panes cleanly
        if (inst.canvas.offsetParent === null) {
          inst.lastTs = null;
          continue;
        }
        if (inst.lastTs !== null) {
          inst.elapsed += Math.min(ts - inst.lastTs, 80);
        }
        inst.lastTs = ts;
        const phase = (inst.elapsed % inst.spec.period) / inst.spec.period;
        inst.ctx.clearRect(0, 0, inst.spec.w, inst.spec.h);
        inst.spec.draw(inst.ctx, phase);
      }
      window.requestAnimationFrame(tick);
    }

    window.requestAnimationFrame(tick);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initIllustrations);
  } else {
    initIllustrations();
  }
})();
