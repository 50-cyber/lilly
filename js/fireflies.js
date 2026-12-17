window.HerGarden = window.HerGarden || {};

(function (HG) {
  var u = HG.utils;
  var cfg = HG.CONFIG;

  function buildAmbientFireflies(scene, glowTex) {
    var count = cfg.fireflyAmbientCount;
    var rng = u.createRng(4411);
    var pos = new Float32Array(count * 3);
    var sizes = new Float32Array(count);
    var phases = new Float32Array(count);
    var colors = new Float32Array(count * 3);
    var baseData = [];

    for (var i = 0; i < count; i++) {
      var r = 2.6 + Math.pow(rng(), 0.72) * 12.0;
      var a = rng() * Math.PI * 2;
      var x = Math.cos(a) * r;
      var z = Math.sin(a) * r;
      var y = u.terrainHeight(x, z) + (r < 4.5 ? u.rand(0.45, 1.85, rng) : u.rand(0.55, 4.6, rng));
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      sizes[i] = u.rand(0.16, 0.34, rng);
      phases[i] = rng();
      var tint = rng();
      if (tint < 0.55) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.88; colors[i * 3 + 2] = 0.62;
      } else if (tint < 0.85) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.74; colors[i * 3 + 2] = 0.86;
      } else {
        colors[i * 3] = 0.82; colors[i * 3 + 1] = 0.90; colors[i * 3 + 2] = 1.0;
      }
      baseData.push({
        x: x, y: y, z: z,
        sx: u.rand(0.25, 0.72, rng),
        sy: u.rand(0.32, 0.85, rng),
        p: u.rand(0, Math.PI * 2, rng)
      });
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uGlowTex: { value: glowTex },
        uTime: { value: 0 },
        uOpacity: { value: 0.88 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
      },
      vertexShader: HG.shaders.ambientPointVertexShader,
      fragmentShader: HG.shaders.ambientPointFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    var points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    scene.add(points);

    return {
      points: points,
      material: mat,
      update: function (t, night) {
        mat.uniforms.uTime.value = t;
        // Bright twinkling fireflies at Night -> soft sunlit pollen motes during Day
        mat.uniforms.uOpacity.value = u.mix(0.32, 0.90, u.smoothstep(0.10, 0.80, night));
        var attr = geo.attributes.position;
        for (var i = 0; i < count; i++) {
          var b = baseData[i];
          attr.setXYZ(
            i,
            b.x + Math.sin(t * b.sx + b.p) * 0.45,
            b.y + Math.sin(t * b.sy + b.p * 1.7) * 0.24,
            b.z + Math.cos(t * b.sx * 0.85 + b.p) * 0.45
          );
        }
        attr.needsUpdate = true;
      }
    };
  }

  // 8 hearts in a 3D ring around the garden (vibrant crimson-rose by Day, glowing pink by Night)
  function buildHearts(scene, glowTex) {
    var heartPts = u.heartCurve(cfg.heartSamples);
    var specs = [
      { angle: -2.45, r: 5.4, y: 3.9, s: 0.54, delay: 0.00 },
      { angle: -1.60, r: 5.8, y: 4.5, s: 0.42, delay: 0.10 },
      { angle: -0.78, r: 5.3, y: 2.8, s: 0.36, delay: 0.18 },
      { angle:  0.18, r: 5.6, y: 4.2, s: 0.48, delay: 0.24 },
      { angle:  1.05, r: 5.4, y: 2.6, s: 0.38, delay: 0.32 },
      { angle:  1.88, r: 5.8, y: 4.4, s: 0.50, delay: 0.38 },
      { angle:  2.55, r: 5.2, y: 2.4, s: 0.34, delay: 0.44 },
      { angle:  3.08, r: 6.0, y: 3.8, s: 0.44, delay: 0.50 }
    ];

    var group = new THREE.Group();
    scene.add(group);

    var rng = u.createRng(8821);
    var entries = [];

    for (var s = 0; s < specs.length; s++) {
      var sp = specs[s];
      var subCopies = 2;
      var total = heartPts.length * subCopies;
      var pos = new Float32Array(total * 3);
      var sizes = new Float32Array(total);
      var phases = new Float32Array(total);
      var colors = new Float32Array(total * 3);

      for (var c = 0; c < subCopies; c++) {
        for (var i = 0; i < heartPts.length; i++) {
          var idx = c * heartPts.length + i;
          var hp = heartPts[i];
          var jitter = c === 0 ? 0.022 : 0.085;
          pos[idx * 3] = (hp.x + u.rand(-jitter, jitter, rng)) * sp.s;
          pos[idx * 3 + 1] = (hp.y + u.rand(-jitter, jitter, rng)) * sp.s;
          pos[idx * 3 + 2] = u.rand(-0.06, 0.06, rng);

          sizes[idx] = c === 0 ? u.rand(0.18, 0.30, rng) : u.rand(0.10, 0.20, rng);
          phases[idx] = rng();
          var pink = u.rand(0.65, 1.0, rng);
          colors[idx * 3] = 1.0;
          colors[idx * 3 + 1] = 0.62 + 0.30 * pink;
          colors[idx * 3 + 2] = 0.80 + 0.18 * pink;
        }
      }

      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
      geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

      var mat = new THREE.ShaderMaterial({
        uniforms: {
          uGlowTex: { value: glowTex },
          uTime: { value: 0 },
          uNight: { value: 1.0 },
          uOpacity: { value: 0 },
          uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
        },
        vertexShader: HG.shaders.heartPointVertexShader,
        fragmentShader: HG.shaders.heartPointFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending
      });

      var pts = new THREE.Points(geo, mat);
      pts.position.set(Math.sin(sp.angle) * sp.r, sp.y, Math.cos(sp.angle) * sp.r);
      pts.frustumCulled = false;
      group.add(pts);
      entries.push({ mesh: pts, material: mat, base: sp });
    }

    return {
      group: group,
      entries: entries,
      update: function (t, sceneTime, night, cameraPos) {
        for (var i = 0; i < entries.length; i++) {
          var e = entries[i];
          var appear = u.smoothstep(11.6 + e.base.delay * 2.0, 13.6 + e.base.delay * 2.0, sceneTime);
          e.material.uniforms.uTime.value = t;
          e.material.uniforms.uNight.value = night;
          e.material.uniforms.uOpacity.value = appear * 0.92;
          var breath = 1.0 + Math.sin(t * 1.45 + i * 1.3) * 0.045;
          var driftAng = e.base.angle + t * 0.02;
          e.mesh.position.set(
            Math.sin(driftAng) * e.base.r,
            e.base.y + Math.sin(t * 0.85 + i * 1.7) * 0.14,
            Math.cos(driftAng) * e.base.r
          );
          e.mesh.scale.setScalar(breath);
          e.mesh.lookAt(cameraPos.x, e.mesh.position.y, cameraPos.z);
        }
      }
    };
  }

  // Dual-layer Y-billboarded text (seamless crossfade between glowing Night & velvet rose Day!)
  function buildTextFireflies(scene, sparkTex, initialMessage) {
    var baseCount = cfg.fireflyTextCount;
    var trailCopies = 3;
    var totalCount = baseCount * trailCopies;
    var rng = u.createRng(2201);

    var group = new THREE.Group();
    group.position.set(cfg.textAnchor.x, cfg.textAnchor.y, cfg.textAnchor.z);
    scene.add(group);

    var geo = new THREE.BufferGeometry();
    var pos = new Float32Array(totalCount * 3);
    var targets = new Float32Array(totalCount * 3);
    var seeds = new Float32Array(totalCount * 3);
    var sizes = new Float32Array(totalCount);
    var colors = new Float32Array(totalCount * 3);
    var lags = new Float32Array(totalCount);

    for (var i = 0; i < baseCount; i++) {
      var sy = rng();
      var sz = rng();
      var baseSize = u.rand(0.085, 0.165, rng);
      var warm = rng();
      var r = 1.0;
      var g = 0.88 + warm * 0.10;
      var b = 0.72 + warm * 0.25;

      for (var c = 0; c < trailCopies; c++) {
        var idx = c * baseCount + i;
        seeds[idx * 3] = 0;
        seeds[idx * 3 + 1] = sy;
        seeds[idx * 3 + 2] = sz;
        sizes[idx] = baseSize;
        colors[idx * 3] = r;
        colors[idx * 3 + 1] = g;
        colors[idx * 3 + 2] = b;
        lags[idx] = c * 0.085;
      }
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aTarget', new THREE.BufferAttribute(targets, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aTrailLag', new THREE.BufferAttribute(lags, 1));

    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uSparkTex: { value: sparkTex },
        uGather: { value: 0 },
        uNight: { value: 1.0 },
        uTime: { value: 0 },
        uVisibility: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uScale: { value: 1.0 }
      },
      vertexShader: HG.shaders.fireflyVertexShader,
      fragmentShader: HG.shaders.fireflyFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending
    });

    var points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    group.add(points);

    var glowGeo = new THREE.PlaneGeometry(cfg.textPlaneWidth, cfg.textPlaneHeight, 1, 1);
    var glowMat = new THREE.ShaderMaterial({
      uniforms: {
        uDayTextTex: { value: null },
        uNightTextTex: { value: null },
        uNight: { value: 1.0 },
        uGather: { value: 0 },
        uVisibility: { value: 0 },
        uTime: { value: 0 },
        uTwoLine: { value: 1.0 },
        uSplitV: { value: 0.505 },
        uLine0Range: { value: new THREE.Vector2(0.1, 0.9) },
        uLine1Range: { value: new THREE.Vector2(0.1, 0.9) }
      },
      vertexShader: HG.shaders.textGlowVertexShader,
      fragmentShader: HG.shaders.textGlowFragmentShader,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending
    });

    var glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.position.set(0, 0, -0.02);
    glowMesh.frustumCulled = false;
    group.add(glowMesh);

    var currentDayTex = null;
    var currentNightTex = null;

    function setMessage(text) {
      var layout = u.layoutAndPaintText(text || cfg.initialMessage, baseCount);
      var sampled = layout.points;
      var tAttr = geo.attributes.aTarget;
      var sAttr = geo.attributes.aSeed;

      for (var i = 0; i < baseCount; i++) {
        var sp = sampled[i];
        var order = u.clamp01(sp.u + (i % 11) * 0.004);
        var zJit = (rng() - 0.5) * 0.04;
        for (var c = 0; c < trailCopies; c++) {
          var idx = c * baseCount + i;
          tAttr.setXYZ(idx, sp.x, sp.y, zJit);
          sAttr.setX(idx, order);
        }
      }
      tAttr.needsUpdate = true;
      sAttr.needsUpdate = true;

      var nextDayTex = new THREE.CanvasTexture(layout.dayCanvas);
      nextDayTex.minFilter = THREE.LinearFilter;
      nextDayTex.magFilter = THREE.LinearFilter;
      nextDayTex.needsUpdate = true;

      var nextNightTex = new THREE.CanvasTexture(layout.nightCanvas);
      nextNightTex.minFilter = THREE.LinearFilter;
      nextNightTex.magFilter = THREE.LinearFilter;
      nextNightTex.needsUpdate = true;

      glowMat.uniforms.uDayTextTex.value = nextDayTex;
      glowMat.uniforms.uNightTextTex.value = nextNightTex;
      if (currentDayTex) currentDayTex.dispose();
      if (currentNightTex) currentNightTex.dispose();
      currentDayTex = nextDayTex;
      currentNightTex = nextNightTex;

      glowMat.uniforms.uTwoLine.value = layout.twoLine ? 1.0 : 0.0;
      glowMat.uniforms.uSplitV.value = layout.splitV;
      glowMat.uniforms.uLine0Range.value.set(layout.lineBoundsNorm[0].minU, layout.lineBoundsNorm[0].maxU);
      glowMat.uniforms.uLine1Range.value.set(layout.lineBoundsNorm[1].minU, layout.lineBoundsNorm[1].maxU);
    }

    setMessage(initialMessage || cfg.initialMessage);

    return {
      group: group,
      points: points,
      material: mat,
      glowMesh: glowMesh,
      glowMaterial: glowMat,
      setMessage: setMessage,
      update: function (t, gather, visibility, night, cameraPos, fovDeg, aspect) {
        var dx = cameraPos.x - group.position.x;
        var dy = cameraPos.y - group.position.y;
        var dz = cameraPos.z - group.position.z;
        var camDist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        var tHalf = Math.tan((fovDeg * Math.PI) / 360.0);
        var visH = 2.0 * Math.max(camDist, 1.5) * tHalf;
        var visW = visH * aspect;
        var inkW = cfg.textPlaneWidth * 0.84;
        var inkH = cfg.textPlaneHeight * 0.78;
        var scale = Math.min((visW * 0.78) / inkW, (visH * 0.40) / inkH, 1.15);

        group.rotation.y = Math.atan2(dx, dz);

        mat.uniforms.uTime.value = t;
        mat.uniforms.uNight.value = night;
        mat.uniforms.uGather.value = gather;
        mat.uniforms.uVisibility.value = visibility;
        mat.uniforms.uScale.value = scale;

        glowMat.uniforms.uTime.value = t;
        glowMat.uniforms.uNight.value = night;
        glowMat.uniforms.uGather.value = gather;
        glowMat.uniforms.uVisibility.value = visibility;
        glowMesh.scale.set(scale, scale, 1.0);
      }
    };
  }

  HG.fireflies = {
    buildAmbientFireflies: buildAmbientFireflies,
    buildHearts: buildHearts,
    buildTextFireflies: buildTextFireflies
  };
})(window.HerGarden);
