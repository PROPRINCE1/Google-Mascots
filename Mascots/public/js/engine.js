import { drawMascot, getMascotById } from './mascots.js';
import { sound } from './audio.js';

const GOOGLE_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];

const BIOMES = [
  {
    name: 'Dino Daylight',
    skyTop: [224, 242, 254],
    skyBot: [254, 249, 239],
    hillFar: [186, 230, 253],
    hillNear: [147, 197, 253],
    groundTop: [52, 168, 83],
    groundBody: [230, 210, 178],
    cloudAlpha: 0.9,
    starsAlpha: 0
  },
  {
    name: 'Android Meadow',
    skyTop: [209, 250, 229],
    skyBot: [240, 253, 244],
    hillFar: [167, 243, 208],
    hillNear: [110, 231, 183],
    groundTop: [30, 142, 62],
    groundBody: [187, 222, 176],
    cloudAlpha: 0.85,
    starsAlpha: 0
  },
  {
    name: 'Cloud Summit',
    skyTop: [254, 215, 170],
    skyBot: [254, 242, 242],
    hillFar: [253, 186, 116],
    hillNear: [251, 146, 60],
    groundTop: [66, 133, 244],
    groundBody: [226, 232, 240],
    cloudAlpha: 0.95,
    starsAlpha: 0.25
  },
  {
    name: 'Neon Terminal',
    skyTop: [15, 23, 42],
    skyBot: [30, 41, 59],
    hillFar: [51, 65, 85],
    hillNear: [30, 58, 138],
    groundTop: [56, 189, 248],
    groundBody: [17, 24, 39],
    cloudAlpha: 0.22,
    starsAlpha: 0.95
  }
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(c1, c2, t) {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r},${g},${b})`;
}

export class GameEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.VH = 540;
    this.GROUND_Y = 448;
    this.VW = 800;

    this.state = 'idle'; // 'idle' | 'playing' | 'paused' | 'gameover'
    this.mascot = getMascotById('dino');
    this.bestScore = 0;

    this.time = 0;
    this.lastTs = 0;
    this.rafId = null;

    this._initRunState();
    this._initScenery();
    this.resize();
  }

  _initScenery() {
    this.clouds = Array.from({ length: 7 }, (_, i) => ({
      x: i * 170 + Math.random() * 80,
      y: 65 + Math.random() * 145,
      scale: 0.7 + Math.random() * 0.65,
      speed: 18 + Math.random() * 24
    }));

    this.stars = Array.from({ length: 34 }, () => ({
      x: Math.random() * 1100,
      y: 25 + Math.random() * 260,
      r: 1 + Math.random() * 2,
      phase: Math.random() * Math.PI * 2
    }));
  }

  _initRunState() {
    this.player = {
      x: Math.min(165, this.VW * 0.24),
      y: this.GROUND_Y - 26,
      vy: 0,
      jumpsUsed: 0,
      isGrounded: true,
      isFastFalling: false,
      isHoldingJump: false,
      jumpHoldTime: 0,
      scaleX: 1,
      scaleY: 1,
      tilt: 0,
      invulnTimer: 0
    };

    this.speed = 330;
    this.distance = 0;
    this.bonusScore = 0;
    this.score = 0;
    this.runSparks = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.fever = 0; // 0..100
    this.feverTimer = 0;
    this.feverCount = 0;
    this.smashCount = 0;
    this.magnetTimer = 0;
    this.boostTimer = 0;
    this.hasShield = false;
    this.passedBestFlag = false;
    this.bestFlagSpawned = false;

    this.obstacles = [];
    this.sparks = [];
    this.powerups = [];
    this.particles = [];
    this.popups = [];
    this.shockwaves = [];
    this.trails = [];

    this.spawnTimer = 0.9;
    this.sparkTimer = 0.5;
    this.powerupTimer = 8.5;
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.biomeIndex = 0;
  }

  setMascot(mascotId) {
    this.mascot = getMascotById(mascotId);
  }

  setBestScore(best) {
    this.bestScore = Number(best) || 0;
  }

  resize() {
    const rect = this.canvas.parentElement
      ? this.canvas.parentElement.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };
    const w = Math.max(320, rect.width);
    const h = Math.max(360, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    const aspect = w / h;
    this.VW = Math.max(360, Math.min(1040, aspect * this.VH));
    this.renderScaleX = this.canvas.width / this.VW;
    this.renderScaleY = this.canvas.height / this.VH;
    if (this.player) {
      this.player.x = Math.min(165, this.VW * 0.24);
    }
  }

  startLoop() {
    if (this.rafId) return;
    this.lastTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.update(dt);
      this.draw();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  startRun() {
    sound.unlock();
    this._initRunState();
    this.state = 'playing';
    sound.setMusicMode('playing');
    this._emitHud();
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.shakeTime = 0;
      this.shakeMag = 0;
      sound.setMusicMode('paused');
      this.callbacks.onPauseChange?.(true);
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.lastTs = performance.now();
      sound.setMusicMode(this.feverTimer > 0 ? 'fever' : 'playing');
      this.callbacks.onPauseChange?.(false);
    }
  }

  returnToMenu() {
    this._initRunState();
    this.state = 'idle';
    sound.setMusicMode('idle');
    this._emitHud();
  }

  pressJump() {
    if (this.state !== 'playing') return;
    sound.unlock();
    const p = this.player;
    p.isHoldingJump = true;

    if (p.isGrounded || p.jumpsUsed < this.mascot.maxJumps) {
      const isFirst = p.isGrounded;
      p.isGrounded = false;
      p.isFastFalling = false;
      p.jumpsUsed = isFirst ? 1 : p.jumpsUsed + 1;

      const baseImpulse = this.mascot.id === 'gopher' ? -635 : -605;
      p.vy = isFirst ? baseImpulse : baseImpulse * 0.92;
      p.jumpHoldTime = 0;

      // Squash & stretch
      p.scaleX = 0.82;
      p.scaleY = 1.24;

      sound.playJump(p.jumpsUsed);
      this._spawnBurst(p.x, p.y + 20, isFirst ? '#FFFFFF' : this.mascot.accent, 7, 110);
    }
  }

  releaseJump() {
    if (!this.player) return;
    this.player.isHoldingJump = false;
  }

  fastDrop() {
    if (this.state !== 'playing') return;
    const p = this.player;
    if (!p.isGrounded && !p.isFastFalling) {
      p.isFastFalling = true;
      p.vy = Math.max(p.vy, 760);
      p.scaleX = 0.85;
      p.scaleY = 1.2;
      sound.playSlam();
    }
  }

  update(dt) {
    this.time += dt;

    if (this.state === 'paused') return;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeMag = 0;
    }

    // Gentle idle animation in menu / gameover
    if (this.state !== 'playing') {
      this._updateScenery(dt, 95);
      this._updateParticles(dt);
      this._updatePopups(dt);
      this._updateShockwaves(dt);
      return;
    }

    const isFever = this.feverTimer > 0;
    const speedMult = (isFever ? 1.38 : 1) * (this.boostTimer > 0 ? 1.15 : 1);
    const targetBaseSpeed = Math.min(690, 330 + this.distance * 0.24);
    this.speed = lerp(this.speed, targetBaseSpeed * speedMult, dt * 4);

    // Distance & Score
    const distDelta = (this.speed * dt) / 14;
    this.distance += distDelta;
    const scoreMult = this.boostTimer > 0 ? 2 : 1;
    this.score = Math.floor(this.distance * scoreMult + this.bonusScore);

    // Personal Best Marker
    if (this.bestScore >= 120 && !this.bestFlagSpawned && this.distance >= this.bestScore - 35) {
      this.bestFlagSpawned = true;
      this.bestFlagX = this.VW + 120;
    }
    if (this.bestFlagX !== undefined) {
      this.bestFlagX -= this.speed * dt;
      if (!this.passedBestFlag && this.bestFlagX <= this.player.x) {
        this.passedBestFlag = true;
        this._addPopup(this.player.x, this.player.y - 45, 'NEW RECORD!', '#FBBC05');
        sound.playPowerup();
        this._spawnBurst(this.player.x, this.player.y - 10, '#FBBC05', 16, 220);
      }
      if (this.bestFlagX < -80) this.bestFlagX = undefined;
    }

    // Timers
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);

    if (this.feverTimer > 0) {
      this.feverTimer -= dt;
      this.fever = Math.max(0, (this.feverTimer / this._feverDuration()) * 100);
      if (this.feverTimer <= 0) {
        this.feverTimer = 0;
        this.fever = 0;
        sound.setMusicMode('playing');
      }
    }

    // Biome tracking
    const nextBiome = Math.floor(this.distance / 350) % BIOMES.length;
    if (nextBiome !== this.biomeIndex) {
      this.biomeIndex = nextBiome;
      this._addPopup(this.VW / 2, 130, BIOMES[nextBiome].name.toUpperCase(), '#FFFFFF');
    }

    this._updateScenery(dt, this.speed);
    this._updatePlayer(dt);
    this._updateSpawners(dt);
    this._updateEntities(dt);
    this._updateParticles(dt);
    this._updatePopups(dt);
    this._updateShockwaves(dt);
    this._emitHud();
  }

  _feverDuration() {
    return this.mascot.id === 'sparky' ? 8.0 : 6.2;
  }

  _updateScenery(dt, speed) {
    for (const c of this.clouds) {
      c.x -= (c.speed + speed * 0.08) * dt;
      if (c.x < -140) {
        c.x = this.VW + 120 + Math.random() * 90;
        c.y = 55 + Math.random() * 155;
      }
    }
  }

  _updatePlayer(dt) {
    const p = this.player;
    const gravity = p.isFastFalling ? 3400 : 1850;

    // Variable jump height while holding briefly
    if (!p.isGrounded && p.isHoldingJump && p.vy < 0 && p.jumpHoldTime < 0.16) {
      p.jumpHoldTime += dt;
      p.vy -= 520 * dt;
    }

    // Bugdroid jetpack hover glide when falling & holding jump
    const isHovering =
      !p.isGrounded && this.mascot.canHover && p.isHoldingJump && p.vy > 40 && !p.isFastFalling;
    if (isHovering) {
      p.vy = Math.min(p.vy, 115);
    }
    p.isHovering = isHovering;

    p.vy += gravity * dt;
    p.y += p.vy * dt;

    const floorY = this.GROUND_Y - 26;
    if (p.y >= floorY) {
      const wasAirborne = !p.isGrounded;
      const slamImpact = p.isFastFalling;
      p.y = floorY;
      p.vy = 0;
      p.isGrounded = true;
      p.isFastFalling = false;
      p.jumpsUsed = 0;

      if (wasAirborne) {
        p.scaleX = slamImpact ? 1.32 : 1.18;
        p.scaleY = slamImpact ? 0.72 : 0.84;
        this._spawnBurst(p.x, this.GROUND_Y - 2, '#FFFFFF', slamImpact ? 12 : 5, slamImpact ? 190 : 90);

        if (slamImpact && this.mascot.stompBlast) {
          this._triggerStompBlast(p.x, this.GROUND_Y - 8);
        }
      }
    }

    // Smoothly recover squash & stretch and tilt
    p.scaleX = lerp(p.scaleX, 1, dt * 14);
    p.scaleY = lerp(p.scaleY, 1, dt * 14);
    const targetTilt = p.isGrounded ? 0 : Math.max(-0.22, Math.min(0.28, p.vy * 0.0004));
    p.tilt = lerp(p.tilt, targetTilt, dt * 12);

    // Trail particles in Fever / Sparky / Boost
    if (this.feverTimer > 0 || this.boostTimer > 0 || this.mascot.id === 'sparky') {
      if (Math.random() < 0.65) {
        const col =
          this.feverTimer > 0
            ? GOOGLE_COLORS[Math.floor(Math.random() * GOOGLE_COLORS.length)]
            : this.mascot.accent;
        this.trails.push({
          x: p.x - 14,
          y: p.y + (Math.random() - 0.5) * 20,
          r: 4 + Math.random() * 5,
          color: col,
          life: 0.35,
          maxLife: 0.35
        });
      }
    }
  }

  _triggerStompBlast(x, y) {
    this.shockwaves.push({ x, y, r: 16, maxR: 135, life: 0.32, color: '#4285F4' });
    this._triggerShake(0.14, 5);
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const ob = this.obstacles[i];
      if (Math.abs(ob.x - x) < 135 && ob.y + ob.h / 2 > this.GROUND_Y - 95) {
        this._smashObstacle(i, '+80 STOMP!');
      }
    }
  }

  _updateSpawners(dt) {
    // Obstacles
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this._spawnObstaclePattern();
      const difficulty = Math.min(0.48, this.distance * 0.00045);
      const minGapTime = Math.max(0.72, 1.38 - difficulty);
      this.spawnTimer = minGapTime + Math.random() * 0.65;
    }

    // Sparks (4-color collectibles)
    this.sparkTimer -= dt;
    if (this.sparkTimer <= 0) {
      this._spawnSparkArc();
      this.sparkTimer = 1.05 + Math.random() * 0.85;
    }

    // Power-ups
    this.powerupTimer -= dt;
    if (this.powerupTimer <= 0) {
      this._spawnPowerup();
      this.powerupTimer = 10 + Math.random() * 6;
    }
  }

  _spawnObstaclePattern() {
    const startX = this.VW + 60;
    const roll = Math.random();

    if (this.distance > 110 && roll < 0.28) {
      // Aerial drone
      const high = Math.random() < 0.5;
      const y = high ? this.GROUND_Y - 128 : this.GROUND_Y - 76;
      this.obstacles.push({
        kind: 'drone',
        x: startX,
        y,
        w: 44,
        h: 28,
        baseY: y,
        phase: Math.random() * Math.PI * 2
      });
    } else if (this.distance > 220 && roll < 0.48) {
      // Tall firewall
      this.obstacles.push({
        kind: 'firewall',
        x: startX,
        y: this.GROUND_Y - 46,
        w: 32,
        h: 92
      });
    } else if (roll < 0.74) {
      // 404 Cactus (single or double)
      const double = this.distance > 90 && Math.random() < 0.4;
      this.obstacles.push({
        kind: 'cactus',
        x: startX,
        y: this.GROUND_Y - 30,
        w: double ? 52 : 30,
        h: 60,
        double
      });
    } else {
      // Crimson Bug
      this.obstacles.push({
        kind: 'bug',
        x: startX,
        y: this.GROUND_Y - 22,
        w: 40,
        h: 44
      });
    }
  }

  _spawnSparkArc() {
    const startX = this.VW + 50;
    const count = 4 + Math.floor(Math.random() * 3);
    const pattern = Math.random();
    const colorOffset = Math.floor(Math.random() * 4);

    for (let i = 0; i < count; i++) {
      let y = this.GROUND_Y - 45;
      if (pattern < 0.45) {
        // Jump arc
        const t = i / Math.max(1, count - 1);
        y = this.GROUND_Y - 48 - Math.sin(t * Math.PI) * 115;
      } else if (pattern < 0.75) {
        // High sky lane
        y = this.GROUND_Y - 155 + Math.sin(i * 0.9) * 18;
      } else {
        // Ground wave
        y = this.GROUND_Y - 42 - (i % 2) * 24;
      }

      this.sparks.push({
        x: startX + i * 38,
        y,
        r: 12,
        color: GOOGLE_COLORS[(colorOffset + i) % GOOGLE_COLORS.length],
        phase: i * 0.6
      });
    }
  }

  _spawnPowerup() {
    const kinds = ['magnet', 'shield', 'boost'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    this.powerups.push({
      kind,
      x: this.VW + 60,
      y: this.GROUND_Y - 120 - Math.random() * 65,
      r: 18,
      phase: Math.random() * Math.PI * 2
    });
  }

  _updateEntities(dt) {
    const p = this.player;
    const isFever = this.feverTimer > 0;
    const magnetRange = (this.magnetTimer > 0 ? 230 : 52) + this.mascot.magnetBonus;

    // Obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const ob = this.obstacles[i];
      const extra = ob.kind === 'drone' ? 55 : 0;
      ob.x -= (this.speed + extra) * dt;
      if (ob.kind === 'drone') {
        ob.y = ob.baseY + Math.sin(this.time * 5 + ob.phase) * 10;
      }

      // Forgiving hitbox collision check
      const pw = 32;
      const ph = 38;
      const hitW = ob.w * 0.72;
      const hitH = ob.h * 0.76;

      if (
        Math.abs(p.x - ob.x) < (pw + hitW) * 0.5 &&
        Math.abs(p.y - ob.y) < (ph + hitH) * 0.5
      ) {
        if (isFever) {
          this._smashObstacle(i, '+100 SMASH!');
          continue;
        }
        if (p.invulnTimer > 0) {
          continue;
        }
        if (this.hasShield) {
          this.hasShield = false;
          p.invulnTimer = 1.25;
          sound.playShieldBreak();
          this._triggerShake(0.2, 7);
          this._spawnBurst(ob.x, ob.y, '#8AB4F8', 18, 240);
          this._addPopup(p.x, p.y - 36, 'SHIELD SAVED!', '#8AB4F8');
          this.obstacles.splice(i, 1);
          continue;
        }

        // Crash!
        this._handleGameOver();
        return;
      }

      if (ob.x < -100) this.obstacles.splice(i, 1);
    }

    // Sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x -= this.speed * dt;

      const dx = p.x - s.x;
      const dy = p.y - s.y;
      const dist = Math.hypot(dx, dy);

      if (dist < magnetRange && dist > 1) {
        const pull = this.magnetTimer > 0 ? 520 : 280;
        s.x += (dx / dist) * pull * dt;
        s.y += (dy / dist) * pull * dt;
      }

      if (dist < 30) {
        this._collectSpark(s);
        this.sparks.splice(i, 1);
        continue;
      }

      if (s.x < -60) this.sparks.splice(i, 1);
    }

    // Powerups
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const pw = this.powerups[i];
      pw.x -= this.speed * dt;
      const floatY = pw.y + Math.sin(this.time * 4 + pw.phase) * 8;
      if (Math.hypot(p.x - pw.x, p.y - floatY) < 38) {
        this._collectPowerup(pw, floatY);
        this.powerups.splice(i, 1);
        continue;
      }
      if (pw.x < -60) this.powerups.splice(i, 1);
    }
  }

  _smashObstacle(index, label) {
    const ob = this.obstacles[index];
    this.obstacles.splice(index, 1);
    this.smashCount += 1;
    this.bonusScore += label.includes('100') ? 100 : 80;
    sound.playSmash();
    this._triggerShake(0.12, 5);
    this._spawnBurst(ob.x, ob.y, '#FBBC05', 14, 240);
    this._spawnBurst(ob.x, ob.y, '#EA4335', 8, 200);
    this._addPopup(ob.x, ob.y - 20, label, '#FBBC05');
  }

  _collectSpark(s) {
    this.combo = Math.min(5, this.combo + 1);
    this.comboTimer = 1.9;

    const sparkGain = Math.random() < this.mascot.sparkMultiplier - 1 ? 2 : 1;
    this.runSparks += sparkGain;
    this.bonusScore += 10 * this.combo;

    sound.playSpark(this.combo);
    this._spawnBurst(s.x, s.y, s.color, 7, 130);

    if (this.combo >= 3 && this.combo % 2 === 1) {
      this._addPopup(s.x, s.y - 16, `x${this.combo} COMBO!`, s.color);
    }

    // Charge Fever meter when not already in Fever
    if (this.feverTimer <= 0) {
      this.fever = Math.min(100, this.fever + 7.5 * this.mascot.feverRate);
      if (this.fever >= 100) {
        this.feverTimer = this._feverDuration();
        this.feverCount += 1;
        sound.playFeverStart();
        sound.setMusicMode('fever');
        this._triggerShake(0.25, 8);
        this._addPopup(this.VW / 2, 165, 'HYPER FEVER!', '#FBBC05');
      }
    }
  }

  _collectPowerup(pw, y) {
    sound.playPowerup();
    this._spawnBurst(pw.x, y, '#FFFFFF', 14, 180);

    if (pw.kind === 'magnet') {
      this.magnetTimer = 8.0;
      this._addPopup(pw.x, y - 20, 'SPARK MAGNET!', '#4285F4');
    } else if (pw.kind === 'shield') {
      this.hasShield = true;
      this._addPopup(pw.x, y - 20, 'INCOGNITO SHIELD!', '#8AB4F8');
    } else {
      this.boostTimer = 6.0;
      this._addPopup(pw.x, y - 20, '2X FIBER BOOST!', '#FBBC05');
    }
  }

  _handleGameOver() {
    this.state = 'gameover';
    sound.playCrash();
    sound.setMusicMode('idle');
    this._triggerShake(0.35, 11);
    this._spawnBurst(this.player.x, this.player.y, '#EA4335', 22, 260);
    this._spawnBurst(this.player.x, this.player.y, '#FBBC05', 14, 210);

    this.callbacks.onGameOver?.({
      score: this.score,
      distance: Math.floor(this.distance),
      sparks: this.runSparks,
      feverCount: this.feverCount,
      smashCount: this.smashCount
    });
  }

  _triggerShake(time, mag) {
    this.shakeTime = Math.max(this.shakeTime, time);
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  _spawnBurst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        r: 2.5 + Math.random() * 4,
        color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7
      });
    }
  }

  _addPopup(x, y, text, color) {
    this.popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.trails.length - 1; i >= 0; i--) {
      const tr = this.trails[i];
      tr.x -= this.speed * 0.55 * dt;
      tr.life -= dt;
      if (tr.life <= 0) this.trails.splice(i, 1);
    }
  }

  _updatePopups(dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 48 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  _updateShockwaves(dt) {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      sw.r = lerp(sw.r, sw.maxR, dt * 12);
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }
  }

  _emitHud() {
    this.callbacks.onHudUpdate?.({
      score: this.score,
      distance: Math.floor(this.distance),
      sparks: this.runSparks,
      combo: this.combo,
      fever: this.fever,
      isFever: this.feverTimer > 0,
      hasShield: this.hasShield,
      magnetTime: this.magnetTimer,
      boostTime: this.boostTimer
    });
  }

  _getCurrentBiomeColors() {
    const raw = (this.distance / 350) % BIOMES.length;
    const idxA = Math.floor(raw) % BIOMES.length;
    const idxB = (idxA + 1) % BIOMES.length;
    const frac = raw - Math.floor(raw);
    const blend = Math.max(0, Math.min(1, (frac - 0.78) / 0.22));
    const a = BIOMES[idxA];
    const b = BIOMES[idxB];

    return {
      skyTop: lerpColor(a.skyTop, b.skyTop, blend),
      skyBot: lerpColor(a.skyBot, b.skyBot, blend),
      hillFar: lerpColor(a.hillFar, b.hillFar, blend),
      hillNear: lerpColor(a.hillNear, b.hillNear, blend),
      groundTop: lerpColor(a.groundTop, b.groundTop, blend),
      groundBody: lerpColor(a.groundBody, b.groundBody, blend),
      cloudAlpha: lerp(a.cloudAlpha, b.cloudAlpha, blend),
      starsAlpha: lerp(a.starsAlpha, b.starsAlpha, blend)
    };
  }

  draw() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.renderScaleX, this.renderScaleY);

    if (this.shakeTime > 0) {
      const dx = (Math.random() - 0.5) * this.shakeMag * 2;
      const dy = (Math.random() - 0.5) * this.shakeMag * 2;
      ctx.translate(dx, dy);
    }

    const theme = this._getCurrentBiomeColors();

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, this.GROUND_Y);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(1, theme.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.VW, this.VH);

    // Stars (night/sunset biomes)
    if (theme.starsAlpha > 0.02) {
      ctx.save();
      for (const st of this.stars) {
        const sx = st.x % this.VW;
        const twinkle = 0.5 + 0.5 * Math.sin(this.time * 3 + st.phase);
        ctx.fillStyle = `rgba(255, 255, 255, ${theme.starsAlpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Fever speedlines
    if (this.feverTimer > 0) {
      ctx.save();
      for (let i = 0; i < 10; i++) {
        const ly = ((i * 57 + this.time * 80) % (this.GROUND_Y - 40)) + 20;
        const lx = this.VW - ((this.time * 900 + i * 190) % (this.VW + 200));
        ctx.strokeStyle = GOOGLE_COLORS[i % 4];
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 95, ly);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Clouds
    ctx.save();
    ctx.globalAlpha = theme.cloudAlpha;
    ctx.fillStyle = '#FFFFFF';
    for (const c of this.clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.arc(22, -6, 24, 0, Math.PI * 2);
      ctx.arc(46, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Parallax hills
    this._drawHills(ctx, theme.hillFar, 0.14, 340, 56, 0.008);
    this._drawHills(ctx, theme.hillNear, 0.28, 378, 42, 0.012);

    // Ground
    ctx.fillStyle = theme.groundBody;
    ctx.fillRect(0, this.GROUND_Y, this.VW, this.VH - this.GROUND_Y);
    ctx.fillStyle = theme.groundTop;
    ctx.fillRect(0, this.GROUND_Y, this.VW, 14);

    // Ground scrolling dashes
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    const dashOffset = (this.distance * 14) % 90;
    for (let x = -dashOffset; x < this.VW + 90; x += 90) {
      ctx.fillRect(x, this.GROUND_Y + 28, 34, 4);
      ctx.fillRect(x + 48, this.GROUND_Y + 46, 18, 4);
    }

    // Personal Best Flag
    if (this.bestFlagX !== undefined) {
      this._drawBestFlag(ctx, this.bestFlagX);
    }

    // Shockwaves
    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.life / 0.32);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, Math.PI, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Trails
    for (const tr of this.trails) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, tr.life / tr.maxLife) * 0.7;
      ctx.fillStyle = tr.color;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r * (tr.life / tr.maxLife), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Collectibles (Sparks)
    for (const s of this.sparks) {
      this._drawSpark(ctx, s);
    }

    // Powerups
    for (const pw of this.powerups) {
      this._drawPowerup(ctx, pw);
    }

    // Obstacles
    for (const ob of this.obstacles) {
      this._drawObstacle(ctx, ob);
    }

    // Player Mascot
    const p = this.player;
    const blinkHide = p.invulnTimer > 0 && Math.floor(this.time * 18) % 2 === 0;
    if (!blinkHide) {
      // Ground shadow
      const heightRatio = Math.max(0.25, 1 - (this.GROUND_Y - 26 - p.y) / 240);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.ellipse(p.x, this.GROUND_Y + 3, 22 * heightRatio, 5 * heightRatio, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      const idleBob = this.state === 'idle' ? Math.abs(Math.sin(this.time * 4)) * -5 : 0;
      ctx.translate(p.x, p.y + idleBob);
      drawMascot(ctx, this.mascot.id, {
        time: this.time,
        isGrounded: p.isGrounded,
        vy: p.vy,
        isFever: this.feverTimer > 0,
        hasShield: this.hasShield,
        isHovering: p.isHovering,
        scaleX: p.scaleX,
        scaleY: p.scaleY,
        tilt: p.tilt
      });
      ctx.restore();
    }

    // Particles
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score popups
    for (const pop of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = '800 17px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawHills(ctx, color, factor, baseY, amp, freq) {
    const offset = (this.distance * 14 * factor) % 10000;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, this.GROUND_Y);
    for (let x = 0; x <= this.VW + 20; x += 20) {
      const y = baseY + Math.sin((x + offset) * freq) * amp + Math.cos((x + offset) * freq * 0.5) * (amp * 0.45);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.VW, this.GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }

  _drawBestFlag(ctx, x) {
    ctx.save();
    ctx.strokeStyle = '#FBBC05';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, this.GROUND_Y);
    ctx.lineTo(x, this.GROUND_Y - 125);
    ctx.stroke();

    ctx.fillStyle = '#FBBC05';
    ctx.beginPath();
    ctx.roundRect(x, this.GROUND_Y - 125, 76, 26, 6);
    ctx.fill();

    ctx.fillStyle = '#202124';
    ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`BEST ${this.bestScore}`, x + 38, this.GROUND_Y - 108);
    ctx.restore();
  }

  _drawSpark(ctx, s) {
    const bob = Math.sin(this.time * 6 + s.phase) * 3;
    const y = s.y + bob;
    ctx.save();
    ctx.translate(s.x, y);

    // Soft glow
    ctx.fillStyle = s.color;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(0, 0, s.r + 5, 0, Math.PI * 2);
    ctx.fill();

    // 4-point Gemini-style Spark star!
    ctx.globalAlpha = 1;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    const outer = s.r + 2;
    const inner = s.r * 0.36;
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawPowerup(ctx, pw) {
    const y = pw.y + Math.sin(this.time * 4 + pw.phase) * 8;
    const palette = {
      magnet: { bg: '#4285F4', label: 'M' },
      shield: { bg: '#6366F1', label: 'S' },
      boost: { bg: '#FBBC05', label: '2X' }
    }[pw.kind];

    ctx.save();
    ctx.translate(pw.x, y);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(0, 0, pw.r + 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.bg;
    ctx.beginPath();
    ctx.arc(0, 0, pw.r - 1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pw.kind === 'boost' ? '#202124' : '#FFFFFF';
    ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(palette.label, 0, 1);
    ctx.restore();
  }

  _drawObstacle(ctx, ob) {
    ctx.save();
    ctx.translate(ob.x, ob.y);

    if (ob.kind === 'cactus') {
      const drawSingleCactus = (ox, scale = 1) => {
        ctx.save();
        ctx.translate(ox, 0);
        ctx.scale(scale, scale);
        ctx.fillStyle = '#1E8E3E';
        ctx.beginPath();
        ctx.roundRect(-7, -30, 14, 60, 6);
        ctx.roundRect(-16, -14, 10, 8, 4);
        ctx.roundRect(-16, -24, 7, 16, 3.5);
        ctx.roundRect(6, -8, 10, 8, 4);
        ctx.roundRect(9, -20, 7, 18, 3.5);
        ctx.fill();
        ctx.restore();
      };
      if (ob.double) {
        drawSingleCactus(-11, 0.92);
        drawSingleCactus(12, 0.82);
      } else {
        drawSingleCactus(0, 1);
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('404', 0, 5);
    } else if (ob.kind === 'bug') {
      // Crimson Bug hazard
      ctx.fillStyle = '#EA4335';
      ctx.beginPath();
      ctx.arc(0, 4, 17, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-17, 4, 34, 14);
      ctx.fillStyle = '#202124';
      ctx.beginPath();
      ctx.arc(-6, -2, 3, 0, Math.PI * 2);
      ctx.arc(6, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#B31412';
      ctx.lineWidth = 3;
      const leg = Math.sin(this.time * 24) * 3;
      for (const sx of [-14, -6, 6, 14]) {
        ctx.beginPath();
        ctx.moveTo(sx, 17);
        ctx.lineTo(sx + (sx < 0 ? -4 : 4), 22 + (sx < 0 ? leg : -leg));
        ctx.stroke();
      }
    } else if (ob.kind === 'firewall') {
      ctx.fillStyle = '#1F2937';
      ctx.beginPath();
      ctx.roundRect(-15, -46, 30, 92, 6);
      ctx.fill();
      ctx.fillStyle = '#EA4335';
      for (let y = -34; y < 38; y += 22) {
        ctx.fillRect(-11, y, 22, 8);
      }
    } else if (ob.kind === 'drone') {
      // Hovering Lag Drone
      ctx.fillStyle = '#374151';
      ctx.beginPath();
      ctx.roundRect(-20, -10, 40, 20, 8);
      ctx.fill();

      // Spinning rotor blur
      ctx.strokeStyle = '#9CA3AF';
      ctx.lineWidth = 3;
      const rotorW = 14 + Math.sin(this.time * 40) * 6;
      ctx.beginPath();
      ctx.moveTo(-rotorW, -14);
      ctx.lineTo(rotorW, -14);
      ctx.stroke();

      // Glowing red eye
      ctx.fillStyle = '#EA4335';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
