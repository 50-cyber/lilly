(function () {
  var HG = window.HerGarden;
  var cfg = HG.CONFIG;
  var u = HG.utils;

  var canvas = document.getElementById('garden-canvas');
  var introOverlay = document.getElementById('intro-overlay');
  var clockHud = document.getElementById('clock-hud');
  var phaseLabelEl = document.getElementById('phase-label');
  var clockTimeEl = document.getElementById('clock-time');
  var clockIconEl = document.getElementById('clock-icon');
  var loadingVeil = document.getElementById('loading-veil');
  var errorBanner = document.getElementById('error-banner');

  function showError(msg) {
    if (loadingVeil) loadingVeil.classList.add('hidden');
    if (errorBanner) {
      errorBanner.textContent = msg;
      errorBanner.hidden = false;
    }
  }

  if (typeof THREE === 'undefined') {
    showError('Three.js could not be loaded. Check your internet connection so the CDN script loads, or host three.min.js locally alongside index.html.');
    return;
  }

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    showError('WebGL is unavailable in this browser or device.');
    return;
  }

  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.12, 320);

  function updateFov() {
    var aspect = window.innerWidth / window.innerHeight;
    camera.aspect = aspect;
    if (aspect < 0.65) camera.fov = 62;
    else if (aspect < 1.0) camera.fov = 54;
    else if (aspect < 1.45) camera.fov = 50;
    else camera.fov = 48;
    camera.updateProjectionMatrix();
  }
  updateFov();

  // Build visual layers (always locked at 120,000 grass blades)
  var maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
  var atlases = HG.textures.createFlowerAtlases(maxAniso);
  var glowTex = HG.textures.createGlowTexture();
  var sparkTex = HG.textures.createSparkTexture();
  var sky = HG.garden.buildSky(scene);
  var ground = HG.garden.buildGround(scene);
  var grass = HG.garden.buildGrass(scene, cfg.grassCount);
  var flowers = HG.garden.buildFlowers(scene, atlases, glowTex);
  var ambientFlies = HG.fireflies.buildAmbientFireflies(scene, glowTex);
  var hearts = HG.fireflies.buildHearts(scene, glowTex);
  var textFlies = HG.fireflies.buildTextFireflies(scene, sparkTex, cfg.initialMessage);

  // Orbit & timeline state (zero UI controls — drag/touch/scroll anywhere for full 360°)
  var orbitTarget = new THREE.Vector3(0.0, 1.38, 0.0);
  var state = {
    sceneTime: 0,
    ambientTime: 0,
    userOrbitActive: false,
    yaw: 0,
    pitch: 0.05,
    dist: 5.3,
    targetYaw: 0,
    targetPitch: 0.05,
    targetDist: 5.3,
    dragging: false,
    lastX: 0,
    lastY: 0,
    pinchStartDist: 0,
    pinchStartOrbit: 5.3
  };

  function engageFreeOrbit() {
    if (state.userOrbitActive) return;
    var relX = camera.position.x - orbitTarget.x;
    var relY = camera.position.y - orbitTarget.y;
    var relZ = camera.position.z - orbitTarget.z;
    var dist = Math.sqrt(relX * relX + relY * relY + relZ * relZ);
    dist = u.clamp(dist, 2.0, 24.0);
    var pitch = Math.asin(u.clamp(relY / dist, -0.95, 0.98));
    var yaw = Math.atan2(relX, relZ);

    state.yaw = yaw;
    state.targetYaw = yaw;
    state.pitch = u.clamp(pitch, -0.08, 1.38);
    state.targetPitch = state.pitch;
    state.dist = dist;
    state.targetDist = dist;
    state.userOrbitActive = true;
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (e.isPrimary === false) return;
    engageFreeOrbit();
    state.dragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    canvas.classList.add('dragging');
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!state.dragging || e.isPrimary === false) return;
    var dx = e.clientX - state.lastX;
    var dy = e.clientY - state.lastY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.targetYaw -= dx * 0.0072; // Full infinite 360° spin
    state.targetPitch = u.clamp(state.targetPitch + dy * 0.0055, -0.08, 1.38);
  });

  function stopDrag() {
    state.dragging = false;
    canvas.classList.remove('dragging');
  }
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);

  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    engageFreeOrbit();
    state.targetDist = u.clamp(state.targetDist + e.deltaY * 0.0045, 2.0, 24.0);
  }, { passive: false });

  canvas.addEventListener('touchstart', function (e) {
    if (e.touches.length === 2) {
      state.dragging = false;
      engageFreeOrbit();
      var dx = e.touches[0].clientX - e.touches[1].clientX;
      var dy = e.touches[0].clientY - e.touches[1].clientY;
      state.pinchStartDist = Math.hypot(dx, dy);
      state.pinchStartOrbit = state.targetDist;
    }
  }, { passive: true });

  canvas.addEventListener('touchmove', function (e) {
    if (e.touches.length === 2 && state.pinchStartDist > 0) {
      var dx = e.touches[0].clientX - e.touches[1].clientX;
      var dy = e.touches[0].clientY - e.touches[1].clientY;
      var d = Math.hypot(dx, dy);
      state.targetDist = u.clamp(state.pinchStartOrbit * (state.pinchStartDist / Math.max(d, 1)), 2.0, 24.0);
    }
  }, { passive: true });

  canvas.addEventListener('touchend', function (e) {
    if (e.touches.length < 2) state.pinchStartDist = 0;
  }, { passive: true });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft')  { engageFreeOrbit(); state.targetYaw -= 0.16; }
    if (e.key === 'ArrowRight') { engageFreeOrbit(); state.targetYaw += 0.16; }
    if (e.key === 'ArrowUp')    { engageFreeOrbit(); state.targetPitch = u.clamp(state.targetPitch + 0.08, -0.08, 1.38); }
    if (e.key === 'ArrowDown')  { engageFreeOrbit(); state.targetPitch = u.clamp(state.targetPitch - 0.08, -0.08, 1.38); }
  });

  var UP = new THREE.Vector3(0, 1, 0);
  var walk = new THREE.Vector3(0.0, 0.0, 3.6);
  var fwd = new THREE.Vector3(0.0, 0.0, -1.0);
  var farAhead = new THREE.Vector3(0.0, 0.4, -18.0);
  var bouquet = new THREE.Vector3(0.0, 0.68, 0.0);
  var tempBack = new THREE.Vector3();
  var tempLook = new THREE.Vector3();
  var tempR = new THREE.Vector3();
  var camRight = new THREE.Vector3();
  var camUp = new THREE.Vector3();
  var camFwd = new THREE.Vector3();

  var cGolden = new THREE.Color(cfg.colors.goldenSkyHorizon);
  var cDawn   = new THREE.Color(cfg.colors.sunsetSkyHorizon);
  var cNight  = new THREE.Color(cfg.colors.nightSkyHorizon);
  var fogColor = new THREE.Color();

  // NIGHT -> ROSE DAWN -> LUMINOUS MORNING DAY
  function computeMood(t) {
    var night = 1.0 - u.smoothstep(4.6, 9.2, t); // 1.0 at Night -> 0.0 by sunrise
    var dusk  = 1.0 - u.smoothstep(7.4, 12.2, t); // holds dawn coral while night lifts -> 0.0 full Day
    return { dusk: dusk, night: night };
  }

  function updateCamera(t, ambientT, dt) {
    if (state.userOrbitActive) {
      var damp = 1.0 - Math.exp(-8.5 * dt);
      state.yaw += (state.targetYaw - state.yaw) * damp;
      state.pitch += (state.targetPitch - state.pitch) * damp;
      state.dist += (state.targetDist - state.dist) * damp;

      var cp = Math.cos(state.pitch);
      var sp = Math.sin(state.pitch);
      var cy = Math.cos(state.yaw);
      var sy = Math.sin(state.yaw);
      var px = orbitTarget.x + state.dist * cp * sy;
      var pz = orbitTarget.z + state.dist * cp * cy;
      var minH = u.terrainHeight(px, pz) + 0.42;
      var py = Math.max(minH, orbitTarget.y + state.dist * sp);
      camera.position.set(px, py, pz);
      camera.lookAt(orbitTarget);
      return;
    }

    if (t < 4.6) {
      var k = 1 - u.easeOutCubic(u.clamp01(t / 4.6));
      var angle = 1.35 * k * k;
      var eye = 1.18;
      tempBack.copy(fwd).multiplyScalar(-30 * k).applyAxisAngle(UP, angle);
      camera.position.copy(walk).add(tempBack).setY(eye + 19 * k);
      tempLook.lerpVectors(farAhead, bouquet, u.easeInOutCubic(u.clamp01(t / 4.6)));
      camera.lookAt(tempLook);
    } else if (t < 10.6) {
      var uOrb = u.clamp01((t - 4.6) / 6.0);
      var a = u.mix(0.0, Math.PI * 2.0, u.easeInOutCubic(uOrb));
      var radius = u.mix(3.8, 3.05, Math.sin(uOrb * Math.PI));
      var cyHeight = u.mix(1.18, 1.05, uOrb) + Math.sin(uOrb * Math.PI * 2) * 0.08;
      tempR.set(0, 0, radius).applyAxisAngle(UP, a);
      camera.position.copy(bouquet).add(tempR).setY(cyHeight);
      tempLook.set(0, u.mix(0.68, 0.85, uOrb), 0);
      camera.lookAt(tempLook);
    } else if (t < 13.0) {
      var uPull = u.easeInOutCubic(u.clamp01((t - 10.6) / 2.4));
      camera.position.set(
        0.0,
        1.05,
        u.mix(3.8, 5.30, uPull)
      );
      tempLook.set(0.0, u.mix(0.85, 1.66, uPull), 0.0);
      camera.lookAt(tempLook);
    } else {
      var driftX = Math.sin(ambientT * 0.22) * 0.16;
      var driftY = Math.cos(ambientT * 0.18) * 0.05;
      camera.position.set(driftX, 1.05 + driftY, 5.30);
      camera.lookAt(0.0, 1.66, 0.0);
    }
  }

  function updateOverlays(t) {
    var introIn = u.smoothstep(0.0, 0.7, t);
    var introOut = 1.0 - u.smoothstep(4.1, 5.1, t);
    introOverlay.style.opacity = (introIn * introOut).toFixed(3);

    var clk = u.formatGardenClock(t);
    phaseLabelEl.textContent = clk.label;
    clockTimeEl.textContent = clk.text;
    clockIconEl.textContent = clk.icon;
    clockHud.classList.toggle('is-night', clk.isNight);
    clockHud.classList.toggle('is-day', !clk.isNight);
  }

  window.addEventListener('resize', function () {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    updateFov();
    flowers.auraMaterial.uniforms.uPixelRatio.value = dpr;
    ambientFlies.material.uniforms.uPixelRatio.value = dpr;
    textFlies.material.uniforms.uPixelRatio.value = dpr;
    for (var i = 0; i < hearts.entries.length; i++) {
      hearts.entries[i].material.uniforms.uPixelRatio.value = dpr;
    }
  });

  var lastNow = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    var dt = Math.min((now - lastNow) * 0.001, 0.08);
    lastNow = now;

    state.ambientTime += dt;
    if (state.sceneTime < cfg.duration) {
      state.sceneTime = Math.min(cfg.duration, state.sceneTime + dt);
    }

    var t = state.sceneTime;
    var mood = computeMood(t);

    fogColor.copy(cGolden).lerp(cDawn, mood.dusk).lerp(cNight, mood.night);

    // Setting Moon lowers gracefully as Dawn breaks; rising Morning Sun climbs above horizon
    var moonDrop = u.smoothstep(3.8, 9.6, t);
    var sunLift  = u.smoothstep(6.2, 13.8, t);
    var moonX = camera.aspect < 0.72 ? 0.22 : 0.36;
    var sunX  = camera.aspect < 0.72 ? -0.22 : -0.34;
    sky.material.uniforms.uMoonDir.value
      .set(moonX, u.mix(0.38, 0.02, moonDrop), -0.88)
      .normalize();
    sky.material.uniforms.uSunDir.value
      .set(sunX, u.mix(-0.05, 0.22, sunLift), -0.92)
      .normalize();
    sky.material.uniforms.uDusk.value = mood.dusk;
    sky.material.uniforms.uNight.value = mood.night;
    sky.material.uniforms.uTime.value = state.ambientTime;

    ground.material.uniforms.uDusk.value = mood.dusk;
    ground.material.uniforms.uNight.value = mood.night;
    ground.material.uniforms.uFogColor.value.copy(fogColor);

    grass.material.uniforms.uTime.value = state.ambientTime;
    grass.material.uniforms.uDusk.value = mood.dusk;
    grass.material.uniforms.uNight.value = mood.night;
    grass.material.uniforms.uFogColor.value.copy(fogColor);

    updateCamera(t, state.ambientTime, dt);
    camera.updateMatrixWorld();
    camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    camUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
    camFwd.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();

    flowers.material.uniforms.uCamRight.value.copy(camRight);
    flowers.material.uniforms.uCamUp.value.copy(camUp);
    flowers.material.uniforms.uCamForward.value.copy(camFwd);
    flowers.material.uniforms.uTime.value = state.ambientTime;
    flowers.material.uniforms.uDusk.value = mood.dusk;
    flowers.material.uniforms.uNight.value = mood.night;
    flowers.material.uniforms.uFogColor.value.copy(fogColor);

    flowers.auraMaterial.uniforms.uNight.value = mood.night;
    flowers.auraMaterial.uniforms.uTime.value = state.ambientTime;

    ambientFlies.update(state.ambientTime, mood.night);
    hearts.update(state.ambientTime, t, mood.night, camera.position);

    // Sparkles swirl in at 11.8s, fully clear "love you / Ishhu maa" by 15.4s in morning Day sky
    var textVis = u.smoothstep(11.3, 12.5, t);
    var gather = u.clamp01((t - 11.8) / 3.6);
    textFlies.update(state.ambientTime, gather, textVis, mood.night, camera.position, camera.fov, camera.aspect);

    updateOverlays(t);
    renderer.render(scene, camera);
  }

  var started = false;
  function start() {
    if (started) return;
    started = true;
    textFlies.setMessage(cfg.initialMessage);
    if (loadingVeil) loadingVeil.classList.add('hidden');
    requestAnimationFrame(animate);
  }

  var bootTimeout = setTimeout(start, 2800);
  if (document.fonts) {
    if (document.fonts.addEventListener) {
      document.fonts.addEventListener('loadingdone', function () {
        textFlies.setMessage(cfg.initialMessage);
      });
    }
    if (document.fonts.load) {
      Promise.all([
        document.fonts.load("240px 'Great Vibes'"),
        document.fonts.load("500 48px 'Cormorant Garamond'"),
        document.fonts.ready
      ]).then(function () {
        clearTimeout(bootTimeout);
        start();
      }).catch(function () {
        clearTimeout(bootTimeout);
        start();
      });
    } else {
      clearTimeout(bootTimeout);
      start();
    }
  } else {
    clearTimeout(bootTimeout);
    start();
  }
})();
