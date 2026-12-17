window.HerGarden = window.HerGarden || {};

(function (HG) {
  var u = HG.utils;

  function rgb(r, g, b, a) {
    if (a === undefined) return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
    return 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + a.toFixed(3) + ')';
  }

  function drawPetal(ctx, len, width, baseCol, midCol, tipCol, rimCol, ruffle, veins, nightGlow, rng) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    var w1 = width * (0.48 + u.rand(-0.04, 0.06, rng));
    var w2 = width * (0.62 + u.rand(-0.06, 0.06, rng));
    var jL = u.rand(-ruffle, ruffle, rng) * width;
    var jR = u.rand(-ruffle, ruffle, rng) * width;

    ctx.bezierCurveTo(-w1, len * 0.28, -w2, len * 0.78, -width * 0.22 + jL, len * 0.96);
    if (ruffle > 0.05) {
      ctx.quadraticCurveTo(jL * 0.35, len * (1.03 + u.rand(-0.04, 0.05, rng)), 0, len * (0.97 + u.rand(-0.04, 0.04, rng)));
      ctx.quadraticCurveTo(jR * 0.35, len * (1.03 + u.rand(-0.04, 0.05, rng)), width * 0.22 + jR, len * 0.96);
    } else {
      ctx.quadraticCurveTo(0, len * 1.04, width * 0.22 + jR, len * 0.96);
    }
    ctx.bezierCurveTo(w2, len * 0.78, w1, len * 0.28, 0, 0);
    ctx.closePath();

    var grad = ctx.createLinearGradient(0, 0, 0, len);
    grad.addColorStop(0.0, rgb(baseCol[0], baseCol[1], baseCol[2], 0.98));
    grad.addColorStop(0.45, rgb(midCol[0], midCol[1], midCol[2], 0.99));
    grad.addColorStop(0.88, rgb(tipCol[0], tipCol[1], tipCol[2], 0.98));
    grad.addColorStop(1.0, rgb(rimCol[0], rimCol[1], rimCol[2], 0.95));
    ctx.fillStyle = grad;
    ctx.fill();

    if (veins) {
      ctx.save();
      ctx.strokeStyle = nightGlow
        ? rgb(rimCol[0], rimCol[1], rimCol[2], 0.34)
        : rgb(baseCol[0] * 0.72, baseCol[1] * 0.72, baseCol[2] * 0.72, 0.16);
      ctx.lineWidth = Math.max(0.8, width * 0.018);
      for (var v = -2; v <= 2; v++) {
        ctx.beginPath();
        ctx.moveTo(0, len * 0.06);
        ctx.quadraticCurveTo(v * width * 0.13, len * 0.45, v * width * 0.17, len * 0.88);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.strokeStyle = nightGlow
      ? rgb(rimCol[0], rimCol[1], rimCol[2], 0.72)
      : rgb(rimCol[0], rimCol[1], rimCol[2], 0.38);
    ctx.lineWidth = nightGlow ? Math.max(1.8, width * 0.036) : Math.max(1.0, width * 0.018);
    ctx.stroke();
  }

  function paintNightCoreGlow(ctx, radius, innerCol, outerCol, alpha) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    var g = ctx.createRadialGradient(0, 0, radius * 0.04, 0, 0, radius);
    g.addColorStop(0.0, rgb(innerCol[0], innerCol[1], innerCol[2], alpha));
    g.addColorStop(0.38, rgb(outerCol[0], outerCol[1], outerCol[2], alpha * 0.52));
    g.addColorStop(1.0, rgb(outerCol[0], outerCol[1], outerCol[2], 0.0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLayeredRosette(ctx, opts, night, rng) {
    var rings = opts.rings;
    var p = night ? opts.night : opts.day;
    if (night) paintNightCoreGlow(ctx, opts.outerRadius * 1.16, p.core, p.mid, 0.78);

    if (opts.backingLeaves) {
      var leafCol = night ? [38, 108, 92] : [48, 96, 40];
      var leafTip = night ? [86, 178, 134] : [86, 138, 58];
      for (var l = 0; l < 4; l++) {
        ctx.save();
        ctx.rotate(l * Math.PI * 0.5 + 0.4 + u.rand(-0.22, 0.22, rng));
        drawPetal(
          ctx,
          opts.outerRadius * 1.14,
          opts.outerRadius * 0.42,
          leafCol, leafCol, leafTip, leafTip, 0.03, true, night, rng
        );
        ctx.restore();
      }
    }

    for (var r = 0; r < rings.length; r++) {
      var ring = rings[r];
      var frac = r / Math.max(1, rings.length - 1);
      var count = ring.count;
      var angleOffset = r * 0.58 + u.rand(0, 0.4, rng);

      for (var i = 0; i < count; i++) {
        var ang = angleOffset + (i / count) * Math.PI * 2 + u.rand(-0.14, 0.14, rng);
        ctx.save();
        ctx.rotate(ang);
        ctx.translate(0, ring.offset || 0);

        if (!night && r > 0) {
          ctx.shadowColor = rgb(p.shadow[0], p.shadow[1], p.shadow[2], 0.34);
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 3;
        }
        drawPetal(
          ctx,
          ring.len * u.rand(0.92, 1.08, rng),
          ring.width * u.rand(0.9, 1.1, rng),
          [u.mix(p.shadow[0], p.base[0], frac * 0.55), u.mix(p.shadow[1], p.base[1], frac * 0.55), u.mix(p.shadow[2], p.base[2], frac * 0.55)],
          p.mid,
          [u.mix(p.mid[0], p.tip[0], 0.72), u.mix(p.mid[1], p.tip[1], 0.72), u.mix(p.mid[2], p.tip[2], 0.72)],
          p.rim,
          opts.ruffle,
          true,
          night,
          rng
        );
        ctx.restore();
      }
    }

    var cg = ctx.createRadialGradient(0, 0, 2, 0, 0, opts.coreRadius);
    cg.addColorStop(0.0, rgb(p.core[0], p.core[1], p.core[2], 1.0));
    cg.addColorStop(0.55, rgb(p.base[0], p.base[1], p.base[2], 0.85));
    cg.addColorStop(1.0, rgb(p.mid[0], p.mid[1], p.mid[2], 0.0));
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, opts.coreRadius, 0, Math.PI * 2);
    ctx.fill();

    if (opts.pollen) {
      for (var d = 0; d < 28; d++) {
        var pa = u.rand(0, Math.PI * 2, rng);
        var pr = Math.sqrt(rng()) * opts.coreRadius * 0.62;
        ctx.fillStyle = night
          ? rgb(255, 248, 200, u.rand(0.7, 1.0, rng))
          : rgb(255, 224, 108, u.rand(0.65, 0.95, rng));
        ctx.beginPath();
        ctx.arc(Math.cos(pa) * pr, Math.sin(pa) * pr, u.rand(2.0, 4.2, rng), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (night) paintNightCoreGlow(ctx, opts.coreRadius * 2.2, [255, 242, 232], p.rim, 0.65);
  }

  function drawLily(ctx, night, rng) {
    var baseCol = night ? [112, 168, 212] : [206, 216, 178];
    var midCol = night ? [196, 232, 255] : [245, 244, 234];
    var tipCol = night ? [232, 248, 255] : [255, 254, 248];
    var rimCol = night ? [255, 255, 255] : [255, 250, 232];
    if (night) paintNightCoreGlow(ctx, 215, [225, 246, 255], [136, 198, 255], 0.85);

    for (var layer = 0; layer < 2; layer++) {
      for (var i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i / 3) * Math.PI * 2 + layer * (Math.PI / 3) + u.rand(-0.08, 0.08, rng));
        if (!night) {
          ctx.shadowColor = 'rgba(84, 102, 74, 0.28)';
          ctx.shadowBlur = 10;
        }
        drawPetal(ctx, layer === 0 ? 198 : 184, layer === 0 ? 78 : 72, baseCol, midCol, tipCol, rimCol, 0.03, true, night, rng);
        ctx.restore();
      }
    }

    var throat = ctx.createRadialGradient(0, 0, 2, 0, 0, 44);
    throat.addColorStop(0.0, night ? 'rgba(255,255,220,0.95)' : 'rgba(182,202,118,0.95)');
    throat.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = throat;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();

    for (var s = 0; s < 6; s++) {
      var sa = (s / 6) * Math.PI * 2 + 0.28;
      var sl = u.rand(64, 92, rng);
      ctx.save();
      ctx.rotate(sa);
      ctx.strokeStyle = night ? 'rgba(255,240,188,0.9)' : 'rgba(220,210,150,0.9)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(10, sl * 0.55, 0, sl);
      ctx.stroke();

      ctx.fillStyle = night ? 'rgb(255, 224, 128)' : 'rgb(212, 134, 34)';
      ctx.beginPath();
      ctx.ellipse(0, sl, 9, 5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCosmos(ctx, count, radius, palette, night, rng) {
    if (night) paintNightCoreGlow(ctx, radius * 1.15, palette.core, palette.mid, 0.85);
    for (var i = 0; i < count; i++) {
      ctx.save();
      ctx.rotate((i / count) * Math.PI * 2 + u.rand(-0.08, 0.08, rng));
      if (!night) {
        ctx.shadowColor = rgb(palette.base[0] * 0.5, palette.base[1] * 0.5, palette.base[2] * 0.5, 0.25);
        ctx.shadowBlur = 7;
      }
      drawPetal(
        ctx,
        radius * u.rand(0.92, 1.05, rng),
        radius * (count > 9 ? 0.27 : 0.44),
        palette.base,
        palette.mid,
        palette.tip,
        palette.rim,
        0.06,
        true,
        night,
        rng
      );
      ctx.restore();
    }

    var cr = radius * 0.22;
    var cg = ctx.createRadialGradient(0, 0, 2, 0, 0, cr);
    cg.addColorStop(0.0, rgb(palette.core[0], palette.core[1], palette.core[2], 1.0));
    cg.addColorStop(0.75, rgb(palette.coreRim[0], palette.coreRim[1], palette.coreRim[2], 0.98));
    cg.addColorStop(1.0, rgb(palette.coreRim[0], palette.coreRim[1], palette.coreRim[2], 0.0));
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, cr, 0, Math.PI * 2);
    ctx.fill();

    for (var d = 0; d < 32; d++) {
      var pa = u.rand(0, Math.PI * 2, rng);
      var pr = Math.sqrt(rng()) * cr * 0.78;
      ctx.fillStyle = night ? 'rgba(255, 250, 210, 0.9)' : 'rgba(255, 224, 96, 0.78)';
      ctx.beginPath();
      ctx.arc(Math.cos(pa) * pr, Math.sin(pa) * pr, u.rand(1.8, 3.6, rng), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawLavenderSpike(ctx, night, rng) {
    ctx.save();
    ctx.translate(0, 210);

    ctx.strokeStyle = night ? 'rgba(64, 130, 128, 0.92)' : 'rgba(64, 114, 52, 0.95)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -200, -4, -395);
    ctx.stroke();

    for (var branch = -1; branch <= 1; branch += 2) {
      ctx.strokeStyle = night ? 'rgba(68, 124, 128, 0.85)' : 'rgba(72, 120, 56, 0.9)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(0, -100);
      ctx.quadraticCurveTo(branch * 58, -165, branch * 86, -248);
      ctx.stroke();

      for (var k = 0; k < 14; k++) {
        var tk = k / 13;
        var bx = branch * (18 + tk * 66) + u.rand(-12, 12, rng);
        var by = -140 - tk * 118 + u.rand(-10, 10, rng);
        drawFloret(ctx, bx, by, u.rand(16, 26, rng) * (1 - tk * 0.35), night, rng);
      }
    }

    for (var i = 0; i < 40; i++) {
      var ti = i / 39;
      var x = u.rand(-34, 34, rng) * (1 - ti * 0.58) + Math.sin(ti * 3.0) * 6;
      var y = -125 - ti * 268 + u.rand(-8, 8, rng);
      drawFloret(ctx, x, y, u.rand(20, 34, rng) * (1 - ti * 0.38), night, rng);
    }
    ctx.restore();
  }

  function drawFloret(ctx, x, y, r, night, rng) {
    ctx.save();
    ctx.translate(x, y);
    var c1 = night ? [116, 134, 255] : [102, 68, 168];
    var c2 = night ? [196, 178, 255] : [156, 114, 212];
    var c3 = night ? [242, 232, 255] : [206, 174, 240];
    if (night) paintNightCoreGlow(ctx, r * 1.4, c3, c1, 0.45);
    for (var p = 0; p < 5; p++) {
      ctx.save();
      ctx.rotate((p / 5) * Math.PI * 2 + u.rand(-0.2, 0.2, rng));
      drawPetal(ctx, r, r * 0.65, c1, c2, c3, c3, 0.04, false, night, rng);
      ctx.restore();
    }
    ctx.fillStyle = night ? '#fff7d4' : '#f2d982';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFern(ctx, night, rng) {
    ctx.save();
    ctx.translate(0, 214);
    var stemCol = night ? 'rgba(42, 118, 92, 0.96)' : 'rgba(54, 112, 34, 0.98)';
    ctx.strokeStyle = stemCol;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(22, -210, -10, -405);
    ctx.stroke();

    var pairs = 15;
    for (var i = 0; i < pairs; i++) {
      var t = i / (pairs - 1);
      var y = -38 - t * 345;
      var x = 14 * Math.sin(t * Math.PI) - t * 10;
      var len = (138 * Math.sin(t * Math.PI * 0.85 + 0.18)) * (1 - t * 0.36);
      for (var side = -1; side <= 1; side += 2) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(side * (1.28 - t * 0.34));
        drawPetal(
          ctx,
          len,
          len * 0.27,
          night ? [22, 68, 62] : [40, 88, 26],
          night ? [46, 128, 102] : [78, 146, 44],
          night ? [96, 198, 148] : [132, 184, 62],
          night ? [146, 232, 188] : [168, 212, 92],
          0.08,
          true,
          night,
          rng
        );
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawBlossomCluster(ctx, isDaisy, night, rng) {
    var count = isDaisy ? 5 : 8;
    var spots = isDaisy
      ? [
          { x: 0, y: -15, r: 92 },
          { x: -102, y: -76, r: 66 },
          { x: 102, y: -62, r: 72 },
          { x: -72, y: 92, r: 64 },
          { x: 88, y: 84, r: 68 }
        ]
      : [
          { x: 0, y: -8, r: 64 },
          { x: -82, y: -74, r: 58 },
          { x: 78, y: -86, r: 54 },
          { x: -108, y: 26, r: 52 },
          { x: 106, y: 20, r: 56 },
          { x: -54, y: 104, r: 52 },
          { x: 64, y: 102, r: 50 },
          { x: 4, y: -116, r: 50 }
        ];

    ctx.strokeStyle = night ? 'rgba(58, 120, 110, 0.7)' : 'rgba(66, 118, 48, 0.85)';
    ctx.lineWidth = 4;
    for (var s = 0; s < count; s++) {
      ctx.beginPath();
      ctx.moveTo(0, 195);
      ctx.quadraticCurveTo(spots[s].x * 0.4, 70, spots[s].x, spots[s].y);
      ctx.stroke();
    }

    for (var i = 0; i < count; i++) {
      var sp = spots[i];
      ctx.save();
      ctx.translate(sp.x, sp.y);
      if (isDaisy) {
        drawCosmos(ctx, 13, sp.r, {
          base: night ? [170, 206, 255] : [224, 224, 212],
          mid: night ? [220, 238, 255] : [248, 248, 242],
          tip: [255, 255, 255],
          rim: [255, 255, 255],
          core: night ? [255, 236, 138] : [248, 204, 48],
          coreRim: night ? [255, 192, 82] : [222, 152, 24]
        }, night, rng);
      } else {
        drawCosmos(ctx, 5, sp.r, {
          base: night ? [78, 148, 255] : [88, 138, 214],
          mid: night ? [136, 206, 255] : [132, 184, 242],
          tip: night ? [208, 240, 255] : [192, 222, 255],
          rim: [242, 250, 255],
          core: night ? [255, 246, 178] : [255, 218, 72],
          coreRim: night ? [255, 208, 92] : [218, 160, 32]
        }, night, rng);
      }
      ctx.restore();
    }
  }

  function drawEucalyptusSprig(ctx, night, rng) {
    ctx.save();
    ctx.translate(0, 212);
    ctx.strokeStyle = night ? 'rgba(66, 146, 136, 0.9)' : 'rgba(68, 108, 66, 0.95)';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-18, -190, 14, -395);
    ctx.stroke();

    for (var i = 0; i < 11; i++) {
      var t = i / 10;
      var side = i % 2 === 0 ? -1 : 1;
      var y = -60 - t * 305;
      var x = -12 * Math.sin(t * Math.PI) + t * 12;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(side * (0.9 + u.rand(-0.2, 0.2, rng)));
      drawPetal(
        ctx,
        u.rand(72, 108, rng) * (1 - t * 0.28),
        u.rand(54, 78, rng) * (1 - t * 0.25),
        night ? [32, 88, 92] : [72, 114, 78],
        night ? [62, 148, 142] : [108, 152, 108],
        night ? [124, 218, 200] : [150, 186, 142],
        night ? [184, 248, 232] : [188, 214, 178],
        0.03,
        true,
        night,
        rng
      );
      ctx.restore();
    }

    for (var b = 0; b < 3; b++) {
      ctx.save();
      ctx.translate((b - 1) * 44, -355 + Math.abs(b - 1) * 32);
      ctx.rotate((b - 1) * 0.35);
      drawPetal(
        ctx,
        52,
        36,
        night ? [182, 46, 106] : [168, 48, 86],
        night ? [255, 112, 168] : [232, 116, 148],
        night ? [255, 198, 224] : [252, 182, 202],
        [255, 234, 242],
        0.04,
        false,
        night,
        rng
      );
      ctx.restore();
    }
    ctx.restore();
  }

  function drawTile(ctx, tileIndex, tileSize, night) {
    var col = tileIndex % 4;
    var row = Math.floor(tileIndex / 4);
    var cx = col * tileSize + tileSize * 0.5;
    var cy = row * tileSize + tileSize * 0.5;
    var rng = u.createRng(7000 + tileIndex * 997);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(tileSize / 512, tileSize / 512);

    switch (tileIndex) {
      case 0:
        drawLayeredRosette(ctx, {
          outerRadius: 190, coreRadius: 56, ruffle: 0.08, backingLeaves: true,
          rings: [
            { count: 6, len: 182, width: 142, offset: 8 },
            { count: 6, len: 148, width: 118, offset: 5 },
            { count: 5, len: 112, width: 92, offset: 2 },
            { count: 5, len: 76, width: 66, offset: 0 },
            { count: 4, len: 46, width: 42, offset: 0 }
          ],
          day: { shadow: [58, 4, 16], base: [126, 8, 28], mid: [184, 18, 42], tip: [224, 48, 66], rim: [255, 132, 138], core: [96, 6, 18] },
          night: { shadow: [120, 12, 46], base: [222, 32, 82], mid: [255, 72, 124], tip: [255, 146, 184], rim: [255, 224, 236], core: [255, 210, 224] }
        }, night, rng);
        break;
      case 1:
        drawLayeredRosette(ctx, {
          outerRadius: 202, coreRadius: 68, ruffle: 0.14, backingLeaves: true, pollen: true,
          rings: [
            { count: 8, len: 196, width: 138, offset: 6 },
            { count: 8, len: 162, width: 118, offset: 4 },
            { count: 7, len: 124, width: 96, offset: 2 },
            { count: 6, len: 86, width: 72, offset: 0 }
          ],
          day: { shadow: [164, 72, 98], base: [218, 124, 148], mid: [246, 178, 194], tip: [255, 216, 222], rim: [255, 244, 246], core: [248, 188, 114] },
          night: { shadow: [176, 42, 114], base: [242, 86, 158], mid: [255, 146, 198], tip: [255, 210, 232], rim: [255, 248, 252], core: [255, 242, 200] }
        }, night, rng);
        break;
      case 2:
        drawLayeredRosette(ctx, {
          outerRadius: 192, coreRadius: 48, ruffle: 0.18, backingLeaves: false,
          rings: [
            { count: 14, len: 184, width: 66, offset: 4 },
            { count: 12, len: 148, width: 58, offset: 2 },
            { count: 10, len: 112, width: 50, offset: 0 },
            { count: 8, len: 74, width: 42, offset: 0 },
            { count: 6, len: 42, width: 32, offset: 0 }
          ],
          day: { shadow: [148, 42, 2], base: [214, 78, 6], mid: [248, 124, 12], tip: [255, 176, 36], rim: [255, 216, 98], core: [174, 58, 6] },
          night: { shadow: [184, 52, 8], base: [255, 98, 20], mid: [255, 156, 42], tip: [255, 214, 108], rim: [255, 248, 204], core: [255, 236, 160] }
        }, night, rng);
        break;
      case 3:
        drawCosmos(ctx, 8, 198, {
          base: night ? [178, 16, 108] : [148, 12, 74],
          mid: night ? [255, 62, 162] : [224, 34, 114],
          tip: night ? [255, 156, 208] : [248, 92, 158],
          rim: night ? [255, 230, 244] : [255, 168, 204],
          core: night ? [255, 246, 154] : [255, 214, 52],
          coreRim: night ? [255, 176, 56] : [214, 124, 16]
        }, night, rng);
        break;
      case 4: drawLily(ctx, night, rng); break;
      case 5:
        drawLayeredRosette(ctx, {
          outerRadius: 184, coreRadius: 42, ruffle: 0.08, backingLeaves: true,
          rings: [
            { count: 9, len: 176, width: 108, offset: 6 },
            { count: 8, len: 146, width: 94, offset: 3 },
            { count: 8, len: 118, width: 78, offset: 2 },
            { count: 7, len: 88, width: 62, offset: 0 },
            { count: 6, len: 60, width: 46, offset: 0 },
            { count: 5, len: 34, width: 28, offset: 0 }
          ],
          day: { shadow: [168, 52, 42], base: [228, 94, 72], mid: [250, 146, 112], tip: [255, 196, 164], rim: [255, 234, 218], core: [192, 66, 48] },
          night: { shadow: [188, 54, 62], base: [255, 102, 86], mid: [255, 158, 128], tip: [255, 216, 192], rim: [255, 248, 240], core: [255, 236, 194] }
        }, night, rng);
        break;
      case 6:
        drawLayeredRosette(ctx, {
          outerRadius: 196, coreRadius: 62, ruffle: 0.14, backingLeaves: true, pollen: true,
          rings: [
            { count: 8, len: 188, width: 132, offset: 5 },
            { count: 7, len: 152, width: 112, offset: 3 },
            { count: 7, len: 114, width: 92, offset: 1 },
            { count: 6, len: 74, width: 64, offset: 0 }
          ],
          day: { shadow: [194, 148, 142], base: [236, 206, 198], mid: [252, 236, 228], tip: [255, 250, 246], rim: [255, 255, 255], core: [248, 196, 102] },
          night: { shadow: [148, 112, 168], base: [222, 182, 224], mid: [252, 226, 244], tip: [255, 248, 255], rim: [255, 255, 255], core: [255, 238, 178] }
        }, night, rng);
        break;
      case 7:
        drawCosmos(ctx, 6, 188, {
          base: night ? [226, 78, 34] : [196, 86, 22],
          mid: night ? [255, 168, 66] : [250, 174, 58],
          tip: night ? [255, 228, 134] : [255, 222, 124],
          rim: [255, 248, 214],
          core: night ? [255, 244, 168] : [76, 36, 20],
          coreRim: night ? [255, 174, 62] : [142, 74, 24]
        }, night, rng);
        break;
      case 8: drawLavenderSpike(ctx, night, rng); break;
      case 9:
        drawLayeredRosette(ctx, {
          outerRadius: 204, coreRadius: 68, ruffle: 0.04, backingLeaves: false, pollen: true,
          rings: [
            { count: 10, len: 198, width: 92, offset: 6 },
            { count: 9, len: 162, width: 82, offset: 4 },
            { count: 8, len: 122, width: 68, offset: 2 },
            { count: 7, len: 82, width: 52, offset: 0 }
          ],
          day: { shadow: [158, 34, 96], base: [216, 74, 138], mid: [248, 136, 184], tip: [255, 202, 224], rim: [255, 242, 248], core: [255, 214, 72] },
          night: { shadow: [204, 34, 124], base: [255, 76, 164], mid: [255, 146, 204], tip: [255, 218, 238], rim: [255, 252, 255], core: [255, 248, 198] }
        }, night, rng);
        break;
      case 10: drawBlossomCluster(ctx, false, night, rng); break;
      case 11:
        drawCosmos(ctx, 9, 192, {
          base: night ? [204, 24, 58] : [156, 18, 32],
          mid: night ? [255, 68, 92] : [224, 48, 52],
          tip: night ? [255, 148, 158] : [248, 108, 92],
          rim: night ? [255, 226, 230] : [255, 178, 162],
          core: night ? [255, 218, 132] : [42, 16, 28],
          coreRim: night ? [255, 108, 128] : [104, 26, 36]
        }, night, rng);
        break;
      case 12: drawFern(ctx, night, rng); break;
      case 13: drawBlossomCluster(ctx, true, night, rng); break;
      case 14:
        drawLayeredRosette(ctx, {
          outerRadius: 188, coreRadius: 50, ruffle: 0.1, backingLeaves: true,
          rings: [
            { count: 6, len: 180, width: 140, offset: 7 },
            { count: 6, len: 146, width: 114, offset: 4 },
            { count: 5, len: 110, width: 88, offset: 1 },
            { count: 5, len: 74, width: 64, offset: 0 },
            { count: 4, len: 44, width: 38, offset: 0 }
          ],
          day: { shadow: [174, 86, 78], base: [228, 138, 124], mid: [250, 182, 166], tip: [255, 218, 206], rim: [255, 244, 236], core: [212, 118, 86] },
          night: { shadow: [188, 66, 98], base: [255, 114, 134], mid: [255, 174, 172], tip: [255, 224, 218], rim: [255, 250, 244], core: [255, 232, 198] }
        }, night, rng);
        break;
      case 15: drawEucalyptusSprig(ctx, night, rng); break;
    }

    ctx.restore();
  }

  function createFlowerAtlases(maxAnisotropy) {
    var tileSize = HG.CONFIG.flowerAtlasTileSize;
    var grid = HG.CONFIG.flowerAtlasGrid;
    var size = tileSize * grid;
    var aniso = Math.min(maxAnisotropy || 4, 8);

    var dayCanvas = document.createElement('canvas');
    dayCanvas.width = size;
    dayCanvas.height = size;
    var dayCtx = dayCanvas.getContext('2d');

    var nightCanvas = document.createElement('canvas');
    nightCanvas.width = size;
    nightCanvas.height = size;
    var nightCtx = nightCanvas.getContext('2d');

    for (var i = 0; i < grid * grid; i++) {
      drawTile(dayCtx, i, tileSize, false);
      drawTile(nightCtx, i, tileSize, true);
    }

    function wrapTexture(canvas) {
      var tex = new THREE.CanvasTexture(canvas);
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = aniso;
      tex.needsUpdate = true;
      return tex;
    }

    return {
      dayTexture: wrapTexture(dayCanvas),
      nightTexture: wrapTexture(nightCanvas),
      grid: grid
    };
  }

  // Soft wide halo sprite for flower night auras & floating hearts
  function createGlowTexture() {
    var s = 128;
    var canvas = document.createElement('canvas');
    canvas.width = s;
    canvas.height = s;
    var ctx = canvas.getContext('2d');
    var g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.18, 'rgba(255, 248, 240, 0.9)');
    g.addColorStop(0.45, 'rgba(255, 224, 212, 0.34)');
    g.addColorStop(0.76, 'rgba(255, 198, 210, 0.08)');
    g.addColorStop(1.0, 'rgba(255, 198, 210, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    var tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  // Tight crisp pinpoint spark sprite so firefly handwriting stays razor-sharp
  function createSparkTexture() {
    var s = 64;
    var canvas = document.createElement('canvas');
    canvas.width = s;
    canvas.height = s;
    var ctx = canvas.getContext('2d');
    var g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.16, 'rgba(255, 252, 240, 0.95)');
    g.addColorStop(0.34, 'rgba(255, 222, 182, 0.28)');
    g.addColorStop(0.65, 'rgba(255, 198, 168, 0.03)');
    g.addColorStop(1.0, 'rgba(255, 198, 168, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    var tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  HG.textures = {
    createFlowerAtlases: createFlowerAtlases,
    createGlowTexture: createGlowTexture,
    createSparkTexture: createSparkTexture
  };
})(window.HerGarden);
