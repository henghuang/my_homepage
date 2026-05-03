(() => {
  "use strict";

  const canvas = document.getElementById("world");
  const ctx = canvas.getContext("2d", { alpha: false });

  const PROFILE = {
    domain: "Heng.im",
  };

  const COLORS = {
    bg: "#02131f",
    deep: "#05263b",
    water: "#72e8ff",
    waterDim: "#2a84a8",
    foam: "#e7fff9",
    sun: "#ffe68a",
    sand: "#d7aa6d",
    sandDim: "#9d7651",
    rock: "#7e9297",
    kelp: "#62df9b",
    kelpDim: "#2aa36b",
    coral: "#ff7d72",
    coralPink: "#ff9fc9",
    gold: "#ffd46f",
    purple: "#c79aff",
    cyan: "#7ef8df",
    diver: "#ffc86b",
    diverDark: "#a9693f",
    hull: "#ffe6a8",
    suit: "#dff9ff",
    ink: "#f2fffb",
    dim: "#7aa6b5",
    shadow: "#00101c",
    panel: "#c9fff6",
    panelHot: "#fff0a3",
  };

  const fontStack =
    '"Cascadia Mono", "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace';
  const rand = mulberry32(0x51a5c0de);
  const keys = new Set();

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    fontSize: 14,
    cellW: 8,
    cellH: 17,
    cols: 0,
    rows: 0,
    worldCols: 0,
    worldRows: 0,
    cameraX: 0,
    cameraY: 0,
    terrain: [],
    hole: { x: 0, rx: 14 },
    diver: null,
    fish: [],
    bubbles: [],
    corals: [],
    signs: [],
    pearls: [],
    ripples: [],
    time: 0,
    lastTime: 0,
    collected: 0,
  };

  const pointer = {
    down: false,
    target: false,
    x: 0,
    y: 0,
  };

  const fishTypes = [
    {
      name: "reef fish",
      count: 18,
      color: COLORS.water,
      hot: COLORS.foam,
      speed: [4.8, 8.8],
      behavior: "flee",
      frames: [["  ><))'>  "], ["  ><)))>  "], ["   ><))>  "]],
      trail: true,
      words: ["ping", "flash", "school"],
    },
    {
      name: "puffer",
      count: 6,
      color: COLORS.gold,
      hot: COLORS.panelHot,
      speed: [2.8, 5.2],
      behavior: "curious",
      frames: [["  <(o)>  "], ["  <(O)>  "]],
      trail: true,
      words: ["pop", "round", "float"],
    },
    {
      name: "jelly",
      count: 5,
      color: COLORS.cyan,
      hot: COLORS.panelHot,
      speed: [1.4, 2.7],
      behavior: "drift",
      frames: [
        ["  .---.  ", " ( o o ) ", "  \\| |/  "],
        ["  .---.  ", " ( . . ) ", "  /| |\\  "],
        ["  .---.  ", " ( o o ) ", "  ~| |~  "],
      ],
      words: ["glow", "soft", "drift"],
    },
    {
      name: "turtle",
      count: 3,
      color: COLORS.kelp,
      hot: COLORS.panelHot,
      speed: [1.6, 2.9],
      behavior: "calm",
      frames: [
        ["  .---.  ", "<( o )> ", "  `---'  "],
        ["  .---.  ", " <(o)>  ", "  `---'  "],
      ],
      words: ["slow", "reef", "steady"],
    },
    {
      name: "seahorse",
      count: 4,
      color: COLORS.purple,
      hot: COLORS.panelHot,
      speed: [1.7, 3.1],
      behavior: "curious",
      frames: [
        ["  ,-. ", " (o  )", "  ) / ", " (_/  "],
        ["  ,-. ", " (o  )", "  )\\  ", " (_/  "],
      ],
      words: ["curl", "soft", "hello"],
    },
    {
      name: "crab",
      count: 7,
      color: COLORS.coral,
      hot: COLORS.panelHot,
      speed: [1.2, 2.4],
      behavior: "bottom",
      frames: [
        [" \\o_o/ ", " /___\\ "],
        [" /o_o\\ ", " \\___/ "],
      ],
      words: ["snap", "sand", "hide"],
    },
  ];

  const coralPatterns = [
    { color: COLORS.kelp, frames: [["  )  ", " (|  ", "  |) ", " (|  "]] },
    { color: COLORS.coral, frames: [[" \\|/ ", "-<+>-", " /|\\ "]] },
    { color: COLORS.coralPink, frames: [[" .-. ", "(\\|/)", "  |  "]] },
    { color: COLORS.gold, frames: [[" _ _ ", "(o o)", " | | "]] },
    { color: COLORS.purple, frames: [["\\|||/", " (o) ", " / \\ "]] },
    { color: COLORS.rock, frames: [[" ___ ", "/___\\"]] },
  ];

  const diverFrames = [
    ["     .-=====-.     ", "  _.-'  [#]  '-._  ", "<___==[___]==___>", "    `--._____.--'  ", "      /|||||\\      "],
    ["     .-=====-.     ", "  _.-'  [#]  '-._  ", "<___==[___]==___>", "    `--._____.--'  ", "      \\|||||/      "],
    ["     .-=====-.     ", "  _.-'  [=]  '-._  ", "<___==[___]==___>", "    `--._____.--'  ", "      .|||||.      "],
  ];

  const mirrorMap = {
    "/": "\\",
    "\\": "/",
    "<": ">",
    ">": "<",
    "(": ")",
    ")": "(",
    "[": "]",
    "]": "[",
    "{": "}",
    "}": "{",
  };

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove, { passive: true });
  canvas.addEventListener("pointerup", () => {
    pointer.down = false;
  });
  canvas.addEventListener("pointercancel", () => {
    pointer.down = false;
    pointer.target = false;
  });
  canvas.addEventListener("pointerleave", () => {
    pointer.down = false;
  });

  resize();
  requestAnimationFrame(frame);

  function resize() {
    state.width = Math.max(320, window.innerWidth);
    state.height = Math.max(320, window.innerHeight);
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.fontSize = state.width < 520 ? 11 : state.width < 920 ? 13 : 14;

    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.font = `${state.fontSize}px ${fontStack}`;

    state.cellW = Math.max(7, Math.ceil(ctx.measureText("M").width));
    state.cellH = Math.max(13, Math.ceil(state.fontSize * 1.25));
    state.cols = Math.max(38, Math.floor(state.width / state.cellW));
    state.rows = Math.max(24, Math.floor(state.height / state.cellH));
    state.worldCols = Math.max(150, Math.floor(state.cols * 2.2));
    state.worldRows = Math.max(70, Math.floor(state.rows * 1.55));
    state.hole = {
      x: Math.floor(state.worldCols * 0.57),
      rx: Math.max(13, Math.floor(state.worldCols * 0.095)),
    };

    rebuildWorld();
  }

  function rebuildWorld() {
    const diver = state.diver;
    buildTerrain();
    buildCorals();
    buildSigns();
    buildPearls();
    buildFish();
    buildBubbles();

    state.diver = diver || {
      x: state.worldCols * 0.25,
      y: state.worldRows * 0.38,
      vx: 0,
      vy: 0,
      facing: 1,
      kick: 0,
      air: 100,
      word: "hello",
      wordAge: 99,
      bubbleTimer: 0,
    };
    state.diver.x = clamp(state.diver.x, 3, state.worldCols - 12);
    state.diver.y = clamp(state.diver.y, 5, terrainAt(state.diver.x) - 6);
    updateCamera(1);
  }

  function buildTerrain() {
    state.terrain = [];
    for (let col = 0; col < state.worldCols; col += 1) {
      const base = state.worldRows * 0.78;
      const shelf = Math.pow((col - state.worldCols * 0.47) / state.worldCols, 2) * state.worldRows * 0.18;
      const ridge =
        Math.sin(col * 0.047 + 1.7) * 2.2 +
        Math.sin(col * 0.13 + 4.3) * 1.4 +
        Math.sin(col * 0.021 + 0.4) * 2.8;
      const dist = Math.abs(col - state.hole.x);
      const basin = dist < state.hole.rx ? (1 - dist / state.hole.rx) * state.worldRows * 0.18 : 0;
      const row = Math.floor(base - shelf + ridge + basin);
      state.terrain.push(clamp(row, Math.floor(state.worldRows * 0.55), state.worldRows - 4));
    }
  }

  function buildCorals() {
    state.corals = [];
    for (let col = 5; col < state.worldCols - 8; col += Math.floor(randRange(8, 16))) {
      if (Math.abs(col - state.hole.x) < state.hole.rx * 0.85) continue;
      const coral = pick(coralPatterns);
      const frame = coral.frames[0];
      state.corals.push({
        x: col,
        y: terrainAt(col) - frame.length + 1,
        pattern: frame,
        color: coral.color,
        phase: randRange(0, 100),
      });
    }
  }

  function buildSigns() {
    state.signs = [
      { label: "RELIC", lines: ["a quiet machine", "dreaming below the tide"], x: Math.floor(state.worldCols * 0.2) },
      { label: "GARDEN", lines: ["soft coral radio", "broadcasting in bubbles"], x: Math.floor(state.worldCols * 0.52) },
      { label: "GATE", lines: ["blue hole aperture", "no map returns the same"], x: Math.floor(state.worldCols * 0.82) },
      { label: "TRACE", lines: ["a small machine", "left a quiet current"], x: Math.floor(state.worldCols * 0.68) },
    ].map((sign) => ({
      ...sign,
      y: terrainAt(sign.x) - 5,
    }));
  }

  function buildPearls() {
    state.collected = 0;
    state.pearls = [
      { x: state.worldCols * 0.27, y: state.worldRows * 0.43, label: "pearl-01" },
      { x: state.worldCols * 0.44, y: state.worldRows * 0.35, label: "pearl-02" },
      { x: state.worldCols * 0.65, y: state.worldRows * 0.58, label: "pearl-03" },
      { x: state.worldCols * 0.78, y: state.worldRows * 0.41, label: "pearl-04" },
    ].map((pearl) => ({
      ...pearl,
      collected: false,
      phase: randRange(0, 100),
    }));
  }

  function buildFish() {
    state.fish = [];
    const compact = state.cols < 80;
    for (const type of fishTypes) {
      const count = compact ? Math.max(1, Math.floor(type.count * 0.58)) : type.count;
      for (let i = 0; i < count; i += 1) {
        const x = randRange(4, state.worldCols - 16);
        const height = patternHeight(type.frames[0]);
        const isGarden = type.behavior === "garden";
        const isBottom = type.behavior === "bottom";
        const y =
          isGarden || isBottom
            ? terrainAt(x) - height + 1
            : randRange(8, Math.max(10, terrainAt(x) - height - 4));
        const facing = rand() > 0.5 ? 1 : -1;
        state.fish.push({
          type,
          x,
          y,
          homeY: y,
          anchorX: x,
          anchorY: y,
          cruise: randRange(type.speed[0], type.speed[1]),
          vx: isGarden ? 0 : randRange(type.speed[0], type.speed[1]) * facing,
          vy: randRange(-0.7, 0.7),
          facing,
          phase: randRange(0, 100),
          alert: 0,
          hide: 0,
          dart: randRange(0, 3),
          word: pick(type.words),
          wordAge: randRange(0, 9),
        });
      }
    }
  }

  function buildBubbles() {
    state.bubbles = Array.from({ length: Math.max(30, Math.floor(state.worldCols * 0.35)) }, () => {
      const x = randRange(2, state.worldCols - 2);
      return {
        x,
        y: randRange(7, terrainAt(x) - 2),
        speed: randRange(0.5, 1.8),
        char: pick([".", "o", "O"]),
        phase: randRange(0, 100),
        alpha: randRange(0.22, 0.58),
      };
    });
  }

  function frame(now) {
    const dt = state.lastTime ? Math.min(0.04, (now - state.lastTime) / 1000) : 0.016;
    state.lastTime = now;
    state.time = now / 1000;

    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  function update(dt) {
    updateDiver(dt);
    updateFish(dt);
    updateBubbles(dt);
    updatePearls(dt);
    updateRipples(dt);
    updateCamera(dt);
  }

  function updateDiver(dt) {
    const diver = state.diver;
    const input = inputVector();
    let ax = input.x;
    let ay = input.y;

    if (pointer.target) {
      const dx = pointer.x - diver.x;
      const dy = pointer.y - diver.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 1) {
        ax += dx / distance;
        ay += dy / distance;
      } else if (!pointer.down) {
        pointer.target = false;
      }
    }

    const length = Math.hypot(ax, ay);
    if (length > 1) {
      ax /= length;
      ay /= length;
    }

    diver.vx += ax * 34 * dt;
    diver.vy += ay * 28 * dt;
    diver.vx *= Math.pow(0.12, dt);
    diver.vy *= Math.pow(0.12, dt);

    const speed = Math.hypot(diver.vx, diver.vy);
    const maxSpeed = 14.5;
    if (speed > maxSpeed) {
      diver.vx = (diver.vx / speed) * maxSpeed;
      diver.vy = (diver.vy / speed) * maxSpeed;
    }

    diver.x += diver.vx * dt;
    diver.y += diver.vy * dt;
    diver.x = clamp(diver.x, 2, state.worldCols - 12);
    diver.y = clamp(diver.y, 5, terrainAt(diver.x) - patternHeight(diverFrames[0]));

    if (Math.abs(diver.vx) > 0.1) diver.facing = diver.vx >= 0 ? 1 : -1;
    diver.kick += dt * (4 + Math.min(8, speed));
    diver.wordAge += dt;

    if (diver.y < 8) diver.air = Math.min(100, diver.air + dt * 28);
    else diver.air = Math.max(0, diver.air - dt * 0.8);

    diver.bubbleTimer -= dt;
    if (diver.bubbleTimer <= 0) {
      spawnBubble(diver.x - diver.facing * 1.2, diver.y + 1, randRange(0.35, 0.85));
      if (speed > 4) {
        spawnBubble(diver.x - diver.facing * randRange(2.5, 5), diver.y + randRange(2, 4), 0.28);
      }
      diver.bubbleTimer = speed > 3 ? randRange(0.09, 0.22) : randRange(0.22, 0.75);
    }
  }

  function updateFish(dt) {
    const diver = state.diver;
    for (const fish of state.fish) {
      fish.phase += dt;
      fish.wordAge += dt;
      fish.dart -= dt;

      const dx = diver.x - fish.x;
      const dy = diver.y - fish.y;
      const distance = Math.hypot(dx, dy);
      const near = distance < 14;
      fish.alert = near ? Math.max(fish.alert, 1 - distance / 14) : fish.alert * 0.92;

      if (fish.type.behavior === "garden") {
        const hideTarget = near ? 1 : 0;
        fish.hide += (hideTarget - fish.hide) * Math.min(1, dt * 5);
        fish.x = fish.anchorX + Math.sin(state.time * 1.2 + fish.phase) * 0.35 * (1 - fish.hide);
        fish.y = fish.anchorY + Math.sin(state.time * 2 + fish.phase) * 0.08;
        fish.vx = Math.sin(state.time * 1.8 + fish.phase) * 0.8 * (1 - fish.hide);
        fish.vy = 0;
      } else if (fish.type.behavior === "bottom") {
        if (near && distance > 0.001) {
          fish.vx += (fish.x < diver.x ? -1 : 1) * (8 + fish.alert * 12) * dt;
          fish.dart = Math.max(fish.dart, 0.5);
        } else {
          const desiredVx = fish.facing * fish.cruise * (fish.dart > 0 ? 1.7 : 0.9);
          fish.vx += (desiredVx - fish.vx) * Math.min(1, dt * 2.4);
          if (rand() < dt * 0.035) fish.facing *= -1;
        }

        fish.x += fish.vx * dt;
        fish.x = clamp(fish.x, 2, state.worldCols - 8);
        fish.y = terrainAt(fish.x) - patternHeight(fish.type.frames[0]) + 1 + Math.sin(state.time * 4 + fish.phase) * 0.08;
        fish.vx *= Math.pow(0.62, dt);
        if (Math.abs(fish.vx) > 0.1) fish.facing = fish.vx >= 0 ? 1 : -1;
      } else if (near && fish.type.behavior !== "calm" && distance > 0.001) {
        const flee = fish.type.behavior === "curious" ? -0.28 : -1;
        fish.vx += (dx / distance) * flee * (24 + fish.alert * 26) * dt;
        fish.vy += (dy / distance) * flee * (12 + fish.alert * 16) * dt;
        fish.dart = Math.max(fish.dart, 0.45);
      } else {
        const home = fish.homeY + Math.sin(state.time * 0.6 + fish.phase) * 2.2;
        const desiredVx = fish.facing * fish.cruise * (fish.dart > 0 ? 1.55 : 1);
        fish.vx += (desiredVx - fish.vx) * Math.min(1, dt * 1.8);
        fish.vy += (home - fish.y) * dt * 0.9;
        fish.vy += Math.cos(state.time * 1.3 + fish.phase) * 1.3 * dt;

        if (rand() < dt * 0.06 || fish.dart <= 0 && rand() < dt * 0.012) {
          fish.facing *= -1;
          fish.dart = randRange(0.35, 1.1);
        }
      }

      if (fish.type.behavior !== "garden" && fish.type.behavior !== "bottom") {
        fish.x += fish.vx * dt;
        fish.y += fish.vy * dt;
        fish.vx *= Math.pow(0.78, dt);
        fish.vy *= Math.pow(0.68, dt);
      }

      const height = patternHeight(fish.type.frames[0]);
      const top = 5;
      const bottom = terrainAt(fish.x) - height - 1;
      if (fish.type.behavior !== "garden" && fish.type.behavior !== "bottom" && (fish.y < top || fish.y > bottom)) {
        fish.vy *= -0.65;
        fish.y = clamp(fish.y, top, bottom);
        fish.homeY = clamp(fish.homeY, top, bottom);
      }

      if (fish.type.behavior !== "garden" && fish.type.behavior !== "bottom") {
        if (fish.x < -24) {
          fish.x = state.worldCols + 12;
          fish.homeY = randRange(8, terrainAt(fish.x) - height - 4);
        }
        if (fish.x > state.worldCols + 24) {
          fish.x = -12;
          fish.homeY = randRange(8, terrainAt(fish.x) - height - 4);
        }
        if (Math.abs(fish.vx) > 0.1) fish.facing = fish.vx >= 0 ? 1 : -1;
      }

      if (fish.alert > 0.66 && fish.wordAge > 2) {
        fish.word = pick(fish.type.words);
        fish.wordAge = 0;
      }
    }
  }

  function updateBubbles(dt) {
    for (const bubble of state.bubbles) {
      bubble.y -= bubble.speed * dt;
      bubble.x += Math.sin(state.time * 1.1 + bubble.phase) * dt * 0.9;
      if (bubble.y < 3) {
        bubble.x = randRange(2, state.worldCols - 2);
        bubble.y = terrainAt(bubble.x) - randRange(1, 12);
      }
    }
  }

  function updatePearls(dt) {
    for (const pearl of state.pearls) {
      pearl.phase += dt;
      if (pearl.collected) continue;
      if (Math.hypot(pearl.x - state.diver.x, pearl.y - state.diver.y) < 4) {
        pearl.collected = true;
        state.collected += 1;
        state.ripples.push({ x: pearl.x, y: pearl.y, age: 0, life: 0.9, color: COLORS.panelHot });
        for (let i = 0; i < 10; i += 1) spawnBubble(pearl.x + randRange(-1, 1), pearl.y + randRange(-1, 1), 0.8);
      }
    }
  }

  function updateRipples(dt) {
    for (const ripple of state.ripples) ripple.age += dt;
    state.ripples = state.ripples.filter((ripple) => ripple.age < ripple.life);
  }

  function updateCamera(dt) {
    const targetX = clamp(state.diver.x - state.cols * 0.46, 0, Math.max(0, state.worldCols - state.cols));
    const targetY = clamp(state.diver.y - state.rows * 0.45, 0, Math.max(0, state.worldRows - state.rows));
    const k = dt >= 1 ? 1 : 1 - Math.pow(0.002, dt);
    state.cameraX += (targetX - state.cameraX) * k;
    state.cameraY += (targetY - state.cameraY) * k;
  }

  function draw() {
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, state.width, state.height);
    ctx.font = `${state.fontSize}px ${fontStack}`;

    drawWater();
    drawFarReef();
    drawScanBeam();
    drawTerrain();
    drawBlueHole();
    drawCorals();
    drawSigns();
    drawPearls();
    drawFish();
    drawDiver();
    drawBubbles();
    drawRipples();
    drawPointerTarget();
    drawHud();
  }

  function drawWater() {
    const first = Math.floor(state.cameraX) - 2;
    const last = Math.ceil(state.cameraX + state.cols) + 2;

    for (let col = first; col <= last; col += 1) {
      const surface = 1 + Math.round(Math.sin(col * 0.23 + state.time * 1.3) * 0.5);
      drawWorldChar(pickAt(["~", "-", "~", "="], col + Math.floor(state.time * 3)), col, surface, COLORS.water, 0.82);
    }

    const rays = [0.14, 0.34, 0.58, 0.78];
    for (let i = 0; i < rays.length; i += 1) {
      const anchor = state.cameraX + state.cols * rays[i] + Math.sin(state.time * 0.2 + i) * 3;
      const lean = Math.sin(state.time * 0.22 + i) * 0.12;
      for (let row = 4; row < Math.min(state.worldRows * 0.7, state.cameraY + state.rows + 3); row += 2) {
        const progress = row / state.worldRows;
        const col = anchor + row * lean;
        if (row > terrainAt(col) - 3) break;
        const alpha = 0.24 * (1 - progress);
        drawWorldChar(pickAt([".", "'", "`"], row + i), col, row, COLORS.sun, alpha);
      }
    }

    for (let row = 7; row < state.worldRows * 0.68; row += 7) {
      for (let col = first + (row % 9); col <= last; col += 17) {
        const wave = Math.sin(col * 0.08 + state.time * 0.7 + row) * 0.8;
        drawWorldText(pickAt(["..", "--", "~~"], col + row), col, row + wave, COLORS.waterDim, 0.11);
      }
    }

    for (let row = Math.floor(state.cameraY) + 5; row < state.cameraY + state.rows; row += 9) {
      const depth = row / state.worldRows;
      const color = depth > 0.55 ? COLORS.deep : COLORS.waterDim;
      for (let col = first + (row % 11); col <= last; col += 17) {
        if (row > terrainAt(col) - 2) continue;
        drawWorldChar(".", col, row + Math.sin(state.time + col * 0.03), color, 0.055);
      }
    }
  }

  function drawScanBeam() {
    const speed = Math.hypot(state.diver.vx, state.diver.vy);
    const dir = state.diver.facing;
    const startX = state.diver.x + (dir > 0 ? 14 : 1);
    const startY = state.diver.y + 2;
    const length = 18 + Math.min(8, speed * 0.7);
    const wobble = Math.sin(state.time * 2) * 0.4;

    for (let i = 1; i < length; i += 2) {
      const spread = i * 0.14;
      const x = startX + dir * i;
      const y = startY + wobble;
      if (x < 0 || x > state.worldCols || y > terrainAt(x) - 2) break;
      drawWorldChar(".", x, y, COLORS.cyan, 0.24 * (1 - i / length), false);
      drawWorldChar("`", x, y - spread, COLORS.cyan, 0.14 * (1 - i / length), false);
      drawWorldChar("'", x, y + spread, COLORS.cyan, 0.14 * (1 - i / length), false);
    }
  }

  function drawFarReef() {
    const first = Math.floor(state.cameraX) - 2;
    const last = Math.ceil(state.cameraX + state.cols) + 2;
    const base = Math.floor(state.worldRows * 0.64);
    for (let col = first; col <= last; col += 2) {
      const mound = Math.sin(col * 0.045 + 2) * 2 + Math.sin(col * 0.12) * 1.2;
      const row = Math.floor(base + mound);
      if (row > terrainAt(col) - 5) continue;
      drawWorldChar(pickAt([".", "_", "-"], col), col, row, COLORS.dim, 0.18);
      if (col % 14 === 0) drawWorldChar("|", col, row - 1, COLORS.dim, 0.12);
    }
  }

  function drawBlueHole() {
    const center = state.hole.x;
    const top = terrainAt(center) - Math.floor(state.worldRows * 0.13);
    const rx = state.hole.rx;
    const ry = Math.max(4, Math.floor(state.worldRows * 0.07));

    for (let i = 0; i < 96; i += 2) {
      const angle = (i / 96) * Math.PI * 2 + state.time * 0.08;
      const col = center + Math.cos(angle) * rx;
      const row = top + Math.sin(angle) * ry;
      drawWorldChar(pickAt(["~", ".", "-", ":"], i), col, row, COLORS.cyan, 0.42, i % 12 === 0);
    }

    const bottom = Math.min(state.worldRows - 3, terrainAt(center) + 7);
    for (let row = Math.floor(top + ry); row < bottom; row += 1) {
      const progress = (row - top) / Math.max(1, bottom - top);
      const half = Math.max(2, rx * (0.95 - progress * 0.5));
      for (let col = Math.floor(center - half); col <= center + half; col += 2) {
        const noise = hash2(col + Math.floor(state.time * 2), row);
        if (noise > 0.42) continue;
        drawWorldChar(pickAt([".", ":", "`", " "], col + row), col, row, progress < 0.55 ? COLORS.deep : COLORS.shadow, 0.28);
      }
    }
  }

  function drawTerrain() {
    const first = Math.floor(state.cameraX) - 2;
    const last = Math.ceil(state.cameraX + state.cols) + 2;

    for (let col = first; col <= last; col += 1) {
      const surface = terrainAt(col);
      drawWorldChar(pickAt(["_", ".", "-", "_"], col), col, surface, COLORS.sand, 0.82);

      if (col % 3 === 0) drawWorldChar(".", col, surface + 1, COLORS.gold, 0.25);

      for (let row = surface + 3; row < state.worldRows; row += 3) {
        const noise = hash2(col, row);
        if (noise > 0.16) continue;
        const glyph = noise < 0.025 && row - surface < 8 ? pickAt(["o", "0"], col + row) : pickAt([".", "`", ":"], col + row);
        drawWorldChar(glyph, col, row, row - surface < 8 ? COLORS.sandDim : COLORS.rock, 0.16 + noise * 0.28);
      }
    }
  }

  function drawCorals() {
    for (const coral of state.corals) {
      if (!visible(coral.x, coral.y, 10)) continue;
      const sway = Math.sin(state.time * 1.1 + coral.phase) > 0.72 ? 1 : 0;
      drawPattern(coral.pattern, coral.x + sway, coral.y, coral.color, false, 0.64, Math.sin(state.time + coral.phase) > 0.92);
    }
  }

  function drawSigns() {
    for (const sign of state.signs) {
      const active = Math.hypot(sign.x - state.diver.x, sign.y - state.diver.y) < 13;
      const trace = sign.label === "TRACE";
      const marker = trace ? " <.> " : " (o) ";
      const stem = trace ? " .|. " : " ~|~ ";
      drawWorldText(marker, sign.x - 2, sign.y - 1, active ? COLORS.panelHot : COLORS.foam, active ? 0.95 : trace ? 0.28 : 0.45, active);
      drawWorldText(`<${sign.label}>`, sign.x - Math.floor(sign.label.length / 2) - 1, sign.y, active ? COLORS.panelHot : COLORS.panel, active ? 1 : trace ? 0.46 : 0.78, active);
      drawWorldText(stem, sign.x - 2, sign.y + 1, trace ? COLORS.cyan : COLORS.dim, trace ? 0.28 : 0.45);
      drawWorldText("  |  ", sign.x - 2, sign.y + 2, trace ? COLORS.dim : COLORS.kelp, trace ? 0.32 : 0.58);
    }

    const sign = nearestSign();
    if (sign) {
      const width = Math.min(40, state.cols - 4);
      const col = clamp(Math.floor(sign.x - state.cameraX - width / 2), 2, state.cols - width - 2);
      const row = clamp(Math.floor(sign.y - state.cameraY - sign.lines.length - 6), 4, state.rows - sign.lines.length - 5);
      drawScreenBox([sign.label, ...sign.lines], col, row, width);
    }
  }

  function drawPearls() {
    for (const pearl of state.pearls) {
      if (pearl.collected) continue;
      const bob = Math.sin(state.time * 1.8 + pearl.phase) * 0.35;
      drawWorldChar("o", pearl.x, pearl.y + bob, COLORS.foam, 0.9, true);
      drawWorldChar(".", pearl.x - 0.5, pearl.y - 0.3 + bob, COLORS.cyan, 0.7, false);
    }
  }

  function drawFish() {
    const sorted = [...state.fish].sort((a, b) => a.y - b.y);
    for (const fish of sorted) {
      if (!visible(fish.x, fish.y, 25)) continue;
      const frames = fish.type.frames;
      const frameRate = fish.type.behavior === "drift" ? 3 : fish.dart > 0 ? 9 : 5;
      let frame = frames[Math.floor((state.time + fish.phase) * frameRate) % frames.length];
      const color = fish.alert > 0.55 ? fish.type.hot : fish.type.color;
      const glow = fish.alert > 0.45;
      const bob = Math.sin(state.time * 2 + fish.phase) * (fish.type.behavior === "garden" ? 0.12 : 0.32);
      const mirror = fish.facing < 0;

      if (fish.type.behavior === "garden") {
        const tuck = Math.round(fish.hide);
        frame = frame.map((line, index) => (tuck && index === 0 ? "  ..  " : line));
      } else if (fish.type.behavior === "bottom" && Math.abs(fish.vx) > 1.2) {
        drawWorldChar(".", fish.x - fish.facing * 2, fish.y + frame.length, COLORS.sand, 0.3, false);
        if (fish.dart > 0) drawWorldChar("'", fish.x - fish.facing * 3, fish.y + frame.length - 0.5, COLORS.sand, 0.2, false);
      } else if (fish.type.trail && Math.abs(fish.vx) > 2.5) {
        const trailX = fish.x - fish.facing * (patternWidth(frame) * 0.45 + 1);
        drawWorldChar(".", trailX, fish.y + 0.5, COLORS.foam, 0.24 + fish.alert * 0.2, false);
        if (fish.dart > 0) drawWorldChar("`", trailX - fish.facing * 1.5, fish.y + 1.2, COLORS.foam, 0.22, false);
      }

      drawPattern(frame, fish.x, fish.y + bob, color, mirror, 0.72 + fish.alert * 0.25, glow);

      if (fish.alert > 0.7 && fish.wordAge < 1.2) {
        drawWorldText(`<${fish.word}>`, fish.x, fish.y - 2, COLORS.panelHot, 0.8, true);
      }
    }
  }

  function drawDiver() {
    const speed = Math.hypot(state.diver.vx, state.diver.vy);
    const frame = diverFrames[Math.floor(state.diver.kick * (speed > 2 ? 2.4 : 1.2)) % diverFrames.length];
    const x = state.diver.x;
    const y = state.diver.y + Math.sin(state.time * 2.5) * 0.15;
    const mirror = state.diver.facing < 0;
    if (speed > 2.2) {
      drawWorldText("..", x - state.diver.facing * 3.5, y + 3.4, COLORS.foam, 0.28, false);
      drawWorldText("`.", x - state.diver.facing * 5.2, y + 2.8, COLORS.foam, 0.2, false);
    }
    drawPattern(frame, x, y, COLORS.hull, mirror, 1, true);
    drawWorldText("      [###]      ", x, y + 1, COLORS.cyan, 0.64, true);
    drawWorldText("  ===  ===  ===  ", x, y + 2, COLORS.diver, 0.75, false);
    drawPattern(["      *****      "], x, y + 4, speed > 2 ? COLORS.panelHot : COLORS.cyan, false, speed > 2 ? 0.92 : 0.56, true);
    drawWorldText("        .        ", x, y - 1, COLORS.foam, 0.5, false);

    if (state.diver.wordAge < 1.4) {
      drawWorldText(`<${state.diver.word}>`, x, y - 2, COLORS.panelHot, 0.85, true);
    }
  }

  function drawBubbles() {
    for (const bubble of state.bubbles) {
      if (!visible(bubble.x, bubble.y, 3)) continue;
      drawWorldChar(bubble.char, bubble.x, bubble.y, COLORS.foam, bubble.alpha, bubble.char !== ".");
    }
  }

  function drawRipples() {
    for (const ripple of state.ripples) {
      const progress = ripple.age / ripple.life;
      const radius = 1 + progress * 5;
      const alpha = 1 - progress;
      const count = Math.max(8, Math.floor(radius * 8));
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2;
        drawWorldChar(
          pickAt([".", "o", "+", "*"], i),
          ripple.x + Math.cos(angle) * radius,
          ripple.y + Math.sin(angle) * radius * 0.55,
          ripple.color,
          alpha * 0.7,
          alpha > 0.4
        );
      }
    }
  }

  function drawPointerTarget() {
    if (!pointer.target) return;
    drawWorldChar("+", pointer.x, pointer.y, COLORS.panelHot, pointer.down ? 0.9 : 0.5, true);
    drawWorldChar(".", pointer.x - 2, pointer.y, COLORS.panelHot, 0.45);
    drawWorldChar(".", pointer.x + 2, pointer.y, COLORS.panelHot, 0.45);
    drawWorldChar(".", pointer.x, pointer.y - 1, COLORS.panelHot, 0.45);
    drawWorldChar(".", pointer.x, pointer.y + 1, COLORS.panelHot, 0.45);
  }

  function drawHud() {
    drawScreenBox([PROFILE.domain], 2, 2, Math.min(16, state.cols - 4));
  }

  function drawScreenBox(lines, col, row, width) {
    const safeWidth = clamp(width, 18, state.cols - col - 1);
    const inner = safeWidth - 4;
    drawScreenText(`+${"-".repeat(safeWidth - 2)}+`, col, row, COLORS.panel, 0.88, true);
    lines.forEach((line, index) => {
      const text = line.slice(0, inner).padEnd(inner, " ");
      drawScreenText(`| ${text} |`, col, row + index + 1, index === 0 ? COLORS.panelHot : COLORS.panel, 0.9, index === 0);
    });
    drawScreenText(`+${"-".repeat(safeWidth - 2)}+`, col, row + lines.length + 1, COLORS.panel, 0.88, true);
  }

  function drawPattern(pattern, col, row, color, mirror, alpha = 1, glow = false) {
    for (let i = 0; i < pattern.length; i += 1) {
      const line = mirror ? mirrorLine(pattern[i]) : pattern[i];
      drawWorldText(line, col, row + i, color, alpha, glow);
    }
  }

  function drawWorldText(text, col, row, color, alpha = 1, glow = false) {
    const screenCol = col - state.cameraX;
    const screenRow = row - state.cameraY;
    drawText(text, screenCol, screenRow, color, alpha, glow);
  }

  function drawWorldChar(char, col, row, color, alpha = 1, glow = false) {
    drawWorldText(char, col, row, color, alpha, glow);
  }

  function drawScreenText(text, col, row, color, alpha = 1, glow = false) {
    drawText(text, col, row, color, alpha, glow);
  }

  function drawText(text, col, row, color, alpha = 1, glow = false) {
    if (!text || row < -3 || row > state.rows + 3 || col > state.cols + 3) return;
    const x = Math.round(col * state.cellW);
    const y = Math.round(row * state.cellH);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.shadowColor = glow ? color : "transparent";
    ctx.shadowBlur = glow ? 9 : 0;
    ctx.fillText(text, x, y);
    if (glow) ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  function nearestSign() {
    let best = null;
    let bestDistance = Infinity;
    for (const sign of state.signs) {
      const distance = Math.hypot(sign.x - state.diver.x, sign.y - state.diver.y);
      if (distance < bestDistance) {
        best = sign;
        bestDistance = distance;
      }
    }
    return bestDistance < 14 ? best : null;
  }

  function inputVector() {
    let x = 0;
    let y = 0;
    if (keys.has("arrowleft") || keys.has("a")) x -= 1;
    if (keys.has("arrowright") || keys.has("d")) x += 1;
    if (keys.has("arrowup") || keys.has("w")) y -= 1;
    if (keys.has("arrowdown") || keys.has("s")) y += 1;
    return { x, y };
  }

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", "arrowup", "arrowdown", " ", "w", "a", "s", "d"].includes(key)) {
      event.preventDefault();
    }
    keys.add(key);
    if (key === " ") {
      state.ripples.push({ x: state.diver.x + 3, y: state.diver.y + 2, age: 0, life: 0.8, color: COLORS.cyan });
      state.diver.word = "sonar";
      state.diver.wordAge = 0;
    }
  }

  function onPointerDown(event) {
    pointer.down = true;
    setPointer(event);
    state.ripples.push({ x: pointer.x, y: pointer.y, age: 0, life: 0.6, color: COLORS.panelHot });
  }

  function onPointerMove(event) {
    setPointer(event);
  }

  function setPointer(event) {
    pointer.x = state.cameraX + event.clientX / state.cellW;
    pointer.y = state.cameraY + event.clientY / state.cellH;
    if (pointer.down) pointer.target = true;
  }

  function spawnBubble(x, y, alpha) {
    state.bubbles.push({
      x,
      y,
      speed: randRange(0.7, 2.2),
      char: pick([".", "o", "O"]),
      phase: randRange(0, 100),
      alpha,
    });
    if (state.bubbles.length > 180) state.bubbles.shift();
  }

  function terrainAt(x) {
    if (!state.terrain.length) return Math.floor(state.worldRows * 0.78);
    const col = Math.round(clamp(x, 0, state.worldCols - 1));
    return state.terrain[col];
  }

  function patternHeight(pattern) {
    return pattern.length;
  }

  function patternWidth(pattern) {
    return Math.max(...pattern.map((line) => line.length));
  }

  function mirrorLine(line) {
    return [...line]
      .reverse()
      .map((char) => mirrorMap[char] || char)
      .join("");
  }

  function visible(col, row, margin = 0) {
    return (
      col > state.cameraX - margin &&
      col < state.cameraX + state.cols + margin &&
      row > state.cameraY - margin &&
      row < state.cameraY + state.rows + margin
    );
  }

  function pick(items) {
    return items[Math.floor(rand() * items.length)];
  }

  function pickAt(items, index) {
    return items[Math.abs(Math.floor(index)) % items.length];
  }

  function randRange(min, max) {
    return min + rand() * (max - min);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function hash2(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function mulberry32(seed) {
    return function next() {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
})();
