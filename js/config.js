window.HerGarden = window.HerGarden || {};

(function (HG) {
  function readInitialMessage() {
    try {
      var params = new URLSearchParams(window.location.search);
      var msg = (params.get('msg') || params.get('text') || '').trim();
      return msg ? msg.slice(0, 36) : 'love you Ishhu maa';
    } catch (err) {
      return 'love you Ishhu maa';
    }
  }

  HG.CONFIG = {
    neverWilts: true,
    duration: 20.0,               // Full choreographed Night -> Dawn -> Day arc
    initialMessage: readInitialMessage(),
    grassCount: 120000,           // Locked at 120k grass blades on all devices
    flowerAtlasGrid: 4,           // 4x4 = 16 distinct botanical tiles
    flowerAtlasTileSize: 512,     // 2048x2048 day & night atlases
    heroFlowerCount: 165,         // Lush foreground bouquet
    midFlowerCount: 950,          // 950 meadow flowers, each with a glowing night twin
    meadowPatchCount: 3800,       // Distant endless meadow patches for aerial view
    fireflyTextCount: 4600,       // Crisp pinpoint fireflies / sunlit sparkles forming the message
    fireflyAmbientCount: 165,     // Night fireflies turning into gentle morning pollen motes
    heartSamples: 64,             // Matches heartCurve(64)
    textCanvasWidth: 1600,
    textCanvasHeight: 840,
    textPlaneWidth: 5.4,
    textPlaneHeight: 2.835,
    textAnchor: { x: 0.0, y: 2.38, z: 0.0 }, // Centered directly above bouquet for 360° clarity
    colors: {
      goldenSkyTop: 0x5287cc,     // Luminous clear morning sky blue
      goldenSkyHorizon: 0xf4cfad, // Soft champagne-peach sunrise horizon
      sunsetSkyTop: 0x42407a,     // Pre-dawn twilight indigo
      sunsetSkyMid: 0xdb808f,     // Rose-coral dawn blush
      sunsetSkyHorizon: 0xff9a6e, // Warm apricot sunrise glow
      nightSkyTop: 0x070b22,
      nightSkyMid: 0x13193b,
      nightSkyHorizon: 0x262d54,
      moonColor: 0xfff8e6,
      grassFresh: 0x3b7a2c,
      grassYellowGreen: 0x6ea63a,
      grassStraw: 0xaa9e4d
    }
  };
})(window.HerGarden);
