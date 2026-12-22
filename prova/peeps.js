// Stile "Open Peeps": pezzi disegnati a mano (cartella peeps/), scelti dagli stessi semi del personaggio.
// Stessa origine degli altri stili: fra i piedi, altezza circa 430 unità.
(function () {
  const C = window.PV_CHARACTER;
  // pose disegnate disponibili; le altre ricadono su "In piedi"
  const BODIES = {
    stand: ["ShirtBW", "ShirtWB", "ShirtPantsBW", "ShirtPantsWB", "BlazerBW", "BlazerWB", "BlazerPantsBW", "BlazerPantsWB", "PolkaDots"],
    talk:  ["RestingBW", "RestingWB", "EasingBW", "EasingWB"],
    cross: ["CrossedArmsBW", "CrossedArmsWB"],
    point: ["PointingFingerBW", "PointingFingerWB"],
    run:   ["WalkingBW", "WalkingWB", "WalkingFilled"]
  };
  const FACES = {
    neutral: ["Calm", "Blank", "Serious", "Solemn"], happy: ["Smile", "SmileBig", "SmileTeeth", "Cute"], angry: ["Angry", "Contempt", "Driven"],
    shout: ["Rage", "VeryAngry"], sad: ["Concerned", "Tired"], surprised: ["Awe", "Fear"], grit: ["Hectic", "ConcernedFear"], closed: ["EyesClosed"]
  };
  const HAIR = ["Afro", "Bald", "BaldSides", "Bangs", "BangsFilled", "Bear", "Bun", "BunCurly", "Buns", "FlatTop", "FlatTopLong", "HatHip", "Long", "LongAfro", "LongBangs", "LongCurly", "Medium", "MediumBangs", "MediumBangsFilled", "MediumLong", "MediumShort", "MediumStraight", "Mohawk", "MohawkDino", "Pomp", "ShavedRight", "ShavedSides", "ShavedWavy", "Short", "ShortCurly", "ShortMessy", "ShortScratch", "ShortVolumed", "ShortWavy", "Beanie", "Twists"];
  const BEARDS = ["Chin", "Goatee", "MoustacheThin", "Full", "Handlebars"];
  const GLASSES = ["GlassRound", "GlassClubmaster", "GlassAviator", "SunglassWayfarer", "Eyepatch"];

  const SCALE = 0.14, FEET = [470, 2925]; // misure del disegno originale
  const LOWER = { PointingFingerBW: 265, PointingFingerWB: 265 }; // corpi disegnati un po' più in alto degli altri
  const HEAD = [500, 330];

  const cache = new Map();
  function paint(ctx, piece) {
    if (!cache.has(piece)) cache.set(piece, piece.map(([d, role, m, odd]) => [new Path2D(d), role, m, odd]));
    for (const [path, role, m, odd] of cache.get(piece)) {
      ctx.save();
      ctx.transform(...m);
      ctx.fillStyle = role ? "#fff" : "#111";
      ctx.fill(path, odd ? "evenodd" : "nonzero");
      ctx.restore();
    }
  }

  function draw(ctx, t, o) {
    const P = window.PV_PEEPS, seeds = t.seeds;
    const pick = (list, seed, salt) => list[Math.floor(C.rng(seed * 131 + salt)() * list.length)];
    const body = pick(BODIES[o.pose] || BODIES.stand, seeds.outfit, 1);
    const hair = pick(HAIR, seeds.hair, 2);
    const face = pick(FACES[o.mood] || FACES.neutral, seeds.eyes, 3);
    const chance = C.rng(seeds.face * 131 + 4)();
    const beard = chance < 0.2 ? pick(BEARDS, seeds.face, 5) : null;
    const glasses = C.rng(seeds.extra * 131 + 6)() < 0.35 ? pick(GLASSES, seeds.extra, 7) : null;
    const k = SCALE * t.body.h;
    ctx.save();
    ctx.scale(k, k);
    ctx.translate(-FEET[0], -FEET[1]);
    const feet = FEET[1] - (LOWER[body] || 0);
    ctx.translate(0, FEET[1] - feet);
    paint(ctx, P.body[body]);
    // la testa sta a (225, 0); faccia, barba e occhiali hanno il loro posto dentro la testa
    const put = (piece, x, y) => { ctx.save(); ctx.translate(225 + x, y); paint(ctx, piece); ctx.restore(); };
    put(P.hair[hair], 0, 0);
    put(P.face[face], 159, 186);
    if (beard) put(P.beard[beard], 123, 338);
    if (glasses) put(P.glasses[glasses], 47, 241);
    ctx.restore();
    return { head: [(HEAD[0] - FEET[0]) * k, (HEAD[1] - FEET[1]) * k] };
  }

  window.PV_PEEPS_STYLE = { draw, poses: Object.keys(BODIES) };
})();
