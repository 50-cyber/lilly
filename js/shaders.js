window.HerGarden = window.HerGarden || {};

(function (HG) {
  // 1. Night -> Rose Dawn -> Luminous Morning Day Sky Dome
  var skyVertexShader = [
    'varying vec3 vDir;',
    'void main() {',
    '  vDir = normalize(position);',
    '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');

  var skyFragmentShader = [
    'uniform float uDusk;',
    'uniform float uNight;',
    'uniform float uTime;',
    'uniform vec3 uMoonDir;',
    'uniform vec3 uSunDir;',
    'varying vec3 vDir;',

    'float hash(vec3 p) {',
    '  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));',
    '  p *= 17.0;',
    '  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));',
    '}',

    'void main() {',
    '  vec3 dir = normalize(vDir);',
    '  float h = clamp(dir.y, -0.05, 1.0);',

    '  // Fresh luminous morning Day sky (soft champagne horizon -> gentle blue sky)',
    '  vec3 goldenHorizon = vec3(1.00, 0.85, 0.66);',
    '  vec3 goldenMid     = vec3(0.70, 0.78, 0.90);',
    '  vec3 goldenTop     = vec3(0.32, 0.53, 0.80);',
    '  vec3 goldenSky = mix(goldenHorizon, goldenMid, smoothstep(0.0, 0.24, h));',
    '  goldenSky = mix(goldenSky, goldenTop, smoothstep(0.22, 0.78, h));',

    '  // Rose-apricot dawn horizon fading up into lavender twilight',
    '  vec3 dawnHorizon = vec3(1.00, 0.60, 0.44);',
    '  vec3 dawnMid     = vec3(0.86, 0.50, 0.56);',
    '  vec3 dawnTop     = vec3(0.26, 0.25, 0.48);',
    '  vec3 dawnSky = mix(dawnHorizon, dawnMid, smoothstep(0.0, 0.22, h));',
    '  dawnSky = mix(dawnSky, dawnTop, smoothstep(0.20, 0.72, h));',

    '  // Deep starry indigo Night sky',
    '  vec3 nightHorizon = vec3(0.15, 0.18, 0.33);',
    '  vec3 nightMid     = vec3(0.07, 0.09, 0.22);',
    '  vec3 nightTop     = vec3(0.025, 0.04, 0.13);',
    '  vec3 nightSky = mix(nightHorizon, nightMid, smoothstep(0.0, 0.25, h));',
    '  nightSky = mix(nightSky, nightTop, smoothstep(0.22, 0.78, h));',

    '  vec3 sky = mix(goldenSky, dawnSky, uDusk);',
    '  sky = mix(sky, nightSky, uNight);',

    '  // Rising morning Sun disc + golden corona',
    '  float sunDot = dot(dir, normalize(uSunDir));',
    '  float sunDotPos = max(sunDot, 0.0001);',
    '  float sunVis = 1.0 - smoothstep(0.22, 0.82, uNight);',
    '  float sunDisc = smoothstep(0.9989, 0.9992, sunDot);',
    '  float sunGlow = pow(sunDotPos, 8.0) * 0.34 + pow(sunDotPos, 110.0) * 0.60;',
    '  sky += vec3(1.0, 0.84, 0.58) * sunGlow * sunVis;',
    '  sky += vec3(1.0, 0.97, 0.88) * sunDisc * sunVis * 0.95;',

    '  // Soft wispy sunlit dawn / morning clouds',
    '  float cloudBand = exp(-pow((h - 0.13) / 0.12, 2.0));',
    '  float c1 = sin(dir.x * 8.5 + dir.z * 4.5 + uTime * 0.045) * cos(dir.z * 10.5 - dir.x * 3.8);',
    '  vec3 cloudTint = mix(vec3(1.0, 0.95, 0.88), vec3(1.0, 0.66, 0.64), uDusk);',
    '  sky += cloudTint * max(c1, 0.0) * cloudBand * 0.14 * (1.0 - uNight * 0.88);',

    '  // Stars visible at Night, fading gently away as Dawn breaks',
    '  float starVis = smoothstep(0.12, 0.86, uNight) * smoothstep(0.0, 0.16, h);',
    '  if (starVis > 0.001) {',
    '    vec3 cell = floor(dir * 260.0);',
    '    vec3 f = fract(dir * 260.0) - 0.5;',
    '    float rnd = hash(cell);',
    '    float starMask = step(0.992, rnd);',
    '    vec3 off = vec3(hash(cell + 1.3), hash(cell + 2.7), hash(cell + 4.1)) - 0.5;',
    '    float dist = length(f - off * 0.45);',
    '    float core = 1.0 - smoothstep(0.0, 0.28, dist);',
    '    float twinkle = 0.62 + 0.38 * sin(uTime * (1.5 + rnd * 4.0) + rnd * 62.83);',
    '    vec3 starTint = mix(vec3(0.84, 0.91, 1.0), vec3(1.0, 0.94, 0.84), fract(rnd * 37.3));',
    '    sky += starTint * starMask * core * twinkle * starVis * 1.45;',

    '    vec3 cell2 = floor(dir * 420.0);',
    '    float s2 = step(0.9965, hash(cell2));',
    '    float tw2 = 0.55 + 0.45 * sin(uTime * 2.6 + hash(cell2 + 9.1) * 50.0);',
    '    sky += vec3(0.90, 0.93, 1.0) * s2 * tw2 * starVis * 0.55;',
    '  }',

    '  // Setting Moon disc + atmospheric halo during Night',
    '  float moonDot = dot(dir, normalize(uMoonDir));',
    '  float moonDotPos = max(moonDot, 0.0001);',
    '  float moonVis = smoothstep(0.06, 0.72, uNight);',
    '  float moonDisc = smoothstep(0.99935, 0.99950, moonDot);',
    '  float moonHaloTight = pow(moonDotPos, 180.0) * 0.68;',
    '  float moonHaloWide  = pow(moonDotPos, 14.0) * 0.24;',
    '  vec3 moonColor = vec3(1.0, 0.97, 0.90);',
    '  float mare = sin(dir.x * 165.0) * cos(dir.y * 150.0) * 0.05;',
    '  sky += (moonColor * (1.0 - max(mare, 0.0))) * moonDisc * moonVis * 1.25;',
    '  sky += vec3(0.94, 0.90, 1.0) * moonHaloTight * moonVis;',
    '  sky += vec3(0.66, 0.72, 0.94) * moonHaloWide * moonVis;',

    '  vec3 glowBand = mix(vec3(0.98, 0.84, 0.68), vec3(0.94, 0.60, 0.60), uDusk);',
    '  glowBand = mix(glowBand, vec3(0.24, 0.26, 0.48), uNight);',
    '  sky = mix(sky, glowBand, exp(-max(h, 0.0) * 14.0) * 0.22);',

    '  gl_FragColor = vec4(sky, 1.0);',
    '}'
  ].join('\n');

  // 2. Meadow Ground Terrain Shader
  var groundVertexShader = [
    'varying vec3 vWorldPos;',
    'void main() {',
    '  vec4 wp = modelMatrix * vec4(position, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  var groundFragmentShader = [
    'uniform float uDusk;',
    'uniform float uNight;',
    'uniform vec3 uFogColor;',
    'varying vec3 vWorldPos;',

    'float hash21(vec2 p) {',
    '  p = fract(p * vec2(123.34, 456.21));',
    '  p += dot(p, p + 45.32);',
    '  return fract(p.x * p.y);',
    '}',

    'float vnoise(vec2 p) {',
    '  vec2 i = floor(p);',
    '  vec2 f = fract(p);',
    '  f = f * f * (3.0 - 2.0 * f);',
    '  float a = hash21(i);',
    '  float b = hash21(i + vec2(1.0, 0.0));',
    '  float c = hash21(i + vec2(0.0, 1.0));',
    '  float d = hash21(i + vec2(1.0, 1.0));',
    '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
    '}',

    'void main() {',
    '  float n = vnoise(vWorldPos.xz * 0.22) * 0.6 + vnoise(vWorldPos.xz * 0.68) * 0.4;',
    '  vec3 dayMoss = mix(vec3(0.16, 0.30, 0.10), vec3(0.28, 0.42, 0.14), n);',
    '  vec3 warmTint = mix(vec3(1.02, 1.00, 0.88), vec3(0.98, 0.72, 0.68), uDusk);',
    '  vec3 col = dayMoss * warmTint;',
    '  vec3 nightMoss = mix(vec3(0.025, 0.048, 0.036), vec3(0.055, 0.09, 0.06), n);',
    '  col = mix(col, nightMoss, uNight);',

    '  float distCenter = length(vWorldPos.xz);',
    '  float spill = exp(-distCenter * distCenter * 0.12) * uNight;',
    '  col += vec3(0.32, 0.12, 0.20) * spill;',

    '  float fogDist = max(length(vWorldPos.xz - cameraPosition.xz), 0.0001);',
    '  float fogFactor = 1.0 - exp(-pow(fogDist * 0.024, 1.7));',
    '  col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  // 3. Instanced Tufted Grass Blades Shader (120,000 blades)
  var grassVertexShader = [
    'attribute vec3 aOffset;',
    'attribute float aHeight;',
    'attribute float aLean;',
    'attribute float aAngle;',
    'attribute vec3 aColor;',
    'attribute float aPhase;',

    'uniform float uTime;',
    'uniform float uWindStrength;',

    'varying float vHeightT;',
    'varying vec3 vColor;',
    'varying float vDist;',
    'varying float vCenterDist;',

    'void main() {',
    '  float t = position.y;',
    '  vHeightT = t;',
    '  vColor = aColor;',

    '  float taper = (1.0 - t * 0.90) * (0.017 + 0.012 * aHeight);',
    '  float localX = position.x * taper;',

    '  float gust = sin(uTime * 1.15 + aOffset.x * 0.36 + aOffset.z * 0.28 + aPhase);',
    '  float flutter = sin(uTime * 2.4 + aPhase * 3.1) * 0.28;',
    '  float sway = (gust + flutter) * uWindStrength * 0.16 * (t * t);',

    '  float bend = aLean * t * t * aHeight * 0.72 + sway;',
    '  float localY = t * aHeight * (1.0 - aLean * 0.18 * t * t);',
    '  float localZ = bend;',

    '  float c = cos(aAngle);',
    '  float s = sin(aAngle);',
    '  vec3 worldPos = aOffset + vec3(c * localX - s * localZ, localY, s * localX + c * localZ);',

    '  vCenterDist = length(aOffset.xz);',
    '  vDist = length(worldPos.xz - cameraPosition.xz);',
    '  gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);',
    '}'
  ].join('\n');

  var grassFragmentShader = [
    'uniform float uDusk;',
    'uniform float uNight;',
    'uniform vec3 uFogColor;',

    'varying float vHeightT;',
    'varying vec3 vColor;',
    'varying float vDist;',
    'varying float vCenterDist;',

    'void main() {',
    '  float ht = clamp(vHeightT, 0.0, 1.0);',
    '  float ao = mix(0.32, 1.26, smoothstep(0.0, 0.92, ht));',
    '  vec3 morningTint = mix(vec3(1.08, 1.04, 0.90), vec3(1.02, 0.72, 0.66), uDusk);',
    '  vec3 dayCol = vColor * ao * morningTint;',

    '  dayCol += vec3(0.28, 0.22, 0.08) * (ht * ht * ht) * (1.0 - uNight * 0.7);',

    '  vec3 moonCol = vColor * ao * vec3(0.20, 0.30, 0.32);',
    '  float flowerBounce = exp(-vCenterDist * vCenterDist * 0.085) * smoothstep(0.1, 0.95, ht);',
    '  moonCol += vec3(0.62, 0.28, 0.42) * flowerBounce * 0.62;',
    '  vec3 col = mix(dayCol, moonCol, uNight);',

    '  float fogFactor = 1.0 - exp(-pow(max(vDist, 0.0001) * 0.025, 1.7));',
    '  col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  // 4. Flowers Glowing Night Twin -> Sunlit Morning Blossom Shader
  var flowerVertexShader = [
    'attribute vec3 aOffset;',
    'attribute float aScale;',
    'attribute float aTile;',
    'attribute float aSeed;',
    'attribute float aTilt;',
    'attribute float aRot;',
    'attribute float aMode;',

    'uniform float uTime;',
    'uniform float uGrid;',
    'uniform vec3 uCamRight;',
    'uniform vec3 uCamUp;',
    'uniform vec3 uCamForward;',

    'varying vec2 vUv;',
    'varying float vSeed;',
    'varying float vDist;',
    'varying float vMode;',

    'void main() {',
    '  vSeed = aSeed;',
    '  vMode = aMode;',

    '  float swayX = sin(uTime * 1.15 + aOffset.x * 0.55 + aSeed * 12.0) * 0.045 * aScale;',
    '  float swayZ = cos(uTime * 0.95 + aOffset.z * 0.52 + aSeed * 9.0) * 0.032 * aScale;',
    '  vec3 center = aOffset + vec3(swayX, 0.0, swayZ);',

    '  float cr = cos(aRot);',
    '  float sr = sin(aRot);',
    '  vec2 lp = vec2(position.x * cr - position.y * sr, position.x * sr + position.y * cr);',

    '  vec3 worldPos;',
    '  if (aMode > 0.5) {',
    '    vec3 horizRight = normalize(vec3(uCamRight.x, 0.0, uCamRight.z) + vec3(0.0001, 0.0, 0.0));',
    '    vec3 upAxis = vec3(0.0, 1.0, 0.0);',
    '    float yLift = position.y + 0.42;',
    '    worldPos = center + horizRight * (position.x * aScale) + upAxis * (yLift * aScale * 1.18);',
    '    worldPos.x += swayX * (position.y + 0.5) * 1.8;',
    '  } else {',
    '    float cupDepth = -dot(position.xy, position.xy) * 0.30 * aScale;',
    '    vec3 upTilt = normalize(mix(uCamUp, vec3(0.0, 1.0, 0.0), aTilt * 0.35));',
    '    worldPos = center + uCamRight * (lp.x * aScale) + upTilt * (lp.y * aScale) - uCamForward * cupDepth;',
    '  }',

    '  float col = mod(aTile, uGrid);',
    '  float row = floor(aTile / uGrid);',
    '  float invG = 1.0 / uGrid;',
    '  float inset = 0.008 * invG;',
    '  vec2 baseUv = vec2(col * invG, 1.0 - (row + 1.0) * invG);',
    '  vUv = baseUv + inset + uv * (invG - 2.0 * inset);',

    '  vDist = length(worldPos.xz - cameraPosition.xz);',
    '  gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);',
    '}'
  ].join('\n');

  var flowerFragmentShader = [
    'uniform sampler2D uDayAtlas;',
    'uniform sampler2D uNightAtlas;',
    'uniform float uDusk;',
    'uniform float uNight;',
    'uniform float uTime;',
    'uniform vec3 uFogColor;',

    'varying vec2 vUv;',
    'varying float vSeed;',
    'varying float vDist;',
    'varying float vMode;',

    'void main() {',
    '  vec4 day   = texture2D(uDayAtlas, vUv);',
    '  vec4 night = texture2D(uNightAtlas, vUv);',
    '  float alpha = max(day.a, night.a * uNight);',
    '  if (alpha < 0.34) discard;',

    '  vec3 morningSun = mix(vec3(1.08, 1.02, 0.92), vec3(1.08, 0.76, 0.72), uDusk);',
    '  float k = smoothstep(0.0, 1.0, (uNight - 0.15 - vSeed * 0.45) / 0.33);',
    '  float shimmer = 0.92 + 0.08 * sin(uTime * 1.9 + vSeed * 29.0);',

    '  float nightBoost = vMode > 0.5 ? (0.85 + 0.72 * uNight) : (0.95 + 1.55 * uNight);',
    '  vec3 col = mix(day.rgb * morningSun, night.rgb * nightBoost * shimmer, k);',
    '  col = col / (vec3(1.0) + col * 0.28);',

    '  float fogFactor = 1.0 - exp(-pow(max(vDist, 0.0001) * 0.023, 1.65));',
    '  fogFactor *= mix(1.0, 0.65, k * (1.0 - smoothstep(4.0, 26.0, vDist)));',
    '  col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));',

    '  gl_FragColor = vec4(col, alpha);',
    '}'
  ].join('\n');

  // 5. Soft Additive Bioluminescent Bloom Aura (glows at Night, fades softly by Morning)
  var bloomAuraVertexShader = [
    'attribute vec3 aColor;',
    'attribute float aSize;',
    'attribute float aSeed;',

    'uniform float uNight;',
    'uniform float uTime;',
    'uniform float uPixelRatio;',

    'varying vec3 vColor;',
    'varying float vAlpha;',

    'void main() {',
    '  float k = smoothstep(0.0, 1.0, (uNight - 0.15 - aSeed * 0.45) / 0.33);',
    '  float pulse = 0.85 + 0.15 * sin(uTime * 1.6 + aSeed * 31.4);',
    '  vColor = aColor;',
    '  vAlpha = k * pulse * 0.30;',

    '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    '  gl_PointSize = aSize * uPixelRatio * (340.0 / max(-mv.z, 0.8));',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');

  var bloomAuraFragmentShader = [
    'uniform sampler2D uGlowTex;',
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main() {',
    '  if (vAlpha < 0.004) discard;',
    '  vec4 g = texture2D(uGlowTex, gl_PointCoord);',
    '  gl_FragColor = vec4(vColor * g.rgb, g.a * vAlpha);',
    '}'
  ].join('\n');

  // 6. Firefly / Rose-Gold Morning Sparkle Morph Shader (NormalBlending for Day clarity!)
  var fireflyVertexShader = [
    'attribute vec3 aTarget;',
    'attribute vec3 aSeed;',
    'attribute float aSize;',
    'attribute vec3 aColor;',
    'attribute float aTrailLag;',

    'uniform float uGather;',
    'uniform float uNight;',
    'uniform float uTime;',
    'uniform float uVisibility;',
    'uniform float uPixelRatio;',
    'uniform float uScale;',

    'varying vec3 vColor;',
    'varying float vAlpha;',

    'vec3 wanderPos(vec3 seed, float t) {',
    '  return vec3(',
    '    sin(t * (0.42 + seed.y * 0.34) + seed.x * 19.0) * 4.8,',
    '    cos(t * (0.36 + seed.x * 0.31) + seed.y * 23.0) * 2.1,',
    '    sin(t * (0.28 + seed.z * 0.25) + seed.x * 11.0) * 2.6',
    '  );',
    '}',

    'void main() {',
    '  float t = uTime - aTrailLag;',
    '  float delay = aSeed.x * 0.44;',
    '  float gRaw = clamp((uGather - delay - aTrailLag * 0.20) / 0.56, 0.0, 1.0);',
    '  float g = gRaw * gRaw * (3.0 - 2.0 * gRaw);',

    '  vec3 wPos = wanderPos(aSeed, t);',
    '  vec3 tgt = aTarget * uScale;',
    '  tgt.x += sin(uTime * 1.4 + aSeed.y * 40.0) * 0.003 * g;',
    '  tgt.y += cos(uTime * 1.6 + aSeed.x * 40.0) * 0.004 * g;',

    '  float arc = sin(g * 3.14159265);',
    '  vec3 curl = vec3(',
    '    sin(aSeed.y * 17.0 + t * 2.1) * 1.35,',
    '    cos(aSeed.x * 15.0 + t * 1.9) * 1.15 + 0.45,',
    '    sin(aSeed.z * 21.0 + t * 1.7) * 0.95',
    '  ) * (aSeed.z > 0.5 ? 1.0 : -1.0);',

    '  vec3 pos = mix(wPos, tgt, g) + curl * arc;',

    '  float twinkle = 0.80 + 0.20 * sin(uTime * (3.0 + aSeed.y * 4.2) + aSeed.x * 50.0);',
    '  float trailFade = aTrailLag > 0.001 ? max(0.0, 1.0 - aTrailLag * 3.5) * arc : 1.0;',
    '  float settleAlpha = aTrailLag > 0.001 ? 1.0 : mix(0.88, 0.42, g);',

    '  // Warm glowing gold at Night -> sparkling rose-berry & sunlit gold motes during Day',
    '  vec3 nightTint = mix(vec3(1.0, 0.88, 0.72), aColor, 0.55 + 0.45 * g);',
    '  vec3 dayTint   = mix(vec3(0.88, 0.28, 0.46), vec3(0.54, 0.09, 0.25), g);',
    '  vColor = mix(dayTint, nightTint, smoothstep(0.18, 0.75, uNight));',
    '  vAlpha = uVisibility * twinkle * trailFade * settleAlpha;',

    '  vec4 mv = modelViewMatrix * vec4(pos, 1.0);',
    '  float sizeMod = aTrailLag > 0.001 ? 0.65 : mix(1.05, 0.68, g);',
    '  gl_PointSize = aSize * sizeMod * uPixelRatio * (168.0 / max(-mv.z, 1.0));',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');

  var fireflyFragmentShader = [
    'uniform sampler2D uSparkTex;',
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main() {',
    '  if (vAlpha < 0.008) discard;',
    '  vec4 g = texture2D(uSparkTex, gl_PointCoord);',
    '  gl_FragColor = vec4(vColor, g.a * vAlpha);',
    '}'
  ].join('\n');

  // 7. Dual Day/Night Calligraphic Reveal (NormalBlending — crisp velvet ink by Day, radiant glow by Night)
  var textGlowVertexShader = [
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
    '}'
  ].join('\n');

  var textGlowFragmentShader = [
    'uniform sampler2D uDayTextTex;',
    'uniform sampler2D uNightTextTex;',
    'uniform float uNight;',
    'uniform float uGather;',
    'uniform float uVisibility;',
    'uniform float uTime;',
    'uniform float uTwoLine;',
    'uniform float uSplitV;',
    'uniform vec2 uLine0Range;',
    'uniform vec2 uLine1Range;',
    'varying vec2 vUv;',

    'void main() {',
    '  vec4 dayTex   = texture2D(uDayTextTex, vUv);',
    '  vec4 nightTex = texture2D(uNightTextTex, vUv);',
    '  float k = smoothstep(0.18, 0.72, uNight);',
    '  vec4 tex = mix(dayTex, nightTex, k);',
    '  if (tex.a < 0.01) discard;',

    '  float reveal = 1.0;',
    '  if (uGather < 0.98) {',
    '    if (uTwoLine > 0.5) {',
    '      float isTop = step(uSplitV, vUv.y);',
    '      float p0 = clamp((uGather - 0.12) / 0.38, 0.0, 1.0);',
    '      float p1 = clamp((uGather - 0.44) / 0.40, 0.0, 1.0);',
    '      float head0 = mix(uLine0Range.x - 0.08, uLine0Range.y + 0.10, p0);',
    '      float head1 = mix(uLine1Range.x - 0.08, uLine1Range.y + 0.10, p1);',
    '      float r0 = 1.0 - smoothstep(head0 - 0.08, head0 + 0.04, vUv.x);',
    '      float r1 = 1.0 - smoothstep(head1 - 0.08, head1 + 0.04, vUv.x);',
    '      reveal = mix(r1, r0, isTop);',
    '    } else {',
    '      float p = clamp((uGather - 0.12) / 0.70, 0.0, 1.0);',
    '      float head = mix(uLine0Range.x - 0.08, uLine0Range.y + 0.10, p);',
    '      reveal = 1.0 - smoothstep(head - 0.08, head + 0.04, vUv.x);',
    '    }',
    '  }',

    '  float breath = 0.95 + 0.05 * sin(uTime * 1.45);',
    '  float alpha = tex.a * reveal * uVisibility * breath;',
    '  if (alpha < 0.005) discard;',
    '  gl_FragColor = vec4(tex.rgb, alpha);',
    '}'
  ].join('\n');

  // 8. Ambient Night Fireflies / Morning Pollen Bokeh Shader
  var ambientPointVertexShader = [
    'attribute float aSize;',
    'attribute float aPhase;',
    'attribute vec3 aColor;',

    'uniform float uTime;',
    'uniform float uOpacity;',
    'uniform float uPixelRatio;',

    'varying vec3 vColor;',
    'varying float vAlpha;',

    'void main() {',
    '  vec3 p = position;',
    '  float tw = 0.62 + 0.38 * sin(uTime * 2.8 + aPhase * 12.56);',
    '  vColor = aColor;',
    '  vAlpha = uOpacity * tw;',
    '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
    '  gl_PointSize = aSize * uPixelRatio * (225.0 / max(-mv.z, 1.0));',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');

  var ambientPointFragmentShader = [
    'uniform sampler2D uGlowTex;',
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main() {',
    '  if (vAlpha < 0.008) discard;',
    '  vec4 g = texture2D(uGlowTex, gl_PointCoord);',
    '  gl_FragColor = vec4(vColor * g.rgb, g.a * vAlpha);',
    '}'
  ].join('\n');

  // 9. 3D Heart Constellation Ring Shader (NormalBlending: vibrant crimson-rose by Day, glowing pink by Night!)
  var heartPointVertexShader = [
    'attribute float aSize;',
    'attribute float aPhase;',
    'attribute vec3 aColor;',

    'uniform float uTime;',
    'uniform float uNight;',
    'uniform float uOpacity;',
    'uniform float uPixelRatio;',

    'varying vec3 vColor;',
    'varying float vAlpha;',

    'void main() {',
    '  vec3 p = position;',
    '  float tw = 0.72 + 0.28 * sin(uTime * 2.6 + aPhase * 12.56);',
    '  vec3 dayCol = mix(vec3(0.84, 0.14, 0.36), vec3(0.95, 0.30, 0.48), fract(aPhase * 3.1));',
    '  vColor = mix(dayCol, aColor, smoothstep(0.18, 0.75, uNight));',
    '  vAlpha = uOpacity * tw;',
    '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
    '  gl_PointSize = aSize * uPixelRatio * (235.0 / max(-mv.z, 1.0));',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');

  var heartPointFragmentShader = [
    'uniform sampler2D uGlowTex;',
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main() {',
    '  if (vAlpha < 0.008) discard;',
    '  vec4 g = texture2D(uGlowTex, gl_PointCoord);',
    '  gl_FragColor = vec4(vColor, g.a * vAlpha);',
    '}'
  ].join('\n');

  HG.shaders = {
    skyVertexShader: skyVertexShader,
    skyFragmentShader: skyFragmentShader,
    groundVertexShader: groundVertexShader,
    groundFragmentShader: groundFragmentShader,
    grassVertexShader: grassVertexShader,
    grassFragmentShader: grassFragmentShader,
    flowerVertexShader: flowerVertexShader,
    flowerFragmentShader: flowerFragmentShader,
    bloomAuraVertexShader: bloomAuraVertexShader,
    bloomAuraFragmentShader: bloomAuraFragmentShader,
    fireflyVertexShader: fireflyVertexShader,
    fireflyFragmentShader: fireflyFragmentShader,
    textGlowVertexShader: textGlowVertexShader,
    textGlowFragmentShader: textGlowFragmentShader,
    ambientPointVertexShader: ambientPointVertexShader,
    ambientPointFragmentShader: ambientPointFragmentShader,
    heartPointVertexShader: heartPointVertexShader,
    heartPointFragmentShader: heartPointFragmentShader
  };
})(window.HerGarden);
