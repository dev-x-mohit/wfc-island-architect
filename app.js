/**
 * WFC Island Architect
 * Wave Function Collapse with Shannon Entropy selection, AC-3 constraint propagation,
 * isometric 2D cartographic canvas rendering, and Web Audio API sound synthesis.
 */

// ---------------------------------------------------------------------------
// 1. Biome Definitions & Symmetric Adjacency Rules
// ---------------------------------------------------------------------------

const BIOMES = [
  {
    id: 'DEEP',
    name: 'Deep Ocean',
    short: 'Deep',
    key: '1',
    weight: 3.0,
    elevation: 2,
    topColor: '#0c4a6e',
    leftColor: '#082f49',
    rightColor: '#073b5c',
    accent: '#38bdf8',
    freq: 196.0, // G3
    allowed: ['DEEP', 'SHALLOW'],
  },
  {
    id: 'SHALLOW',
    name: 'Shallows',
    short: 'Shallow',
    key: '2',
    weight: 2.5,
    elevation: 6,
    topColor: '#0284c7',
    leftColor: '#0369a1',
    rightColor: '#075985',
    accent: '#bae6fd',
    freq: 246.94, // B3
    allowed: ['DEEP', 'SHALLOW', 'SAND'],
  },
  {
    id: 'SAND',
    name: 'Sand',
    short: 'Sand',
    key: '3',
    weight: 2.0,
    elevation: 11,
    topColor: '#e7c98a',
    leftColor: '#c7a463',
    rightColor: '#b38d4c',
    accent: '#fef3c7',
    freq: 293.66, // D4
    allowed: ['SHALLOW', 'SAND', 'FOREST', 'VILLAGE'],
  },
  {
    id: 'FOREST',
    name: 'Forest',
    short: 'Forest',
    key: '4',
    weight: 3.2,
    elevation: 17,
    topColor: '#15803d',
    leftColor: '#166534',
    rightColor: '#14532d',
    accent: '#4ade80',
    freq: 329.63, // E4
    allowed: ['SAND', 'FOREST', 'HIGHLAND', 'VILLAGE'],
  },
  {
    id: 'HIGHLAND',
    name: 'Highland',
    short: 'Highland',
    key: '5',
    weight: 1.8,
    elevation: 25,
    topColor: '#78716c',
    leftColor: '#57534e',
    rightColor: '#44403c',
    accent: '#e7e5e4',
    freq: 392.0, // G4
    allowed: ['FOREST', 'HIGHLAND'],
  },
  {
    id: 'VILLAGE',
    name: 'Village',
    short: 'Village',
    key: '6',
    weight: 0.9,
    elevation: 15,
    topColor: '#d97706',
    leftColor: '#b45309',
    rightColor: '#92400e',
    accent: '#fef08a',
    freq: 440.0, // A4
    allowed: ['SAND', 'FOREST', 'VILLAGE'],
  },
];

const BIOME_MAP = Object.fromEntries(BIOMES.map((b) => [b.id, b]));
const ALL_BIOME_IDS = BIOMES.map((b) => b.id);
const MAX_ENTROPY = computeShannonEntropy(ALL_BIOME_IDS);

function computeShannonEntropy(states) {
  if (states.length <= 1) return 0;
  let sumW = 0;
  let sumWLogW = 0;
  for (const id of states) {
    const w = BIOME_MAP[id].weight;
    sumW += w;
    sumWLogW += w * Math.log(w);
  }
  return Math.log(sumW) - sumWLogW / sumW;
}

// Deterministic Mulberry32 PRNG
function hashSeedString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createPRNG(seedStr) {
  let state = hashSeedString(seedStr || 'CARTO-14');
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomSeedCode() {
  const words = ['ATOLL', 'FJORD', 'REEF', 'COVE', 'ISLE', 'CAPE', 'SHOAL'];
  const w = words[Math.floor(Math.random() * words.length)];
  const n = Math.floor(100 + Math.random() * 900);
  return `${w}-${n}`;
}

// ---------------------------------------------------------------------------
// 2. Web Audio API Synthesizer (Zero External Assets)
// ---------------------------------------------------------------------------

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playCollapse(biomeId) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const biome = BIOME_MAP[biomeId];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = biomeId === 'DEEP' || biomeId === 'SHALLOW' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(biome.freq * 0.92, now);
    osc.frequency.exponentialRampToValueAtTime(biome.freq * 1.15, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playRipple(count) {
    const ctx = this.ensureContext();
    if (!ctx || count <= 0) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 + Math.min(count, 10) * 28, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.07);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playError() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(95, now + 0.18);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  playComplete() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [293.66, 369.99, 440.0, 587.33]; // D major arpeggio
    const base = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const t = base + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }
}

// ---------------------------------------------------------------------------
// 3. Wave Function Collapse Engine
// ---------------------------------------------------------------------------

class WFCEngine {
  constructor(size, seed, seaBorder = true) {
    this.size = size;
    this.seed = seed;
    this.seaBorder = seaBorder;
    this.rng = createPRNG(seed);
    this.grid = [];
    this.history = [];
    this.propSteps = 0;
    this.lastRippleDepth = 0;
    this.contradictions = 0;
    this.hasContradiction = false;
    this.init();
  }

  init() {
    this.rng = createPRNG(this.seed);
    this.grid = Array.from({ length: this.size }, (_, r) =>
      Array.from({ length: this.size }, (_, c) => ({
        r,
        c,
        states: [...ALL_BIOME_IDS],
        collapsed: null,
        jitter: this.rng() * 1e-4,
        collapseAnim: 0,
        rippleAnim: 0,
      }))
    );
    this.history = [];
    this.propSteps = 0;
    this.lastRippleDepth = 0;
    this.contradictions = 0;
    this.hasContradiction = false;

    if (this.seaBorder) {
      this.applySeaBorderConstraint();
    }
  }

  applySeaBorderConstraint() {
    const queue = [];
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (r === 0 || c === 0 || r === this.size - 1 || c === this.size - 1) {
          const cell = this.grid[r][c];
          cell.states = ['DEEP', 'SHALLOW'];
          queue.push(cell);
        }
      }
    }
    this.propagate(queue, false);
  }

  snapshot() {
    return {
      gridStates: this.grid.map((row) =>
        row.map((cell) => ({
          states: [...cell.states],
          collapsed: cell.collapsed,
        }))
      ),
      propSteps: this.propSteps,
      lastRippleDepth: this.lastRippleDepth,
      contradictions: this.contradictions,
      hasContradiction: this.hasContradiction,
    };
  }

  undo() {
    if (this.history.length === 0) return false;
    const snap = this.history.pop();
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const cell = this.grid[r][c];
        const saved = snap.gridStates[r][c];
        cell.states = [...saved.states];
        cell.collapsed = saved.collapsed;
      }
    }
    this.propSteps = snap.propSteps;
    this.lastRippleDepth = snap.lastRippleDepth;
    this.contradictions = snap.contradictions;
    this.hasContradiction = snap.hasContradiction;
    return true;
  }

  getNeighbors(r, c) {
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    const out = [];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < this.size && nc >= 0 && nc < this.size) {
        out.push(this.grid[nr][nc]);
      }
    }
    return out;
  }

  pickWeightedState(states) {
    let total = 0;
    for (const id of states) total += BIOME_MAP[id].weight;
    let roll = this.rng() * total;
    for (const id of states) {
      roll -= BIOME_MAP[id].weight;
      if (roll <= 0) return id;
    }
    return states[states.length - 1];
  }

  findLowestEntropyCell() {
    let best = null;
    let minVal = Infinity;
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const cell = this.grid[r][c];
        if (cell.collapsed !== null) continue;
        if (cell.states.length === 0) return { cell, entropy: 0, contradiction: true };
        const h = computeShannonEntropy(cell.states) + cell.jitter;
        if (h < minVal) {
          minVal = h;
          best = cell;
        }
      }
    }
    return best ? { cell: best, entropy: minVal, contradiction: false } : null;
  }

  getMinEntropyDisplay() {
    const found = this.findLowestEntropyCell();
    if (!found) return null;
    return computeShannonEntropy(found.cell.states);
  }

  isComplete() {
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (this.grid[r][c].collapsed === null) return false;
      }
    }
    return true;
  }

  step() {
    if (this.hasContradiction) return { status: 'contradiction' };
    const found = this.findLowestEntropyCell();
    if (!found) return { status: 'complete' };
    if (found.contradiction) {
      this.hasContradiction = true;
      this.contradictions += 1;
      return { status: 'contradiction', cell: found.cell };
    }
    const chosen = this.pickWeightedState(found.cell.states);
    return this.collapseCell(found.cell.r, found.cell.c, chosen);
  }

  collapseCell(r, c, forcedBiomeId = null) {
    const cell = this.grid[r]?.[c];
    if (!cell || cell.collapsed !== null) {
      return { status: 'ignored' };
    }
    if (cell.states.length === 0) {
      this.hasContradiction = true;
      this.contradictions += 1;
      return { status: 'contradiction', cell };
    }

    let chosen = forcedBiomeId;
    if (chosen) {
      if (!cell.states.includes(chosen)) {
        return { status: 'invalid', cell };
      }
    } else {
      chosen = this.pickWeightedState(cell.states);
    }

    this.history.push(this.snapshot());
    if (this.history.length > 120) this.history.shift();

    cell.states = [chosen];
    cell.collapsed = chosen;
    cell.collapseAnim = 1.0;

    const rippleCount = this.propagate([cell], true);
    return {
      status: this.hasContradiction ? 'contradiction' : this.isComplete() ? 'complete' : 'collapsed',
      cell,
      biomeId: chosen,
      rippleCount,
    };
  }

  propagate(initialQueue, recordStats = true) {
    const queue = [...initialQueue];
    const inQueue = new Set(queue.map((cell) => `${cell.r},${cell.c}`));
    let affected = 0;

    while (queue.length > 0) {
      const current = queue.shift();
      inQueue.delete(`${current.r},${current.c}`);

      const allowedFromCurrent = new Set();
      for (const s of current.states) {
        for (const neighborAllowed of BIOME_MAP[s].allowed) {
          allowedFromCurrent.add(neighborAllowed);
        }
      }

      for (const neighbor of this.getNeighbors(current.r, current.c)) {
        if (neighbor.collapsed !== null) continue;

        const filtered = neighbor.states.filter((s) => allowedFromCurrent.has(s));
        if (filtered.length < neighbor.states.length) {
          neighbor.states = filtered;
          neighbor.rippleAnim = 1.0;
          affected += 1;
          if (recordStats) this.propSteps += 1;

          if (filtered.length === 0) {
            this.hasContradiction = true;
            this.contradictions += 1;
            continue;
          }

          const key = `${neighbor.r},${neighbor.c}`;
          if (!inQueue.has(key)) {
            queue.push(neighbor);
            inQueue.add(key);
          }
        }
      }
    }

    if (recordStats) {
      this.lastRippleDepth = affected;
    }
    return affected;
  }
}

// ---------------------------------------------------------------------------
// 4. Isometric Renderer & Particle System
// ---------------------------------------------------------------------------

class IsometricRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.width = 800;
    this.height = 600;
    this.tileW = 46;
    this.tileH = 23;
    this.originX = 400;
    this.originY = 90;
  }

  resize(gridSize) {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.width = Math.max(320, rect.width || this.canvas.parentElement.clientWidth);
    this.height = Math.max(320, rect.height || this.canvas.parentElement.clientHeight);
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const maxTileWByWidth = (this.width * 0.86) / gridSize;
    const maxTileWByHeight = ((this.height * 0.78) / gridSize) * 2;
    this.tileW = Math.max(18, Math.min(54, Math.min(maxTileWByWidth, maxTileWByHeight)));
    this.tileH = this.tileW * 0.5;
    this.originX = this.width * 0.5;
    this.originY = Math.max(46, (this.height - gridSize * this.tileH) * 0.5 + 16);
  }

  gridToScreen(r, c) {
    return {
      x: this.originX + (c - r) * (this.tileW * 0.5),
      y: this.originY + (c + r) * (this.tileH * 0.5),
    };
  }

  screenToGrid(px, py, gridSize) {
    const dx = px - this.originX;
    const dy = py - this.originY;
    const hw = this.tileW * 0.5;
    const hh = this.tileH * 0.5;

    // Account for slight average elevation offset
    const adjY = dy + 8;
    const c = Math.floor((dx / hw + adjY / hh) * 0.5);
    const r = Math.floor((adjY / hh - dx / hw) * 0.5);
    if (r >= 0 && r < gridSize && c >= 0 && c < gridSize) {
      return { r, c };
    }
    return null;
  }

  spawnParticles(r, c, biomeId) {
    const { x, y } = this.gridToScreen(r, c);
    const biome = BIOME_MAP[biomeId];
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * this.tileW * 0.4,
        y: y - biome.elevation + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -0.6 - Math.random() * 1.1,
        life: 1.0,
        color: biome.accent,
        size: 1.8 + Math.random() * 2.2,
      });
    }
  }

  drawDiamond(x, y, w, h) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w * 0.5, y + h * 0.5);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x - w * 0.5, y + h * 0.5);
    ctx.closePath();
  }

  drawExtrudedTile(x, y, elev, topColor, leftColor, rightColor, strokeColor = 'rgba(43,33,24,0.38)') {
    const ctx = this.ctx;
    const hw = this.tileW * 0.5;
    const hh = this.tileH * 0.5;
    const ty = y - elev;

    // Left face
    ctx.beginPath();
    ctx.moveTo(x - hw, ty + hh);
    ctx.lineTo(x, ty + this.tileH);
    ctx.lineTo(x, y + this.tileH);
    ctx.lineTo(x - hw, y + hh);
    ctx.closePath();
    ctx.fillStyle = leftColor;
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Right face
    ctx.beginPath();
    ctx.moveTo(x + hw, ty + hh);
    ctx.lineTo(x, ty + this.tileH);
    ctx.lineTo(x, y + this.tileH);
    ctx.lineTo(x + hw, y + hh);
    ctx.closePath();
    ctx.fillStyle = rightColor;
    ctx.fill();
    ctx.stroke();

    // Top face
    this.drawDiamond(x, ty, this.tileW, this.tileH);
    ctx.fillStyle = topColor;
    ctx.fill();
    ctx.stroke();
  }

  drawBiomeDetails(x, y, elev, biomeId, time) {
    const ctx = this.ctx;
    const ty = y - elev + this.tileH * 0.5;
    const s = this.tileW / 44;

    if (biomeId === 'DEEP' || biomeId === 'SHALLOW') {
      const waveOffset = Math.sin(time * 0.003 + x * 0.08 + y * 0.05) * 1.5 * s;
      ctx.strokeStyle = biomeId === 'DEEP' ? 'rgba(56,189,248,0.45)' : 'rgba(255,255,255,0.55)';
      ctx.lineWidth = Math.max(1, 1.2 * s);
      ctx.beginPath();
      ctx.moveTo(x - 6 * s, ty + waveOffset);
      ctx.quadraticCurveTo(x, ty - 2.2 * s + waveOffset, x + 6 * s, ty + waveOffset);
      ctx.stroke();
    } else if (biomeId === 'SAND') {
      ctx.fillStyle = 'rgba(180, 120, 45, 0.35)';
      ctx.beginPath();
      ctx.arc(x - 4 * s, ty + 1 * s, 1.2 * s, 0, Math.PI * 2);
      ctx.arc(x + 5 * s, ty - 1 * s, 1 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (biomeId === 'FOREST') {
      // Two stylized pine trees
      const trees = [
        [-4.5 * s, 1 * s, 1],
        [4 * s, -1.5 * s, 0.85],
      ];
      for (const [ox, oy, scale] of trees) {
        const tx = x + ox;
        const baseY = ty + oy;
        ctx.fillStyle = '#064e3b';
        ctx.beginPath();
        ctx.moveTo(tx, baseY - 12 * s * scale);
        ctx.lineTo(tx + 4.5 * s * scale, baseY);
        ctx.lineTo(tx - 4.5 * s * scale, baseY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.moveTo(tx, baseY - 13 * s * scale);
        ctx.lineTo(tx + 3.5 * s * scale, baseY - 4 * s * scale);
        ctx.lineTo(tx - 3.5 * s * scale, baseY - 4 * s * scale);
        ctx.closePath();
        ctx.fill();
      }
    } else if (biomeId === 'HIGHLAND') {
      // Rocky peak with snow/mist cap
      ctx.fillStyle = '#57534e';
      ctx.beginPath();
      ctx.moveTo(x, ty - 14 * s);
      ctx.lineTo(x + 8 * s, ty + 2 * s);
      ctx.lineTo(x - 8 * s, ty + 2 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f5f5f4';
      ctx.beginPath();
      ctx.moveTo(x, ty - 14 * s);
      ctx.lineTo(x + 3.2 * s, ty - 7.5 * s);
      ctx.lineTo(x - 3.2 * s, ty - 7.5 * s);
      ctx.closePath();
      ctx.fill();
    } else if (biomeId === 'VILLAGE') {
      // Isometric cottage
      const bx = x;
      const by = ty + 2 * s;
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(bx - 5 * s, by - 7 * s, 10 * s, 7 * s);
      ctx.strokeStyle = '#2b2118';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(bx - 5 * s, by - 7 * s, 10 * s, 7 * s);

      // Terracotta roof
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(bx, by - 12 * s);
      ctx.lineTo(bx + 6.5 * s, by - 6.5 * s);
      ctx.lineTo(bx - 6.5 * s, by - 6.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  render(engine, options, time) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    const { hoverCell, cursorCell, selectedBrush, showEntropy, lowestEntropyCell } = options;

    // Painter's algorithm: back-to-front by (r + c)
    for (let r = 0; r < engine.size; r++) {
      for (let c = 0; c < engine.size; c++) {
        const cell = engine.grid[r][c];
        const { x, y } = this.gridToScreen(r, c);

        // Decay animations
        if (cell.collapseAnim > 0) cell.collapseAnim = Math.max(0, cell.collapseAnim - 0.06);
        if (cell.rippleAnim > 0) cell.rippleAnim = Math.max(0, cell.rippleAnim - 0.04);

        if (cell.collapsed) {
          const b = BIOME_MAP[cell.collapsed];
          const bounce = Math.sin(cell.collapseAnim * Math.PI) * 6;
          this.drawExtrudedTile(x, y, b.elevation + bounce, b.topColor, b.leftColor, b.rightColor);
          this.drawBiomeDetails(x, y, b.elevation + bounce, cell.collapsed, time);
        } else if (cell.states.length === 0) {
          // Contradiction tile
          this.drawExtrudedTile(x, y, 4, '#fecaca', '#ef4444', '#b91c1c', '#7f1d1d');
          ctx.fillStyle = '#7f1d1d';
          ctx.font = `700 ${Math.max(9, Math.round(this.tileW * 0.28))}px "Space Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', x, y - 4 + this.tileH * 0.5);
        } else {
          // Uncollapsed superposition tile
          const ratio = cell.states.length / ALL_BIOME_IDS.length;
          const rippleTint = cell.rippleAnim > 0 ? `rgba(2, 132, 199, ${0.15 + cell.rippleAnim * 0.35})` : null;
          const topCol = rippleTint || (showEntropy ? `rgba(243, 234, 216, ${0.55 + ratio * 0.4})` : '#efe4ce');
          this.drawExtrudedTile(x, y, 2, topCol, '#d6c5a3', '#c4b08b', 'rgba(43,33,24,0.28)');

          if (showEntropy) {
            const h = computeShannonEntropy(cell.states);
            const norm = h / MAX_ENTROPY;
            const ringColor = norm < 0.35 ? '#15803d' : norm < 0.7 ? '#d97706' : '#0284c7';
            ctx.fillStyle = ringColor;
            ctx.font = `700 ${Math.max(8, Math.round(this.tileW * 0.22))}px "Space Mono", monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(h.toFixed(1), x, y - 2 + this.tileH * 0.5);
          }
        }

        // Highlight lowest entropy target subtly
        if (lowestEntropyCell && lowestEntropyCell.r === r && lowestEntropyCell.c === c && !cell.collapsed) {
          this.drawDiamond(x, y - 2, this.tileW, this.tileH);
          ctx.strokeStyle = 'rgba(21, 128, 61, 0.75)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        // Hover or Keyboard Cursor highlight
        const isHovered = hoverCell && hoverCell.r === r && hoverCell.c === c;
        const isCursor = cursorCell && cursorCell.r === r && cursorCell.c === c;
        if (isHovered || isCursor) {
          const elev = cell.collapsed ? BIOME_MAP[cell.collapsed].elevation : 2;
          this.drawDiamond(x, y - elev, this.tileW, this.tileH);
          let highlightColor = '#2b2118';
          if (!cell.collapsed && selectedBrush !== 'AUTO') {
            highlightColor = cell.states.includes(selectedBrush) ? '#15803d' : '#b91c1c';
          }
          ctx.strokeStyle = highlightColor;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
      }
    }

    // Update & draw particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------------------
// 5. Application Controller & UI Wiring
// ---------------------------------------------------------------------------

const dom = {
  canvas: document.getElementById('islandCanvas'),
  seedInput: document.getElementById('seedInput'),
  newSeedBtn: document.getElementById('newSeedBtn'),
  gridSizeSelect: document.getElementById('gridSizeSelect'),
  muteBtn: document.getElementById('muteBtn'),
  stepBtn: document.getElementById('stepBtn'),
  autoBtn: document.getElementById('autoBtn'),
  undoBtn: document.getElementById('undoBtn'),
  resetBtn: document.getElementById('resetBtn'),
  entropyToggle: document.getElementById('entropyToggle'),
  oceanBorderToggle: document.getElementById('oceanBorderToggle'),
  speedSlider: document.getElementById('speedSlider'),
  biomePalette: document.getElementById('biomePalette'),
  inspectorCoords: document.getElementById('inspectorCoords'),
  inspectorStatus: document.getElementById('inspectorStatus'),
  solverStatusPill: document.getElementById('solverStatusPill'),
  progressText: document.getElementById('progressText'),
  progressBar: document.getElementById('progressBar'),
  minEntropyVal: document.getElementById('minEntropyVal'),
  rippleDepthVal: document.getElementById('rippleDepthVal'),
  propStepsVal: document.getElementById('propStepsVal'),
  contradictionsVal: document.getElementById('contradictionsVal'),
  biomeStats: document.getElementById('biomeStats'),
  adjacencyLegend: document.getElementById('adjacencyLegend'),
};

const sound = new SoundEngine();
const renderer = new IsometricRenderer(dom.canvas);

let currentSeed = 'ATOLL-404';
let gridSize = Number(dom.gridSizeSelect.value) || 14;
let engine = new WFCEngine(gridSize, currentSeed, dom.oceanBorderToggle.checked);

let selectedBrush = 'AUTO';
let hoverCell = null;
let cursorCell = { r: Math.floor(gridSize / 2), c: Math.floor(gridSize / 2) };
let autoRunning = false;
let lastAutoTick = 0;

function buildBrushPalette() {
  dom.biomePalette.innerHTML = '';

  const autoBtn = document.createElement('button');
  autoBtn.type = 'button';
  autoBtn.className = 'brush-btn active';
  autoBtn.dataset.brush = 'AUTO';
  autoBtn.innerHTML = `<span>✨ Weighted</span><kbd>0</kbd>`;
  autoBtn.addEventListener('click', () => selectBrush('AUTO'));
  dom.biomePalette.appendChild(autoBtn);

  for (const b of BIOMES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'brush-btn';
    btn.dataset.brush = b.id;
    btn.innerHTML = `<span class="brush-swatch" style="background:${b.topColor}"></span><span>${b.short}</span><kbd>${b.key}</kbd>`;
    btn.addEventListener('click', () => selectBrush(b.id));
    dom.biomePalette.appendChild(btn);
  }
}

function buildAdjacencyLegend() {
  dom.adjacencyLegend.innerHTML = '';
  for (const b of BIOMES) {
    const row = document.createElement('div');
    row.className = 'adj-row';
    const neighbors = b.allowed.map((id) => BIOME_MAP[id].short).join(', ');
    row.innerHTML = `
      <span class="d-flex align-items-center gap-1 fw-bold">
        <span class="brush-swatch" style="background:${b.topColor}"></span>
        ${b.short}
      </span>
      <span class="text-muted text-end">${neighbors}</span>
    `;
    dom.adjacencyLegend.appendChild(row);
  }
}

function selectBrush(brushId) {
  selectedBrush = brushId;
  for (const btn of dom.biomePalette.querySelectorAll('.brush-btn')) {
    btn.classList.toggle('active', btn.dataset.brush === brushId);
  }
  updateInspector();
}

function resetWorld(newSeed = null) {
  stopAuto();
  if (newSeed) {
    currentSeed = newSeed;
    dom.seedInput.value = currentSeed;
  }
  gridSize = Number(dom.gridSizeSelect.value) || 14;
  engine = new WFCEngine(gridSize, currentSeed, dom.oceanBorderToggle.checked);
  cursorCell = { r: Math.floor(gridSize / 2), c: Math.floor(gridSize / 2) };
  renderer.resize(gridSize);
  updateTelemetry();
  updateInspector();
}

function stopAuto() {
  autoRunning = false;
  dom.autoBtn.textContent = '▶ Auto-Collapse';
  dom.autoBtn.classList.remove('is-running');
}

function toggleAuto() {
  if (engine.isComplete() || engine.hasContradiction) {
    stopAuto();
    return;
  }
  autoRunning = !autoRunning;
  dom.autoBtn.textContent = autoRunning ? '⏸ Pause Auto' : '▶ Auto-Collapse';
  dom.autoBtn.classList.toggle('is-running', autoRunning);
  updateTelemetry();
}

function handleStepResult(res) {
  if (!res) return;
  if (res.status === 'collapsed' || res.status === 'complete') {
    sound.playCollapse(res.biomeId);
    if (res.rippleCount > 0) sound.playRipple(res.rippleCount);
    renderer.spawnParticles(res.cell.r, res.cell.c, res.biomeId);
  }
  if (res.status === 'complete') {
    stopAuto();
    sound.playComplete();
  } else if (res.status === 'contradiction' || res.status === 'invalid') {
    stopAuto();
    sound.playError();
  }
  updateTelemetry();
  updateInspector();
}

function updateInspector() {
  const target = hoverCell || cursorCell;
  if (!target) return;
  const cell = engine.grid[target.r]?.[target.c];
  if (!cell) return;

  dom.inspectorCoords.textContent = `Tile (${cell.r}, ${cell.c})`;
  if (cell.collapsed) {
    dom.inspectorStatus.textContent = `${BIOME_MAP[cell.collapsed].name} (Collapsed)`;
  } else if (cell.states.length === 0) {
    dom.inspectorStatus.textContent = 'Contradiction (0 states) — Press Undo or Reset';
  } else {
    const h = computeShannonEntropy(cell.states).toFixed(2);
    const names = cell.states.map((id) => BIOME_MAP[id].short).join('/');
    const brushHint =
      selectedBrush !== 'AUTO' && !cell.states.includes(selectedBrush)
        ? ` • ${BIOME_MAP[selectedBrush].short} blocked`
        : '';
    dom.inspectorStatus.textContent = `H=${h} (${cell.states.length}: ${names})${brushHint}`;
  }
}

function updateTelemetry() {
  const total = engine.size * engine.size;
  let collapsed = 0;
  const counts = Object.fromEntries(ALL_BIOME_IDS.map((id) => [id, 0]));

  for (let r = 0; r < engine.size; r++) {
    for (let c = 0; c < engine.size; c++) {
      const col = engine.grid[r][c].collapsed;
      if (col) {
        collapsed += 1;
        counts[col] += 1;
      }
    }
  }

  const pct = Math.round((collapsed / total) * 100);
  dom.progressText.textContent = `${collapsed} / ${total} (${pct}%)`;
  dom.progressBar.style.width = `${pct}%`;

  const minH = engine.getMinEntropyDisplay();
  dom.minEntropyVal.textContent = minH === null ? '0.00' : minH.toFixed(3);
  dom.rippleDepthVal.textContent = `${engine.lastRippleDepth} cells`;
  dom.propStepsVal.textContent = String(engine.propSteps);
  dom.contradictionsVal.textContent = String(engine.contradictions);
  dom.undoBtn.disabled = engine.history.length === 0;

  dom.solverStatusPill.className = 'status-pill';
  if (engine.hasContradiction) {
    dom.solverStatusPill.textContent = 'CONTRADICTION';
    dom.solverStatusPill.classList.add('contradiction');
  } else if (engine.isComplete()) {
    dom.solverStatusPill.textContent = 'CHARTED';
    dom.solverStatusPill.classList.add('complete');
  } else if (autoRunning) {
    dom.solverStatusPill.textContent = 'COLLAPSING';
    dom.solverStatusPill.classList.add('solving');
  } else {
    dom.solverStatusPill.textContent = 'READY';
  }

  dom.biomeStats.innerHTML = '';
  for (const b of BIOMES) {
    const count = counts[b.id];
    const barPct = total > 0 ? Math.round((count / total) * 100) : 0;
    const row = document.createElement('div');
    row.className = 'biome-stat-row';
    row.innerHTML = `
      <span class="d-flex align-items-center gap-1">
        <span class="brush-swatch" style="background:${b.topColor}"></span>
        ${b.short}
      </span>
      <div class="biome-stat-track">
        <div class="biome-stat-fill" style="width:${barPct}%;background:${b.topColor}"></div>
      </div>
      <span class="text-end">${count}</span>
    `;
    dom.biomeStats.appendChild(row);
  }
}

// ---------------------------------------------------------------------------
// 6. Event Listeners & 60fps Animation Loop
// ---------------------------------------------------------------------------

dom.stepBtn.addEventListener('click', () => {
  stopAuto();
  handleStepResult(engine.step());
});

dom.autoBtn.addEventListener('click', toggleAuto);

dom.undoBtn.addEventListener('click', () => {
  stopAuto();
  if (engine.undo()) {
    updateTelemetry();
    updateInspector();
  }
});

dom.resetBtn.addEventListener('click', () => resetWorld(dom.seedInput.value.trim() || currentSeed));
dom.newSeedBtn.addEventListener('click', () => resetWorld(randomSeedCode()));
dom.seedInput.addEventListener('change', () => resetWorld(dom.seedInput.value.trim() || currentSeed));
dom.gridSizeSelect.addEventListener('change', () => resetWorld());
dom.oceanBorderToggle.addEventListener('change', () => resetWorld());
dom.entropyToggle.addEventListener('change', () => updateInspector());

dom.muteBtn.addEventListener('click', () => {
  sound.muted = !sound.muted;
  dom.muteBtn.setAttribute('aria-pressed', String(sound.muted));
  dom.muteBtn.textContent = sound.muted ? '🔇 Muted' : '🔊 Sound On';
});

dom.canvas.addEventListener('mousemove', (e) => {
  const rect = dom.canvas.getBoundingClientRect();
  hoverCell = renderer.screenToGrid(e.clientX - rect.left, e.clientY - rect.top, engine.size);
  updateInspector();
});

dom.canvas.addEventListener('mouseleave', () => {
  hoverCell = null;
  updateInspector();
});

dom.canvas.addEventListener('click', (e) => {
  const rect = dom.canvas.getBoundingClientRect();
  const cellPos = renderer.screenToGrid(e.clientX - rect.left, e.clientY - rect.top, engine.size);
  if (!cellPos) return;
  cursorCell = cellPos;
  const forced = selectedBrush === 'AUTO' ? null : selectedBrush;
  handleStepResult(engine.collapseCell(cellPos.r, cellPos.c, forced));
});

window.addEventListener('keydown', (e) => {
  if (document.activeElement === dom.seedInput) return;
  const key = e.key.toLowerCase();

  if (key === ' ') {
    e.preventDefault();
    stopAuto();
    handleStepResult(engine.step());
  } else if (key === 'a') {
    toggleAuto();
  } else if (key === 'e') {
    dom.entropyToggle.checked = !dom.entropyToggle.checked;
  } else if (key === 'm') {
    dom.muteBtn.click();
  } else if (key === 'r') {
    resetWorld(randomSeedCode());
  } else if (key === 'x') {
    resetWorld();
  } else if (key === 'z') {
    dom.undoBtn.click();
  } else if (key === '0') {
    selectBrush('AUTO');
  } else if (key >= '1' && key <= '6') {
    selectBrush(BIOMES[Number(key) - 1].id);
  } else if (key === 'enter' && cursorCell) {
    const forced = selectedBrush === 'AUTO' ? null : selectedBrush;
    handleStepResult(engine.collapseCell(cursorCell.r, cursorCell.c, forced));
  } else if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 's', 'd'].includes(key)) {
    e.preventDefault();
    if (key === 'arrowup' || key === 'w') cursorCell.r = Math.max(0, cursorCell.r - 1);
    if (key === 'arrowdown' || key === 's') cursorCell.r = Math.min(engine.size - 1, cursorCell.r + 1);
    if (key === 'arrowleft') cursorCell.c = Math.max(0, cursorCell.c - 1);
    if (key === 'arrowright' || key === 'd') cursorCell.c = Math.min(engine.size - 1, cursorCell.c + 1);
    updateInspector();
  }
});

window.addEventListener('resize', () => renderer.resize(engine.size));
if (typeof ResizeObserver !== 'undefined' && dom.canvas.parentElement) {
  new ResizeObserver(() => renderer.resize(engine.size)).observe(dom.canvas.parentElement);
}

function frameLoop(timestamp) {
  if (Math.abs(dom.canvas.clientWidth - renderer.width) > 2 || Math.abs(dom.canvas.clientHeight - renderer.height) > 2) {
    renderer.resize(engine.size);
  }
  if (autoRunning) {
    const speedVal = Number(dom.speedSlider.value);
    const intervalMs = Math.max(18, 340 - speedVal * 32);
    if (timestamp - lastAutoTick >= intervalMs) {
      lastAutoTick = timestamp;
      const stepsPerTick = speedVal >= 9 ? 2 : 1;
      for (let i = 0; i < stepsPerTick; i++) {
        if (!autoRunning) break;
        handleStepResult(engine.step());
      }
    }
  }

  const lowest = engine.findLowestEntropyCell();
  renderer.render(
    engine,
    {
      hoverCell,
      cursorCell,
      selectedBrush,
      showEntropy: dom.entropyToggle.checked,
      lowestEntropyCell: lowest && !lowest.contradiction ? lowest.cell : null,
    },
    timestamp
  );

  requestAnimationFrame(frameLoop);
}

// Initialize Application
dom.seedInput.value = currentSeed;
buildBrushPalette();
buildAdjacencyLegend();
renderer.resize(engine.size);
updateTelemetry();
updateInspector();
requestAnimationFrame(frameLoop);
