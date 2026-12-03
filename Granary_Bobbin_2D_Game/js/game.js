/**
 * game.js
 * Main game engine for Granary Bobbin – 2D Adventure Game.
 * Coordinates Canvas rendering, Web Audio / WAV sound effects & music,
 * collision logic, particle effects, HUD updates, and all 5 rounds / 20 phases.
 */

(function (global) {
  const TILE = global.GRANARY_TILE_SIZE;
  const COLS = global.GRANARY_GRID_COLS;
  const ROWS = global.GRANARY_GRID_ROWS;
  const CANVAS_W = COLS * TILE; // 800
  const CANVAS_H = ROWS * TILE; // 520

  /**
   * Cartoon Sound & Background Music Engine
   * Combines Web Audio API synthesis (reliable offline & file://) with preloaded WAV assets.
   */
  class SoundEngine {
    constructor(initialMuted = false) {
      this.muted = initialMuted;
      this.ctx = null;
      this.bgmInterval = null;
      this.bgmStep = 0;
      this.bgmNotes = [392, 440, 493.88, 587.33, 523.25, 493.88, 440, 392, 329.63, 392, 440, 523.25, 493.88, 440, 392, 0];

      // Preload WAV files from assets/sounds/
      this.wavFiles = {};
      ["collect", "bonus", "hit", "attack", "unlock", "win", "gameover"].forEach((name) => {
        const audio = new Audio(`assets/sounds/${name}.wav`);
        audio.preload = "auto";
        this.wavFiles[name] = audio;
      });
    }

    _ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(muted) {
      this.muted = muted;
      if (muted) {
        this.stopMusic();
      }
    }

    _playTone(freq, duration, type = "triangle", volume = 0.14, delay = 0) {
      if (this.muted) return;
      this._ensureContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    play(effect) {
      if (this.muted) return;
      this._ensureContext();

      switch (effect) {
        case "collect":
          this._playTone(587.33, 0.08, "triangle", 0.16, 0);
          this._playTone(880, 0.12, "triangle", 0.16, 0.06);
          break;
        case "bonus":
          this._playTone(523.25, 0.08, "sine", 0.16, 0);
          this._playTone(659.25, 0.08, "sine", 0.16, 0.06);
          this._playTone(783.99, 0.09, "sine", 0.16, 0.12);
          this._playTone(1046.5, 0.18, "sine", 0.18, 0.18);
          break;
        case "attack":
          this._playTone(420, 0.06, "triangle", 0.15, 0);
          this._playTone(680, 0.08, "triangle", 0.14, 0.04);
          break;
        case "hit":
          this._playTone(210, 0.12, "sawtooth", 0.15, 0);
          this._playTone(135, 0.18, "square", 0.14, 0.08);
          break;
        case "unlock":
          this._playTone(440, 0.08, "triangle", 0.16, 0);
          this._playTone(554.37, 0.08, "triangle", 0.16, 0.07);
          this._playTone(659.25, 0.16, "triangle", 0.18, 0.14);
          break;
        case "win":
          this._playTone(523.25, 0.11, "triangle", 0.18, 0);
          this._playTone(659.25, 0.11, "triangle", 0.18, 0.09);
          this._playTone(783.99, 0.11, "triangle", 0.18, 0.18);
          this._playTone(1046.5, 0.28, "triangle", 0.2, 0.27);
          break;
        case "gameover":
          this._playTone(392, 0.15, "triangle", 0.16, 0);
          this._playTone(349.23, 0.15, "triangle", 0.16, 0.13);
          this._playTone(329.63, 0.15, "triangle", 0.16, 0.26);
          this._playTone(261.63, 0.32, "triangle", 0.18, 0.39);
          break;
      }
    }

    startMusic() {
      if (this.muted || this.bgmInterval) return;
      this._ensureContext();
      this.bgmInterval = setInterval(() => {
        if (this.muted) return;
        const note = this.bgmNotes[this.bgmStep % this.bgmNotes.length];
        this.bgmStep++;
        if (note > 0) {
          this._playTone(note, 0.19, "triangle", 0.045, 0);
        }
      }, 260);
    }

    stopMusic() {
      if (this.bgmInterval) {
        clearInterval(this.bgmInterval);
        this.bgmInterval = null;
      }
    }
  }

  /**
   * Main Granary Bobbin Game Controller
   */
  class GranaryGame {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.ctx = this.canvas.getContext("2d");

      this.saveData = global.GranaryStorage.load();
      this.sound = new SoundEngine(this.saveData.muted);

      this.state = "menu"; // menu | rounds | howto | playing | paused | complete | gameover | victory
      this.currentPhase = 1;
      this.totalRunScore = 0;
      this.phaseScore = 0;

      // Active level entities
      this.levelDef = null;
      this.roundDef = null;
      this.player = null;
      this.solidObstacles = [];
      this.staticTraps = [];
      this.grains = [];
      this.bonusGrains = [];
      this.keyItem = null;
      this.exitDoor = null;
      this.enemies = [];
      this.projectiles = [];
      this.particles = [];
      this.popups = [];

      this.timeLeft = 60;
      this.grainsCollected = 0;
      this.totalRequiredGrains = 0;
      this.bonusCollected = 0;
      this.totalBonusGrains = 0;
      this.hasKey = true;
      this.doorUnlocked = false;
      this.hintCooldown = 0;
      this.elapsedTime = 0;

      // Touch pad mode: 'auto' | 'on' | 'off'
      this.touchMode = "auto";

      this._cacheDOM();
      this._bindUI();

      this.input = new global.InputController({
        isGameActive: () => this.state === "playing",
        onAction: () => this._handleSweepAction(),
        onPauseToggle: () => this._handlePauseKey(),
        onRestart: () => {
          if (this.state === "playing" || this.state === "paused" || this.state === "gameover") {
            this.startPhase(this.currentPhase, false);
          }
        },
        onMuteToggle: () => this.toggleMute()
      });

      this._refreshMenuUI();
      this._updateMuteButtons();
      this._updateTouchVisibility();

      this.lastFrameTime = performance.now();
      requestAnimationFrame((ts) => this._loop(ts));
    }

    _cacheDOM() {
      this.dom = {
        hud: document.getElementById("game-hud"),
        hudRound: document.getElementById("hud-round"),
        hudPhase: document.getElementById("hud-phase"),
        hudObjective: document.getElementById("hud-objective"),
        hudLives: document.getElementById("hud-lives"),
        hudGrains: document.getElementById("hud-grains"),
        hudKeyPill: document.getElementById("hud-key-pill"),
        hudKey: document.getElementById("hud-key"),
        hudTimer: document.getElementById("hud-timer"),
        hudScore: document.getElementById("hud-score"),

        canvasContainer: document.getElementById("canvas-container"),
        touchControls: document.getElementById("touch-controls"),
        sweepStatus: document.getElementById("sweep-status"),
        bossHud: document.getElementById("boss-hud"),
        bossBarFill: document.getElementById("boss-bar-fill"),

        screenMenu: document.getElementById("screen-menu"),
        screenRounds: document.getElementById("screen-rounds"),
        screenHowto: document.getElementById("screen-howto"),
        screenPause: document.getElementById("screen-pause"),
        screenComplete: document.getElementById("screen-complete"),
        screenGameover: document.getElementById("screen-gameover"),
        screenVictory: document.getElementById("screen-victory"),

        menuHighscore: document.getElementById("menu-highscore"),
        menuUnlocked: document.getElementById("menu-unlocked"),
        roundsGrid: document.getElementById("rounds-grid"),

        btnMenuMute: document.getElementById("btn-menu-mute"),
        btnHudMute: document.getElementById("btn-hud-mute"),
        btnToggleTouch: document.getElementById("btn-toggle-touch")
      };
    }

    _bindUI() {
      // Main menu buttons
      document.getElementById("btn-play").addEventListener("click", () => {
        this.totalRunScore = 0;
        this.startPhase(this.saveData.unlockedPhase, false);
      });
      document.getElementById("btn-rounds").addEventListener("click", () => this.showRoundSelect());
      document.getElementById("btn-howto").addEventListener("click", () => this.showScreen("howto"));
      document.getElementById("btn-rounds-back").addEventListener("click", () => this.showScreen("menu"));
      document.getElementById("btn-howto-back").addEventListener("click", () => this.showScreen("menu"));

      document.getElementById("btn-menu-mute").addEventListener("click", () => this.toggleMute());
      document.getElementById("btn-hud-mute").addEventListener("click", () => this.toggleMute());
      document.getElementById("btn-toggle-touch").addEventListener("click", () => this._cycleTouchMode());

      document.getElementById("btn-reset-save").addEventListener("click", () => {
        if (confirm("Reset all unlocked phases and your high score?")) {
          this.saveData = global.GranaryStorage.reset();
          this._refreshMenuUI();
        }
      });

      // HUD buttons
      document.getElementById("btn-hud-pause").addEventListener("click", () => this.togglePause());
      document.getElementById("btn-hud-restart").addEventListener("click", () => this.startPhase(this.currentPhase, false));
      document.getElementById("btn-hud-menu").addEventListener("click", () => this.returnToMenu());

      // Pause overlay buttons
      document.getElementById("btn-resume").addEventListener("click", () => this.togglePause());
      document.getElementById("btn-pause-restart").addEventListener("click", () => this.startPhase(this.currentPhase, false));
      document.getElementById("btn-pause-rounds").addEventListener("click", () => this.showRoundSelect());
      document.getElementById("btn-pause-menu").addEventListener("click", () => this.returnToMenu());

      // Level complete buttons
      document.getElementById("btn-next-phase").addEventListener("click", () => {
        if (this.currentPhase < 20) {
          this.startPhase(this.currentPhase + 1, true);
        } else {
          this.showScreen("victory");
        }
      });
      document.getElementById("btn-replay-phase").addEventListener("click", () => this.startPhase(this.currentPhase, false));
      document.getElementById("btn-complete-menu").addEventListener("click", () => this.returnToMenu());

      // Game over buttons
      document.getElementById("btn-retry").addEventListener("click", () => this.startPhase(this.currentPhase, false));
      document.getElementById("btn-gameover-rounds").addEventListener("click", () => this.showRoundSelect());
      document.getElementById("btn-gameover-menu").addEventListener("click", () => this.returnToMenu());

      // Victory buttons
      document.getElementById("btn-victory-playagain").addEventListener("click", () => {
        this.totalRunScore = 0;
        this.startPhase(1, false);
      });
      document.getElementById("btn-victory-rounds").addEventListener("click", () => this.showRoundSelect());
      document.getElementById("btn-victory-menu").addEventListener("click", () => this.returnToMenu());
    }

    _hideAllOverlays() {
      [
        this.dom.screenMenu,
        this.dom.screenRounds,
        this.dom.screenHowto,
        this.dom.screenPause,
        this.dom.screenComplete,
        this.dom.screenGameover,
        this.dom.screenVictory
      ].forEach((el) => el.classList.add("hidden"));
    }

    showScreen(name) {
      this._hideAllOverlays();
      this.input.reset();

      if (name === "menu" || name === "rounds" || name === "howto") {
        this.state = name;
        this.sound.stopMusic();
        this.dom.hud.classList.add("hidden");
        this.dom.canvasContainer.classList.add("hidden");
        this.dom.touchControls.classList.add("hidden");
        this._refreshMenuUI();
      }

      if (name === "menu") this.dom.screenMenu.classList.remove("hidden");
      if (name === "rounds") this.dom.screenRounds.classList.remove("hidden");
      if (name === "howto") this.dom.screenHowto.classList.remove("hidden");
      if (name === "pause") {
        this.state = "paused";
        this.dom.screenPause.classList.remove("hidden");
      }
      if (name === "complete") {
        this.state = "complete";
        this.dom.screenComplete.classList.remove("hidden");
      }
      if (name === "gameover") {
        this.state = "gameover";
        this.dom.screenGameover.classList.remove("hidden");
      }
      if (name === "victory") {
        this.state = "victory";
        this.dom.screenVictory.classList.remove("hidden");
      }
    }

    returnToMenu() {
      this.showScreen("menu");
    }

    _refreshMenuUI() {
      this.saveData = global.GranaryStorage.load();
      this.dom.menuHighscore.textContent = this.saveData.highScore.toLocaleString();
      this.dom.menuUnlocked.textContent = `Phase ${this.saveData.unlockedPhase} / 20`;
    }

    showRoundSelect() {
      this.saveData = global.GranaryStorage.load();
      this.dom.roundsGrid.innerHTML = "";

      global.GRANARY_ROUNDS.forEach((round) => {
        const block = document.createElement("div");
        block.className = "round-block";

        const header = document.createElement("div");
        header.className = "round-block-header";
        header.innerHTML = `
          <span class="round-title">Round ${round.id}: ${round.name} — ${round.subtitle}</span>
          <span class="round-diff" style="background:${round.badgeColor};color:#1b1208;">Phases ${(round.id - 1) * 4 + 1}–${round.id * 4}</span>
        `;
        block.appendChild(header);

        const row = document.createElement("div");
        row.className = "phases-row";

        const roundLevels = global.GRANARY_LEVELS.filter((lvl) => lvl.round === round.id);
        roundLevels.forEach((lvl) => {
          const unlocked = lvl.phase <= this.saveData.unlockedPhase;
          const stars = this.saveData.phaseStars[String(lvl.phase)] || 0;
          const best = this.saveData.phaseScores[String(lvl.phase)] || 0;

          const btn = document.createElement("button");
          btn.className = "phase-tile";
          btn.disabled = !unlocked;
          btn.innerHTML = `
            <div class="phase-tile-top">
              <span>Phase ${lvl.phase}</span>
              <span>${unlocked ? (stars > 0 ? "⭐".repeat(stars) : "🔓") : "🔒"}</span>
            </div>
            <div class="phase-tile-name">${lvl.title}</div>
            <div class="phase-tile-meta">${unlocked ? (best > 0 ? `Best: ${best}` : "Ready!") : "Locked"}</div>
          `;
          if (unlocked) {
            btn.addEventListener("click", () => {
              this.totalRunScore = 0;
              this.startPhase(lvl.phase, false);
            });
          }
          row.appendChild(btn);
        });

        block.appendChild(row);
        this.dom.roundsGrid.appendChild(block);
      });

      this.showScreen("rounds");
    }

    /**
     * Load and start a specific phase (1–20).
     */
    startPhase(phaseNumber, keepRunScore = false) {
      this.currentPhase = Math.max(1, Math.min(20, phaseNumber));
      if (!keepRunScore) {
        this.totalRunScore = 0;
      }

      this.levelDef = global.GRANARY_LEVELS.find((l) => l.phase === this.currentPhase);
      this.roundDef = global.GRANARY_ROUNDS.find((r) => r.id === this.levelDef.round);

      this.solidObstacles = [];
      this.staticTraps = [];
      this.grains = [];
      this.bonusGrains = [];
      this.keyItem = null;
      this.exitDoor = null;
      this.enemies = [];
      this.projectiles = [];
      this.particles = [];
      this.popups = [];

      let spawnX = 60;
      let spawnY = 60;
      let hasKeyTile = false;

      // Parse 20x13 ASCII map into entities
      this.levelDef.map.forEach((rowStr, r) => {
        for (let c = 0; c < rowStr.length; c++) {
          const ch = rowStr[c];
          const x = c * TILE;
          const y = r * TILE;
          const cx = x + TILE / 2;
          const cy = y + TILE / 2;

          if (ch === "#" || ch === "B" || ch === "S") {
            const kind = ch === "#" ? "crate" : ch === "B" ? "barrel" : "stone";
            this.solidObstacles.push({ x, y, w: TILE, h: TILE, kind });
          } else if (ch === "^") {
            this.staticTraps.push({ x, y, w: TILE, h: TILE, cx, cy });
          } else if (ch === "P") {
            spawnX = cx;
            spawnY = cy;
          } else if (ch === "G") {
            this.grains.push({ x: cx, y: cy, radius: 11, collected: false });
          } else if (ch === "*") {
            this.bonusGrains.push({ x: cx, y: cy, radius: 12, collected: false });
          } else if (ch === "K") {
            hasKeyTile = true;
            this.keyItem = { x: cx, y: cy, radius: 12, collected: false };
          } else if (ch === "E") {
            this.exitDoor = { x, y, w: TILE, h: TILE, cx, cy };
          }
        }
      });

      this.player = new global.Player(spawnX, spawnY);
      this.enemies = this.levelDef.enemies.map((cfg) => new global.Enemy(cfg));

      this.timeLeft = this.levelDef.timeLimit;
      this.phaseScore = 0;
      this.grainsCollected = 0;
      this.totalRequiredGrains = this.grains.length;
      this.bonusCollected = 0;
      this.totalBonusGrains = this.bonusGrains.length;
      this.hasKey = !hasKeyTile;
      this.doorUnlocked = false;
      this.hintCooldown = 0;

      // Show gameplay UI
      this._hideAllOverlays();
      this.dom.hud.classList.remove("hidden");
      this.dom.canvasContainer.classList.remove("hidden");
      this._updateTouchVisibility();

      // Boss HUD toggle (Phase 20)
      const boss = this.enemies.find((e) => e.type === "boss");
      if (boss) {
        this.dom.bossHud.classList.remove("hidden");
        this.dom.bossBarFill.style.width = "100%";
      } else {
        this.dom.bossHud.classList.add("hidden");
      }

      this.state = "playing";
      this.input.reset();
      this._updateHUD();
      this.sound.startMusic();
    }

    _handlePauseKey() {
      if (this.state === "playing" || this.state === "paused") {
        this.togglePause();
      }
    }

    togglePause() {
      if (this.state === "playing") {
        this.state = "paused";
        this.sound.stopMusic();
        document.getElementById("pause-phase-info").textContent =
          `Round ${this.roundDef.id} (${this.roundDef.name}) • Phase ${this.currentPhase}: ${this.levelDef.title}`;
        this.showScreen("pause");
      } else if (this.state === "paused") {
        this._hideAllOverlays();
        this.state = "playing";
        this.sound.startMusic();
      }
    }

    toggleMute() {
      const nextMuted = !this.sound.muted;
      this.sound.setMuted(nextMuted);
      this.saveData = global.GranaryStorage.setMuted(nextMuted);
      this._updateMuteButtons();
      if (!nextMuted && this.state === "playing") {
        this.sound.startMusic();
      }
    }

    _updateMuteButtons() {
      const muted = this.sound.muted;
      if (this.dom.btnHudMute) {
        this.dom.btnHudMute.textContent = muted ? "🔇" : "🔊";
      }
      if (this.dom.btnMenuMute) {
        this.dom.btnMenuMute.textContent = muted ? "🔇 Sound: OFF" : "🔊 Sound: ON";
      }
    }

    _cycleTouchMode() {
      if (this.touchMode === "auto") this.touchMode = "on";
      else if (this.touchMode === "on") this.touchMode = "off";
      else this.touchMode = "auto";

      const label = this.touchMode === "auto" ? "Auto" : this.touchMode === "on" ? "Always ON" : "OFF";
      this.dom.btnToggleTouch.textContent = `📱 Touch Pad: ${label}`;
      this._updateTouchVisibility();
    }

    _updateTouchVisibility() {
      if (this.state !== "playing") {
        this.dom.touchControls.classList.add("hidden");
        return;
      }
      const isTouchDevice =
        "ontouchstart" in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 820;

      const show =
        this.touchMode === "on" || (this.touchMode === "auto" && isTouchDevice);
      this.dom.touchControls.classList.toggle("hidden", !show);
    }

    _handleSweepAction() {
      if (this.state !== "playing" || !this.player) return;
      if (this.player.triggerAttack()) {
        this.sound.play("attack");
        this._spawnBurst(this.player.x, this.player.y, "#ffe066", 12);
      }
    }

    _loop(timestamp) {
      const dt = Math.min(0.05, (timestamp - this.lastFrameTime) / 1000);
      this.lastFrameTime = timestamp;
      this.elapsedTime += dt;

      if (this.state === "playing") {
        this._update(dt);
        this._render();
      } else if (this.state === "paused" || this.state === "complete" || this.state === "gameover") {
        this._render();
      }

      requestAnimationFrame((ts) => this._loop(ts));
    }

    _update(dt) {
      if (this.hintCooldown > 0) this.hintCooldown = Math.max(0, this.hintCooldown - dt);

      // Update countdown timer
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this._triggerGameOver("Time ran out before Bobbin could escape!");
        return;
      }

      // Move Bobbin
      const moveVec = this.input.getMovementVector();
      this.player.update(dt, moveVec, this.solidObstacles, { width: CANVAS_W, height: CANVAS_H });

      // Update enemies and projectiles
      const spawnProjectile = (proj) => this.projectiles.push(proj);
      for (const enemy of this.enemies) {
        enemy.update(dt, this.player, this.solidObstacles, { width: CANVAS_W, height: CANVAS_H }, spawnProjectile);

        // Check active Broom Sweep against enemies
        if (this.player.attackTimer > 0 && !enemy.defeated && !this.player.hitIdsThisSwing.has(enemy.id)) {
          const dist = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
          if (dist <= this.player.attackRadius + enemy.radius) {
            this.player.hitIdsThisSwing.add(enemy.id);
            const result = enemy.hitBySweep(this.player.x, this.player.y);
            if (result === "stunned") {
              this.phaseScore += 50;
              this.sound.play("unlock");
              this._addPopup(enemy.x, enemy.y - 16, "STUNNED! +50", "#ffe066");
              this._spawnBurst(enemy.x, enemy.y, "#ffd94a", 10);
            } else if (result === "boss_hit") {
              this.phaseScore += 200;
              this.sound.play("hit");
              this._addPopup(enemy.x, enemy.y - 24, "BOSS HIT! +200", "#ff9f1c");
              this._spawnBurst(enemy.x, enemy.y, "#ff595e", 16);
              this._updateBossBar(enemy);
            } else if (result === "boss_defeated") {
              this.phaseScore += 1000;
              this.sound.play("bonus");
              this._addPopup(enemy.x, enemy.y - 24, "KING WEEVIL DEFEATED! +1000", "#68d391");
              this._spawnBurst(enemy.x, enemy.y, "#ffd94a", 30);
              this._updateBossBar(enemy);
            }
          }
        }

        // Check enemy contact damage against Bobbin
        if (!enemy.defeated && enemy.stunTimer <= 0) {
          const dist = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
          if (dist < enemy.radius + this.player.radius - 2) {
            this._damagePlayer();
          }
        }
      }

      // Update boss projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;

        let remove = p.life <= 0 || p.x < 10 || p.x > CANVAS_W - 10 || p.y < 10 || p.y > CANVAS_H - 10;
        if (!remove) {
          for (const obs of this.solidObstacles) {
            if (global.circleRectCollide(p.x, p.y, p.radius, obs)) {
              remove = true;
              break;
            }
          }
        }
        if (!remove && Math.hypot(p.x - this.player.x, p.y - this.player.y) < p.radius + this.player.radius) {
          this._damagePlayer();
          remove = true;
        }
        if (remove) this.projectiles.splice(i, 1);
      }

      // Check static floor spike traps
      for (const trap of this.staticTraps) {
        const dist = Math.hypot(trap.cx - this.player.x, trap.cy - this.player.y);
        if (dist < 14 + this.player.radius - 3) {
          this._damagePlayer();
        }
      }

      // Collect Golden Grains
      for (const grain of this.grains) {
        if (!grain.collected && Math.hypot(grain.x - this.player.x, grain.y - this.player.y) < grain.radius + this.player.radius) {
          grain.collected = true;
          this.grainsCollected++;
          this.phaseScore += 100;
          this.sound.play("collect");
          this._spawnBurst(grain.x, grain.y, "#ffd84d", 10);
          this._addPopup(grain.x, grain.y - 10, "+100", "#fff59d");
        }
      }

      // Collect Hidden / Bonus Star Grains
      for (const b of this.bonusGrains) {
        if (!b.collected && Math.hypot(b.x - this.player.x, b.y - this.player.y) < b.radius + this.player.radius) {
          b.collected = true;
          this.bonusCollected++;
          this.phaseScore += 250;
          this.sound.play("bonus");
          this._spawnBurst(b.x, b.y, "#ff6b6b", 14);
          this._addPopup(b.x, b.y - 12, "+250 BONUS!", "#ffb3c1");
        }
      }

      // Collect Golden Key
      if (this.keyItem && !this.keyItem.collected) {
        if (Math.hypot(this.keyItem.x - this.player.x, this.keyItem.y - this.player.y) < this.keyItem.radius + this.player.radius) {
          this.keyItem.collected = true;
          this.hasKey = true;
          this.phaseScore += 150;
          this.sound.play("unlock");
          this._spawnBurst(this.keyItem.x, this.keyItem.y, "#ffe066", 14);
          this._addPopup(this.keyItem.x, this.keyItem.y - 12, "KEY FOUND! +150", "#ffe066");
        }
      }

      // Check exit door unlock state
      const boss = this.enemies.find((e) => e.type === "boss");
      const bossClear = !boss || boss.defeated;
      const bonusClear = !this.levelDef.requireBonus || this.bonusCollected >= this.totalBonusGrains;
      const shouldUnlock = this.grainsCollected >= this.totalRequiredGrains && bonusClear && this.hasKey && bossClear;

      if (shouldUnlock && !this.doorUnlocked) {
        this.doorUnlocked = true;
        this.sound.play("unlock");
        this._addPopup(this.exitDoor.cx, this.exitDoor.cy - 18, "EXIT UNLOCKED!", "#68d391");
        this._spawnBurst(this.exitDoor.cx, this.exitDoor.cy, "#68d391", 16);
      }

      // Check reaching Exit Door
      if (this.exitDoor && Math.hypot(this.exitDoor.cx - this.player.x, this.exitDoor.cy - this.player.y) < 18 + this.player.radius) {
        if (this.doorUnlocked) {
          this._completePhase();
          return;
        } else if (this.hintCooldown <= 0) {
          this.hintCooldown = 1.6;
          let msg = "Collect all grains first!";
          if (this.grainsCollected < this.totalRequiredGrains) {
            msg = `Need ${this.totalRequiredGrains - this.grainsCollected} more grain(s)!`;
          } else if (!bonusClear) {
            msg = `Find ${this.totalBonusGrains - this.bonusCollected} hidden bonus grain(s)!`;
          } else if (!this.hasKey) {
            msg = "Grab the Golden Key first!";
          } else if (!bossClear) {
            msg = "Defeat King Weevil first!";
          }
          this._addPopup(this.exitDoor.cx - 40, this.exitDoor.cy - 16, msg, "#fbd38d");
        }
      }

      // Update particles & floating popups
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= 26 * dt;
        pop.life -= dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }

      this._updateHUD();
    }

    _updateBossBar(boss) {
      if (!this.dom.bossBarFill) return;
      const pct = Math.max(0, (boss.hp / boss.maxHp) * 100);
      this.dom.bossBarFill.style.width = `${pct}%`;
    }

    _damagePlayer() {
      if (this.player.takeDamage()) {
        this.sound.play("hit");
        this._spawnBurst(this.player.x, this.player.y, "#ff4d4d", 14);
        this._addPopup(this.player.x, this.player.y - 16, "-1 LIFE!", "#ff6b6b");
        this._updateHUD();

        if (this.player.lives <= 0) {
          this._triggerGameOver("Bobbin lost all 3 lives!");
        }
      }
    }

    _completePhase() {
      this.sound.stopMusic();
      this.sound.play("win");

      const timeBonus = Math.ceil(this.timeLeft) * 10;
      const lifeBonus = this.player.lives * 150;
      const phaseTotal = this.phaseScore + timeBonus + lifeBonus;
      this.totalRunScore += phaseTotal;

      let stars = 1;
      if (this.player.lives >= 2 && this.timeLeft >= this.levelDef.timeLimit * 0.25) stars = 2;
      if (this.player.lives === 3 && this.timeLeft >= this.levelDef.timeLimit * 0.35) stars = 3;

      this.saveData = global.GranaryStorage.recordPhaseClear(
        this.currentPhase,
        phaseTotal,
        this.totalRunScore,
        stars
      );

      if (this.currentPhase === 20) {
        document.getElementById("victory-score").textContent = this.totalRunScore.toLocaleString();
        document.getElementById("victory-highscore").textContent = this.saveData.highScore.toLocaleString();
        this.showScreen("victory");
        return;
      }

      document.getElementById("complete-stars").textContent = "⭐".repeat(stars) + "☆".repeat(3 - stars);
      document.getElementById("complete-title").textContent = `Phase ${this.currentPhase} Complete!`;
      document.getElementById("complete-subtitle").textContent = `${this.levelDef.title} cleared!`;
      document.getElementById("complete-base-score").textContent = this.phaseScore.toLocaleString();
      document.getElementById("complete-time-bonus").textContent = `+${timeBonus.toLocaleString()}`;
      document.getElementById("complete-life-bonus").textContent = `+${lifeBonus.toLocaleString()}`;
      document.getElementById("complete-total-score").textContent = phaseTotal.toLocaleString();

      this.showScreen("complete");
    }

    _triggerGameOver(reason) {
      this.sound.stopMusic();
      this.sound.play("gameover");
      this.saveData = global.GranaryStorage.updateHighScore(this.totalRunScore + this.phaseScore);

      document.getElementById("gameover-reason").textContent = reason;
      document.getElementById("gameover-phase").textContent = `Phase ${this.currentPhase}: ${this.levelDef.title}`;
      document.getElementById("gameover-score").textContent = (this.totalRunScore + this.phaseScore).toLocaleString();
      document.getElementById("gameover-highscore").textContent = this.saveData.highScore.toLocaleString();

      this.showScreen("gameover");
    }

    _updateHUD() {
      this.dom.hudRound.textContent = `Round ${this.roundDef.id} • ${this.roundDef.name}`;
      this.dom.hudPhase.textContent = `Phase ${this.currentPhase} / 20`;
      this.dom.hudObjective.textContent = this.levelDef.objective;

      this.dom.hudLives.textContent = "❤️".repeat(this.player.lives) + "🖤".repeat(this.player.maxLives - this.player.lives);

      if (this.levelDef.requireBonus) {
        this.dom.hudGrains.textContent = `${this.grainsCollected}/${this.totalRequiredGrains} (+${this.bonusCollected}/${this.totalBonusGrains}⭐)`;
      } else {
        this.dom.hudGrains.textContent = `${this.grainsCollected} / ${this.totalRequiredGrains}`;
      }

      if (this.keyItem) {
        this.dom.hudKeyPill.classList.remove("hidden");
        this.dom.hudKey.textContent = this.hasKey ? "Found!" : "Needed";
      } else {
        this.dom.hudKeyPill.classList.add("hidden");
      }

      const sec = Math.ceil(this.timeLeft);
      this.dom.hudTimer.textContent = `${sec}s`;
      this.dom.hudTimer.classList.toggle("urgent", sec <= 10);

      this.dom.hudScore.textContent = (this.totalRunScore + this.phaseScore).toLocaleString();

      if (this.player.attackCooldown <= 0) {
        this.dom.sweepStatus.textContent = "READY";
        this.dom.sweepStatus.classList.remove("cooling");
      } else {
        this.dom.sweepStatus.textContent = `${this.player.attackCooldown.toFixed(1)}s`;
        this.dom.sweepStatus.classList.add("cooling");
      }
    }

    _spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 115;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          radius: 2 + Math.random() * 3.5,
          color,
          life: 0.35 + Math.random() * 0.25
        });
      }
    }

    _addPopup(x, y, text, color) {
      this.popups.push({ x, y, text, color, life: 1.1 });
    }

    /**
     * Draw the complete 2D granary scene on Canvas.
     */
    _render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      // 1. Granary wooden floor planks
      ctx.fillStyle = this.roundDef ? this.roundDef.floorTint : "#c8863c";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.strokeStyle = "rgba(78, 42, 12, 0.18)";
      ctx.lineWidth = 2;
      for (let y = TILE; y < CANVAS_H; y += TILE) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_W, y);
        ctx.stroke();
      }
      for (let r = 0; r < ROWS; r++) {
        const offset = (r % 2) * 40;
        for (let x = offset; x < CANVAS_W; x += 80) {
          ctx.beginPath();
          ctx.moveTo(x, r * TILE);
          ctx.lineTo(x, (r + 1) * TILE);
          ctx.stroke();
        }
      }

      // Warm sunlight diagonal rays
      ctx.save();
      const grad = ctx.createLinearGradient(0, 0, CANVAS_W * 0.65, CANVAS_H * 0.65);
      grad.addColorStop(0, "rgba(255, 244, 190, 0.22)");
      grad.addColorStop(1, "rgba(255, 244, 190, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.restore();

      // 2. Exit Barn Door
      if (this.exitDoor) {
        this._drawExitDoor(ctx, this.exitDoor);
      }

      // 3. Static Floor Spike Traps
      for (const trap of this.staticTraps) {
        this._drawStaticTrap(ctx, trap);
      }

      // 4. Solid Obstacles (Crates, Barrels, Stones)
      for (const obs of this.solidObstacles) {
        this._drawObstacle(ctx, obs);
      }

      // 5. Golden Grains, Bonus Grains & Key
      for (const g of this.grains) {
        if (!g.collected) this._drawGrain(ctx, g);
      }
      for (const b of this.bonusGrains) {
        if (!b.collected) this._drawBonusGrain(ctx, b);
      }
      if (this.keyItem && !this.keyItem.collected) {
        this._drawKey(ctx, this.keyItem);
      }

      // 6. Enemies & Boss Projectiles
      for (const enemy of this.enemies) {
        enemy.draw(ctx);
      }
      for (const p of this.projectiles) {
        ctx.fillStyle = "#ff595e";
        ctx.strokeStyle = "#4c1d95";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 7. Player (Bobbin)
      if (this.player) {
        this.player.draw(ctx);
      }

      // 8. Particles
      for (const pt of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life * 2);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 9. Floating text popups
      ctx.save();
      ctx.font = "bold 14px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      for (const pop of this.popups) {
        ctx.globalAlpha = Math.min(1, pop.life * 1.4);
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#3a1d06";
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.restore();
    }

    _drawObstacle(ctx, obs) {
      const { x, y, w, h, kind } = obs;
      if (kind === "crate") {
        ctx.fillStyle = "#9c5c26";
        ctx.strokeStyle = "#4e2a0c";
        ctx.lineWidth = 2.5;
        ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
        ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

        ctx.fillStyle = "#b97336";
        ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
        ctx.strokeStyle = "#6e3d14";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 6);
        ctx.lineTo(x + w - 6, y + h - 6);
        ctx.moveTo(x + w - 6, y + 6);
        ctx.lineTo(x + 6, y + h - 6);
        ctx.stroke();
      } else if (kind === "barrel") {
        const cx = x + w / 2;
        const cy = y + h / 2;
        ctx.fillStyle = "#8a4b1c";
        ctx.strokeStyle = "#3f1f08";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "#4a5568";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#b9763c";
        ctx.beginPath();
        ctx.arc(cx, cy, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "stone") {
        ctx.fillStyle = "#7b8794";
        ctx.strokeStyle = "#323f4b";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#9aa5b1";
        ctx.beginPath();
        ctx.roundRect(x + 6, y + 6, w - 16, 10, 4);
        ctx.fill();
      }
    }

    _drawStaticTrap(ctx, trap) {
      const pulse = 0.75 + 0.25 * Math.sin(this.elapsedTime * 6);
      const { x, y, w, h, cx, cy } = trap;
      ctx.fillStyle = "#3e2723";
      ctx.beginPath();
      ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 6);
      ctx.fill();

      // 4 metallic spikes
      ctx.fillStyle = `rgba(226, 232, 240, ${pulse})`;
      ctx.strokeStyle = "#b91c1c";
      ctx.lineWidth = 1.5;
      const offsets = [[-7, -7], [7, -7], [-7, 7], [7, 7]];
      offsets.forEach(([ox, oy]) => {
        ctx.beginPath();
        ctx.moveTo(cx + ox, cy + oy - 6);
        ctx.lineTo(cx + ox - 4, cy + oy + 4);
        ctx.lineTo(cx + ox + 4, cy + oy + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    }

    _drawGrain(ctx, grain) {
      const bob = Math.sin(this.elapsedTime * 5 + grain.x * 0.05) * 2.5;
      ctx.save();
      ctx.translate(grain.x, grain.y + bob);

      // Soft golden glow
      ctx.fillStyle = "rgba(255, 224, 102, 0.35)";
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();

      // Wheat ear silhouette
      ctx.strokeStyle = "#8a5200";
      ctx.lineWidth = 2;
      ctx.fillStyle = "#ffd93d";
      for (const [ox, oy, rot] of [[-4, 2, -0.45], [4, 2, 0.45], [-4, -4, -0.45], [4, -4, 0.45], [0, -8, 0]]) {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    _drawBonusGrain(ctx, b) {
      const rot = this.elapsedTime * 2.5;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(rot);
      ctx.fillStyle = "#ffcf33";
      ctx.strokeStyle = "#9e4700";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5;
        const r = i % 2 === 0 ? 13 : 6;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawKey(ctx, keyItem) {
      const bob = Math.sin(this.elapsedTime * 4) * 3;
      ctx.save();
      ctx.translate(keyItem.x, keyItem.y + bob);
      ctx.fillStyle = "rgba(255, 217, 61, 0.35)";
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffd93d";
      ctx.strokeStyle = "#7c4718";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-5, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillRect(0, -2, 13, 4);
      ctx.strokeRect(0, -2, 13, 4);
      ctx.fillRect(8, 2, 3, 5);
      ctx.fillRect(3, 2, 3, 4);
      ctx.restore();
    }

    _drawExitDoor(ctx, door) {
      const { x, y, w, h, cx, cy } = door;
      ctx.save();
      if (this.doorUnlocked) {
        const pulse = 0.65 + 0.35 * Math.sin(this.elapsedTime * 6);
        ctx.fillStyle = `rgba(72, 187, 120, ${pulse * 0.45})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#2f855a";
        ctx.strokeStyle = "#f6e05e";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 3, w - 8, h - 6, 7);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fefcbf";
        ctx.font = "bold 10px Trebuchet MS, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("EXIT", cx, cy + 4);
      } else {
        ctx.fillStyle = "#7b461d";
        ctx.strokeStyle = "#3d200a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 3, w - 8, h - 6, 7);
        ctx.fill();
        ctx.stroke();

        // Padlock icon
        ctx.fillStyle = "#ecc94b";
        ctx.beginPath();
        ctx.roundRect(cx - 6, cy - 1, 12, 9, 2);
        ctx.fill();
        ctx.strokeStyle = "#ecc94b";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy - 3, 4, Math.PI, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    global.granaryGame = new GranaryGame();
  });
})(window);
