window.HerGarden = window.HerGarden || {};

(function (HG) {
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function clamp01(v) {
    return clamp(v, 0, 1);
  }

  function mix(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  function easeOutCubic(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  function easeInOutCubic(t) {
    t = clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function createRng(seed) {
    var s = seed >>> 0;
    return function () {
      s += 0x6D2B79F5;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rand(lo, hi, rng) {
    return lo + (hi - lo) * (rng ? rng() : Math.random());
  }

  function pick(arr, rng) {
    return arr[Math.floor((rng ? rng() : Math.random()) * arr.length)];
  }

  function hash2(ix, iz) {
    var n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function noise2(x, z) {
    var ix = Math.floor(x);
    var iz = Math.floor(z);
    var fx = x - ix;
    var fz = z - iz;
    var ux = fx * fx * (3 - 2 * fx);
    var uz = fz * fz * (3 - 2 * fz);
    var a = hash2(ix, iz);
    var b = hash2(ix + 1, iz);
    var c = hash2(ix, iz + 1);
    var d = hash2(ix + 1, iz + 1);
    return mix(mix(a, b, ux), mix(c, d, ux), uz);
  }

  function fbm2(x, z) {
    return (
      0.54 * noise2(x, z) +
      0.28 * noise2(x * 2.07 + 11.3, z * 2.03 - 7.1) +
      0.18 * noise2(x * 4.19 - 3.7, z * 4.11 + 19.2)
    );
  }

  function terrainHeight(x, z) {
    var r = Math.sqrt(x * x + z * z);
    var gentleBowl = smoothstep(3.0, 26.0, r) * 1.15;
    var waves =
      Math.sin(x * 0.085 + 0.4) * Math.cos(z * 0.08 - 0.3) * 0.42 +
      Math.sin(x * 0.19 - z * 0.14) * 0.14;
    var centerMound = Math.exp(-r * r * 0.24) * 0.16;
    return gentleBowl + waves * smoothstep(1.2, 6.0, r) + centerMound;
  }

  function heartCurve(n) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var s = Math.sin(a);
      var x = 16 * s * s * s;
      var y =
        13 * Math.cos(a) -
        5 * Math.cos(2 * a) -
        2 * Math.cos(3 * a) -
        Math.cos(4 * a);
      pts.push({ x: x / 16, y: (y + 1.8) / 16 });
    }
    return pts;
  }

  // Preserves exact requested casing: "love you" / "Ishhu maa"
  function splitMessageLines(text) {
    var cleaned = (text || 'love you Ishhu maa').replace(/\s+/g, ' ').trim();
    if (!cleaned) return ['love you', 'Ishhu maa'];
    if (cleaned.toLowerCase() === 'love you ishhu maa') {
      return ['love you', 'Ishhu maa'];
    }
    if (cleaned.indexOf('|') !== -1) {
      return cleaned.split('|').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 2);
    }
    if (cleaned.length <= 12 || cleaned.indexOf(' ') === -1) {
      return [cleaned];
    }
    var words = cleaned.split(' ');
    var bestIdx = 1;
    var bestDiff = 1e9;
    for (var i = 1; i < words.length; i++) {
      var l1 = words.slice(0, i).join(' ');
      var l2 = words.slice(i).join(' ');
      var diff = Math.abs(l1.length - l2.length);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    return [words.slice(0, bestIdx).join(' '), words.slice(bestIdx).join(' ')];
  }

  // Paints sampling mask + pixel-aligned Night calligraphy + high-contrast Day calligraphy
  function layoutAndPaintText(text, targetCount) {
    var cfg = HG.CONFIG;
    var w = cfg.textCanvasWidth;
    var h = cfg.textCanvasHeight;
    var planeW = cfg.textPlaneWidth;
    var planeH = cfg.textPlaneHeight;
    var lines = splitMessageLines(text);
    var twoLine = lines.length === 2;
    var fontStack = "'Great Vibes', 'Brush Script MT', 'Segoe Script', 'Snell Roundhand', 'Apple Chancery', cursive";

    function fitFontSize(ctx, line, baseSize, maxWidth) {
      var size = baseSize;
      ctx.font = size + 'px ' + fontStack;
      var measured = ctx.measureText(line).width;
      if (measured > maxWidth) {
        size = Math.max(82, Math.floor(size * (maxWidth / measured)));
      }
      return size;
    }

    function makeCanvas() {
      var c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      var ctx = c.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      return { canvas: c, ctx: ctx };
    }

    var sample = makeCanvas();
    var nightC = makeCanvas();
    var dayC   = makeCanvas();
    var sCtx = sample.ctx;
    var nCtx = nightC.ctx;
    var dCtx = dayC.ctx;

    sCtx.fillStyle = '#ffffff';
    sCtx.strokeStyle = '#ffffff';

    var lineSpecs = [];
    var splitPy = Math.floor(h * 0.495); // Wide clean gap between y=235 and y=590
    if (twoLine) {
      var fs1 = fitFontSize(sCtx, lines[0], 246, w - 220);
      var fs2 = fitFontSize(sCtx, lines[1], 238, w - 180);
      lineSpecs.push({ text: lines[0], fontSize: fs1, y: 235, minU: 0.00, maxU: 0.46 });
      lineSpecs.push({ text: lines[1], fontSize: fs2, y: 590, minU: 0.44, maxU: 0.94 });
    } else {
      var fs = fitFontSize(sCtx, lines[0], 260, w - 180);
      lineSpecs.push({ text: lines[0], fontSize: fs, y: h * 0.5, minU: 0.00, maxU: 0.90 });
    }

    for (var li = 0; li < lineSpecs.length; li++) {
      var sp = lineSpecs[li];
      var fontStr = sp.fontSize + 'px ' + fontStack;

      // 1. High-contrast binary sampling mask
      sCtx.font = fontStr;
      sCtx.lineWidth = Math.max(4.0, sp.fontSize * 0.024);
      sCtx.strokeText(sp.text, w * 0.5, sp.y);
      sCtx.fillText(sp.text, w * 0.5, sp.y);

      // 2. Luminous Night calligraphy (golden halo -> warm ivory sheen -> crisp white core)
      nCtx.font = fontStr;
      nCtx.save();
      nCtx.shadowColor = 'rgba(255, 190, 146, 0.92)';
      nCtx.shadowBlur = 34;
      nCtx.fillStyle = 'rgba(255, 224, 188, 0.52)';
      nCtx.lineWidth = Math.max(3.5, sp.fontSize * 0.022);
      nCtx.strokeStyle = 'rgba(255, 212, 178, 0.36)';
      nCtx.strokeText(sp.text, w * 0.5, sp.y);
      nCtx.fillText(sp.text, w * 0.5, sp.y);
      nCtx.restore();

      nCtx.save();
      nCtx.shadowColor = 'rgba(255, 232, 212, 0.96)';
      nCtx.shadowBlur = 11;
      nCtx.fillStyle = 'rgba(255, 248, 236, 0.88)';
      nCtx.lineWidth = Math.max(2.0, sp.fontSize * 0.012);
      nCtx.strokeStyle = 'rgba(255, 244, 228, 0.58)';
      nCtx.strokeText(sp.text, w * 0.5, sp.y);
      nCtx.fillText(sp.text, w * 0.5, sp.y);
      nCtx.restore();

      nCtx.save();
      nCtx.shadowBlur = 0;
      nCtx.fillStyle = 'rgba(255, 254, 250, 0.99)';
      nCtx.fillText(sp.text, w * 0.5, sp.y);
      nCtx.restore();

      // 3. Romantic high-contrast Day calligraphy (soft warm sunlit halo + velvet rose-burgundy ink)
      dCtx.font = fontStr;
      dCtx.save();
      dCtx.shadowColor = 'rgba(255, 246, 232, 0.95)';
      dCtx.shadowBlur = 28;
      dCtx.strokeStyle = 'rgba(255, 248, 236, 0.72)';
      dCtx.lineWidth = Math.max(12.0, sp.fontSize * 0.056);
      dCtx.strokeText(sp.text, w * 0.5, sp.y);
      dCtx.restore();

      dCtx.save();
      dCtx.shadowColor = 'rgba(255, 236, 218, 0.85)';
      dCtx.shadowBlur = 10;
      var grad = dCtx.createLinearGradient(0, sp.y - sp.fontSize * 0.55, 0, sp.y + sp.fontSize * 0.55);
      grad.addColorStop(0.0, '#78193d');
      grad.addColorStop(0.5, '#611230');
      grad.addColorStop(1.0, '#440c24');
      dCtx.fillStyle = grad;
      dCtx.strokeStyle = 'rgba(92, 18, 46, 0.88)';
      dCtx.lineWidth = Math.max(3.6, sp.fontSize * 0.018);
      dCtx.strokeText(sp.text, w * 0.5, sp.y);
      dCtx.fillText(sp.text, w * 0.5, sp.y);
      dCtx.restore();
    }

    var img = sCtx.getImageData(0, 0, w, h).data;
    var lineBounds = [
      { minX: w, maxX: 0 },
      { minX: w, maxX: 0 }
    ];
    var candidates = [];

    for (var y = 0; y < h; y += 2) {
      for (var x = 0; x < w; x += 2) {
        var idx = (y * w + x) * 4;
        var a = img[idx + 3];
        if (a > 90) {
          var leftA = x > 1 ? img[idx - 8 + 3] : 0;
          var rightA = x < w - 2 ? img[idx + 8 + 3] : 0;
          var upA = y > 1 ? img[idx - w * 8 + 3] : 0;
          var downA = y < h - 2 ? img[idx + w * 8 + 3] : 0;
          var isEdge = leftA < 90 || rightA < 90 || upA < 90 || downA < 90;
          var rowIdx = (twoLine && y >= splitPy) ? 1 : 0;
          if (x < lineBounds[rowIdx].minX) lineBounds[rowIdx].minX = x;
          if (x > lineBounds[rowIdx].maxX) lineBounds[rowIdx].maxX = x;
          candidates.push({ x: x, y: y, edge: isEdge ? 1 : 0, row: rowIdx });
        }
      }
    }

    var out = [];
    if (candidates.length === 0) {
      for (var fi = 0; fi < targetCount; fi++) {
        var fa = (fi / targetCount) * Math.PI * 2;
        out.push({ x: Math.cos(fa) * 1.8, y: Math.sin(fa) * 0.6, u: fi / targetCount });
      }
      lineBounds = [{ minX: 0, maxX: w }, { minX: 0, maxX: w }];
    } else {
      if (lineBounds[0].maxX <= lineBounds[0].minX) lineBounds[0] = { minX: 0, maxX: w };
      if (twoLine && lineBounds[1].maxX <= lineBounds[1].minX) lineBounds[1] = { minX: 0, maxX: w };

      var edges = [];
      var fills = [];
      for (var i = 0; i < candidates.length; i++) {
        if (candidates[i].edge) edges.push(candidates[i]);
        else fills.push(candidates[i]);
      }

      var rng = createRng(9127 + text.length * 149);
      function pushMapped(pt) {
        var lb = lineBounds[pt.row];
        var span = Math.max(80, lb.maxX - lb.minX);
        var relX = clamp01((pt.x - lb.minX) / span);
        var ls = lineSpecs[pt.row];
        var uOrder = mix(ls.minU, ls.maxU, relX);
        var px = pt.x + rand(-0.20, 0.20, rng);
        var py = pt.y + rand(-0.20, 0.20, rng);
        out.push({
          x: (px / w - 0.5) * planeW,
          y: (0.5 - py / h) * planeH,
          u: uOrder
        });
      }

      var edgeTarget = Math.min(edges.length, Math.floor(targetCount * 0.50));
      for (var ei = 0; ei < edgeTarget; ei++) {
        pushMapped(edges[Math.floor((ei / edgeTarget) * edges.length)]);
      }

      var rem = targetCount - out.length;
      var fillPool = fills.length > 0 ? fills : candidates;
      for (var ki = 0; ki < rem; ki++) {
        var fIdx = Math.floor(((ki + rng() * 0.65) / rem) * fillPool.length) % fillPool.length;
        pushMapped(fillPool[fIdx]);
      }
    }

    return {
      points: out,
      nightCanvas: nightC.canvas,
      dayCanvas: dayC.canvas,
      twoLine: twoLine,
      splitV: 1.0 - (splitPy / h),
      lineBoundsNorm: [
        {
          minU: clamp01(lineBounds[0].minX / w - 0.04),
          maxU: clamp01(lineBounds[0].maxX / w + 0.04)
        },
        {
          minU: clamp01((twoLine ? lineBounds[1].minX : 0) / w - 0.04),
          maxU: clamp01((twoLine ? lineBounds[1].maxX : w) / w + 0.04)
        }
      ]
    };
  }

  // Format Night -> Dawn -> Day clock from 04:00 (Night) to 07:30 (Day)
  function formatGardenClock(t) {
    var progress = clamp01(t / 14.8);
    var totalMinutes = Math.round(4 * 60 + progress * 210);
    var hh = Math.floor(totalMinutes / 60);
    var mm = totalMinutes % 60;
    var timeStr = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
    var isDay = totalMinutes >= 360; // Flips cleanly at 06:00 sunrise
    return {
      label: isDay ? 'Day' : 'Night',
      text: timeStr,
      icon: isDay ? '\u2600' : '\u263E', // ☀ or ☾
      isNight: !isDay,
      progress: progress
    };
  }

  HG.utils = {
    clamp: clamp,
    clamp01: clamp01,
    mix: mix,
    smoothstep: smoothstep,
    easeOutCubic: easeOutCubic,
    easeInOutCubic: easeInOutCubic,
    createRng: createRng,
    rand: rand,
    pick: pick,
    hash2: hash2,
    noise2: noise2,
    fbm2: fbm2,
    terrainHeight: terrainHeight,
    heartCurve: heartCurve,
    splitMessageLines: splitMessageLines,
    layoutAndPaintText: layoutAndPaintText,
    formatGardenClock: formatGardenClock
  };
})(window.HerGarden);
