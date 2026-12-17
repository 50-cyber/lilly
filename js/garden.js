window.HerGarden = window.HerGarden || {};

(function (HG) {
  var u = HG.utils;
  var cfg = HG.CONFIG;

  function buildSky(scene) {
    var geo = new THREE.SphereGeometry(180, 48, 32);
    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uDusk: { value: 1 },
        uNight: { value: 1 },
        uTime: { value: 0 },
        uMoonDir: { value: new THREE.Vector3(0.36, 0.38, -0.88).normalize() },
        uSunDir: { value: new THREE.Vector3(-0.34, -0.05, -0.94).normalize() }
      },
      vertexShader: HG.shaders.skyVertexShader,
      fragmentShader: HG.shaders.skyFragmentShader,
      side: THREE.BackSide,
      depthWrite: false
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh: mesh, material: mat };
  }

  function buildGround(scene) {
    var geo = new THREE.PlaneGeometry(140, 140, 96, 96);
    geo.rotateX(-Math.PI / 2);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var z = pos.getZ(i);
      pos.setY(i, u.terrainHeight(x, z) - 0.02);
    }
    geo.computeVertexNormals();

    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uDusk: { value: 1 },
        uNight: { value: 1 },
        uFogColor: { value: new THREE.Color(cfg.colors.nightSkyHorizon) }
      },
      vertexShader: HG.shaders.groundVertexShader,
      fragmentShader: HG.shaders.groundFragmentShader
    });
    var mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    return { mesh: mesh, material: mat };
  }

  function buildGrass(scene, count) {
    var baseGeo = new THREE.BufferGeometry();
    var verts = new Float32Array([
      -0.5,  0.00, 0,
       0.5,  0.00, 0,
      -0.42, 0.34, 0,
       0.42, 0.34, 0,
      -0.27, 0.68, 0,
       0.27, 0.68, 0,
       0.0,  1.00, 0
    ]);
    var indices = [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6];
    baseGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    baseGeo.setIndex(indices);

    var inst = new THREE.InstancedBufferGeometry();
    inst.index = baseGeo.index;
    inst.attributes.position = baseGeo.attributes.position;
    inst.instanceCount = count;

    var offsets = new Float32Array(count * 3);
    var heights = new Float32Array(count);
    var leans = new Float32Array(count);
    var angles = new Float32Array(count);
    var colors = new Float32Array(count * 3);
    var phases = new Float32Array(count);

    var rng = u.createRng(2026);
    var fresh = new THREE.Color(cfg.colors.grassFresh);
    var yellowGreen = new THREE.Color(cfg.colors.grassYellowGreen);
    var straw = new THREE.Color(cfg.colors.grassStraw);
    var palette = [fresh, fresh, yellowGreen, yellowGreen, straw];

    var tuftSize = 18;
    var i = 0;
    while (i < count) {
      var rPick = rng();
      var radius;
      if (rPick < 0.42) radius = Math.pow(rng(), 0.72) * 5.8;
      else if (rPick < 0.80) radius = 4.0 + Math.pow(rng(), 0.82) * 16.0;
      else radius = 16.0 + rng() * 24.0;

      var theta = rng() * Math.PI * 2;
      var tx = Math.cos(theta) * radius;
      var tz = Math.sin(theta) * radius;
      var tuftH = u.rand(0.42, 0.94, rng) * (radius < 4.5 ? 1.1 : 0.96);

      for (var b = 0; b < tuftSize && i < count; b++, i++) {
        var spread = u.rand(0.0, 0.24, rng);
        var ba = rng() * Math.PI * 2;
        var bx = tx + Math.cos(ba) * spread;
        var bz = tz + Math.sin(ba) * spread;
        var by = u.terrainHeight(bx, bz) - 0.02;

        offsets[i * 3] = bx;
        offsets[i * 3 + 1] = by;
        offsets[i * 3 + 2] = bz;

        heights[i] = tuftH * u.rand(0.55, 1.15, rng);
        leans[i] = u.rand(0.15, 0.7, rng);
        angles[i] = ba + u.rand(-0.55, 0.55, rng);
        phases[i] = u.rand(0, Math.PI * 2, rng);

        var col = u.pick(palette, rng);
        var shade = u.rand(0.84, 1.18, rng);
        colors[i * 3] = col.r * shade;
        colors[i * 3 + 1] = col.g * shade;
        colors[i * 3 + 2] = col.b * shade;
      }
    }

    inst.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
    inst.setAttribute('aHeight', new THREE.InstancedBufferAttribute(heights, 1));
    inst.setAttribute('aLean', new THREE.InstancedBufferAttribute(leans, 1));
    inst.setAttribute('aAngle', new THREE.InstancedBufferAttribute(angles, 1));
    inst.setAttribute('aColor', new THREE.InstancedBufferAttribute(colors, 3));
    inst.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));

    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWindStrength: { value: 1.0 },
        uDusk: { value: 1 },
        uNight: { value: 1 },
        uFogColor: { value: new THREE.Color(cfg.colors.nightSkyHorizon) }
      },
      vertexShader: HG.shaders.grassVertexShader,
      fragmentShader: HG.shaders.grassFragmentShader,
      side: THREE.DoubleSide
    });

    var mesh = new THREE.Mesh(inst, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh: mesh, material: mat, geometry: inst, count: count };
  }

  var TILE_AURA_COLORS = [
    [1.0, 0.25, 0.48], [1.0, 0.48, 0.72], [1.0, 0.56, 0.16], [1.0, 0.34, 0.70],
    [0.72, 0.88, 1.0], [1.0, 0.52, 0.46], [0.98, 0.78, 0.94], [1.0, 0.70, 0.30],
    [0.64, 0.58, 1.0], [1.0, 0.40, 0.74], [0.48, 0.76, 1.0], [1.0, 0.30, 0.42],
    [0.24, 0.62, 0.48], [0.86, 0.92, 1.0], [1.0, 0.58, 0.58], [0.36, 0.72, 0.64]
  ];

  function buildFlowers(scene, atlases, glowTex) {
    var rng = u.createRng(9500);
    var records = [];

    function pushFlower(x, y, z, scale, tile, mode, tilt, rot, seed, isHero) {
      records.push({ x: x, y: y, z: z, scale: scale, tile: tile, mode: mode, tilt: tilt, rot: rot, seed: seed, isHero: isHero });
    }

    var signatureHero = [
      { x: 0.02,  z: 0.78,  h: 0.66, s: 0.92, t: 9 },
      { x: -0.62, z: 0.72,  h: 0.58, s: 0.78, t: 2 },
      { x: 0.56,  z: 0.88,  h: 0.62, s: 0.84, t: 0 },
      { x: -0.26, z: 1.04,  h: 0.54, s: 0.76, t: 1 },
      { x: 0.92,  z: 0.42,  h: 0.72, s: 0.88, t: 4 },
      { x: -1.04, z: 0.34,  h: 0.64, s: 0.80, t: 3 },
      { x: -0.45, z: 0.24,  h: 0.84, s: 0.86, t: 1 },
      { x: 0.42,  z: 0.30,  h: 0.82, s: 0.84, t: 0 },
      { x: 0.14,  z: -0.05, h: 0.92, s: 0.90, t: 2 },
      { x: -0.78, z: -0.18, h: 0.82, s: 0.85, t: 6 },
      { x: 0.80,  z: -0.22, h: 0.92, s: 0.96, t: 8 },
      { x: -0.18, z: -0.48, h: 0.96, s: 0.98, t: 12 },
      { x: 1.24,  z: 0.66,  h: 0.68, s: 0.92, t: 4 },
      { x: -1.16, z: 0.86,  h: 0.52, s: 0.74, t: 5 },
      { x: 0.36,  z: 1.32,  h: 0.56, s: 0.78, t: 9 },
      { x: -0.56, z: 1.24,  h: 0.52, s: 0.76, t: 14 },
      { x: 1.18,  z: -0.02, h: 0.72, s: 0.82, t: 10 },
      { x: -1.32, z: -0.18, h: 0.78, s: 0.86, t: 8 },
      { x: 0.62,  z: -0.74, h: 0.86, s: 0.92, t: 15 }
    ];

    for (var s = 0; s < signatureHero.length; s++) {
      var sh = signatureHero[s];
      var groundY = u.terrainHeight(sh.x, sh.z);
      var mode = (sh.t === 8 || sh.t === 12 || sh.t === 15) ? 1 : 0;
      pushFlower(sh.x, groundY + sh.h, sh.z, sh.s, sh.t, mode, 0.25, u.rand(-0.5, 0.5, rng), u.rand(0.02, 0.72, rng), true);
    }

    var blossomTiles = [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 13, 14];
    var spikeTiles = [8, 12, 15];
    for (var h = 0; h < cfg.heroFlowerCount; h++) {
      var hr = Math.pow(rng(), 0.72) * 2.55;
      var ha = rng() * Math.PI * 2;
      var hx = Math.cos(ha) * hr;
      var hz = Math.sin(ha) * hr;
      var isSpike = rng() < 0.14;
      var hTile = isSpike ? u.pick(spikeTiles, rng) : u.pick(blossomTiles, rng);
      var moundLift = Math.exp(-hr * hr * 0.35) * 0.44;
      var hy = u.terrainHeight(hx, hz) + u.rand(0.32, 0.86, rng) + moundLift;
      var hs = isSpike ? u.rand(0.75, 1.18, rng) : u.rand(0.56, 0.92, rng);
      pushFlower(hx, hy, hz, hs, hTile, isSpike ? 1 : 0, u.rand(0.1, 0.5, rng), u.rand(-Math.PI, Math.PI, rng), rng(), true);
    }

    for (var m = 0; m < cfg.midFlowerCount; m++) {
      var mr = 2.0 + Math.pow(rng(), 0.78) * 20.0;
      var ma = rng() * Math.PI * 2;
      var mx = Math.cos(ma) * mr;
      var mz = Math.sin(ma) * mr;
      var patchVal = u.fbm2(mx * 0.13 + 3.1, mz * 0.13 - 2.2);
      var mTile;
      if (rng() < 0.10) {
        mTile = u.pick(spikeTiles, rng);
      } else {
        var idx = Math.floor(patchVal * blossomTiles.length * 1.45) % blossomTiles.length;
        if (rng() < 0.25) idx = Math.floor(rng() * blossomTiles.length);
        mTile = blossomTiles[idx];
      }
      var mSpike = mTile === 8 || mTile === 12 || mTile === 15;
      var my = u.terrainHeight(mx, mz) + u.rand(0.28, 0.82, rng);
      var ms = mSpike ? u.rand(0.82, 1.25, rng) : u.rand(0.48, 0.96, rng);
      pushFlower(mx, my, mz, ms, mTile, mSpike ? 1 : 0, u.rand(0.2, 0.7, rng), u.rand(-Math.PI, Math.PI, rng), rng(), mr < 7.2);
    }

    for (var d = 0; d < cfg.meadowPatchCount; d++) {
      var dr = 10.0 + Math.pow(rng(), 0.65) * 44.0;
      var da = rng() * Math.PI * 2;
      var dx = Math.cos(da) * dr;
      var dz = Math.sin(da) * dr;
      var pv = u.fbm2(dx * 0.085 - 4.7, dz * 0.085 + 5.9);
      var dIdx = Math.floor(pv * blossomTiles.length * 1.7) % blossomTiles.length;
      if (rng() < 0.18) dIdx = Math.floor(rng() * blossomTiles.length);
      var dTile = blossomTiles[dIdx];
      var dy = u.terrainHeight(dx, dz) + u.rand(0.32, 0.92, rng);
      var ds = u.rand(0.66, 1.28, rng);
      pushFlower(dx, dy, dz, ds, dTile, 0, 0.55, u.rand(-Math.PI, Math.PI, rng), rng(), false);
    }

    var quad = new THREE.PlaneGeometry(1, 1, 3, 3);
    var inst = new THREE.InstancedBufferGeometry();
    inst.index = quad.index;
    inst.attributes.position = quad.attributes.position;
    inst.attributes.uv = quad.attributes.uv;
    inst.instanceCount = records.length;

    var offsets = new Float32Array(records.length * 3);
    var scales = new Float32Array(records.length);
    var tiles = new Float32Array(records.length);
    var seeds = new Float32Array(records.length);
    var tilts = new Float32Array(records.length);
    var rots = new Float32Array(records.length);
    var modes = new Float32Array(records.length);

    var auraPositions = [];
    var auraColors = [];
    var auraSizes = [];
    var auraSeeds = [];

    for (var i = 0; i < records.length; i++) {
      var rec = records[i];
      offsets[i * 3] = rec.x;
      offsets[i * 3 + 1] = rec.y;
      offsets[i * 3 + 2] = rec.z;
      scales[i] = rec.scale;
      tiles[i] = rec.tile;
      seeds[i] = rec.seed;
      tilts[i] = rec.tilt;
      rots[i] = rec.rot;
      modes[i] = rec.mode;

      if (rec.isHero && rec.mode === 0) {
        auraPositions.push(rec.x, rec.y, rec.z);
        var ac = TILE_AURA_COLORS[rec.tile] || [1.0, 0.55, 0.72];
        auraColors.push(ac[0], ac[1], ac[2]);
        auraSizes.push(rec.scale * 2.4);
        auraSeeds.push(rec.seed);
      }
    }

    inst.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
    inst.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales, 1));
    inst.setAttribute('aTile', new THREE.InstancedBufferAttribute(tiles, 1));
    inst.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    inst.setAttribute('aTilt', new THREE.InstancedBufferAttribute(tilts, 1));
    inst.setAttribute('aRot', new THREE.InstancedBufferAttribute(rots, 1));
    inst.setAttribute('aMode', new THREE.InstancedBufferAttribute(modes, 1));

    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uDayAtlas: { value: atlases.dayTexture },
        uNightAtlas: { value: atlases.nightTexture },
        uGrid: { value: atlases.grid },
        uDusk: { value: 1 },
        uNight: { value: 1 },
        uTime: { value: 0 },
        uFogColor: { value: new THREE.Color(cfg.colors.nightSkyHorizon) },
        uCamRight: { value: new THREE.Vector3(1, 0, 0) },
        uCamUp: { value: new THREE.Vector3(0, 1, 0) },
        uCamForward: { value: new THREE.Vector3(0, 0, -1) }
      },
      vertexShader: HG.shaders.flowerVertexShader,
      fragmentShader: HG.shaders.flowerFragmentShader,
      side: THREE.DoubleSide
    });

    var mesh = new THREE.Mesh(inst, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);

    var auraGeo = new THREE.BufferGeometry();
    auraGeo.setAttribute('position', new THREE.Float32BufferAttribute(auraPositions, 3));
    auraGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(auraColors, 3));
    auraGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(auraSizes, 1));
    auraGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(auraSeeds, 1));

    var auraMat = new THREE.ShaderMaterial({
      uniforms: {
        uGlowTex: { value: glowTex },
        uNight: { value: 0 },
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
      },
      vertexShader: HG.shaders.bloomAuraVertexShader,
      fragmentShader: HG.shaders.bloomAuraFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    var auraPoints = new THREE.Points(auraGeo, auraMat);
    auraPoints.frustumCulled = false;
    scene.add(auraPoints);

    return {
      mesh: mesh,
      material: mat,
      auraPoints: auraPoints,
      auraMaterial: auraMat
    };
  }

  HG.garden = {
    buildSky: buildSky,
    buildGround: buildGround,
    buildGrass: buildGrass,
    buildFlowers: buildFlowers
  };
})(window.HerGarden);
