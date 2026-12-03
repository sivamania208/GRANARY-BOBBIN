/**
 * enemies.js
 * Defines all animated granary pests, moving saw traps, and the Phase 20 Final Boss (King Weevil).
 * Supports patrol paths, bouncing flyers, intelligent player-chasing stalkers,
 * moving traps, and boss charge + shockwave projectiles.
 */

(function (global) {
  let nextEnemyUid = 1;

  class Enemy {
    constructor(config) {
      this.id = nextEnemyUid++;
      this.type = config.type || "rat"; // 'rat' | 'crow' | 'stalker' | 'movingTrap' | 'boss'
      this.x = config.x;
      this.y = config.y;
      this.startX = config.x;
      this.startY = config.y;

      this.radius = this.type === "boss" ? 24 : this.type === "movingTrap" ? 15 : 13;
      this.speed = config.speed || (this.type === "crow" ? 125 : this.type === "stalker" ? 115 : 95);

      // Waypoint patrol (used by rat, crow, movingTrap)
      this.waypoints = config.waypoints || null;
      this.waypointIndex = 1;

      // Velocity for free bounce / stalker steering
      this.vx = config.vx !== undefined ? config.vx : this.speed;
      this.vy = config.vy !== undefined ? config.vy : 0;

      // Stun state (from Bobbin's Spacebar Broom Sweep)
      this.stunTimer = 0;
      this.animTime = Math.random() * 10;

      // Boss-specific state (Phase 20 King Weevil)
      this.hp = this.type === "boss" ? (config.hp || 5) : 1;
      this.maxHp = this.hp;
      this.defeated = false;
      this.bossState = "chase"; // 'chase' | 'telegraph' | 'charge'
      this.bossStateTimer = 2.8;
      this.chargeVx = 0;
      this.chargeVy = 0;
      this.projectileTimer = 2.6;
    }

    /**
     * Check if enemy can be stunned or damaged by Broom Sweep.
     */
    isStunnable() {
      return this.type !== "movingTrap";
    }

    /**
     * Apply Broom Sweep hit: regular enemies get stunned and knocked back; Boss takes 1 HP damage!
     * Returns 'boss_hit', 'boss_defeated', or 'stunned'.
     */
    hitBySweep(playerX, playerY) {
      if (!this.isStunnable() || this.defeated) return null;

      const dx = this.x - playerX;
      const dy = this.y - playerY;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;

      if (this.type === "boss") {
        this.hp = Math.max(0, this.hp - 1);
        this.stunTimer = 0.85;
        this.x += nx * 16;
        this.y += ny * 16;
        if (this.hp <= 0) {
          this.defeated = true;
          return "boss_defeated";
        }
        return "boss_hit";
      }

      this.stunTimer = 2.6;
      this.x += nx * 14;
      this.y += ny * 14;
      return "stunned";
    }

    /**
     * Update enemy movement, AI, traps, and boss attacks.
     */
    update(dt, player, solidObstacles, bounds, spawnProjectile) {
      if (this.defeated) return;
      this.animTime += dt;

      if (this.stunTimer > 0) {
        this.stunTimer = Math.max(0, this.stunTimer - dt);
        return;
      }

      if (this.type === "movingTrap") {
        this._updateWaypoints(dt);
        return;
      }

      if (this.type === "boss") {
        this._updateBoss(dt, player, solidObstacles, bounds, spawnProjectile);
        return;
      }

      if (this.type === "stalker") {
        this._updateStalker(dt, player, solidObstacles, bounds);
        return;
      }

      if (this.waypoints && this.waypoints.length >= 2) {
        this._updateWaypoints(dt);
      } else {
        this._updateBounce(dt, solidObstacles, bounds);
      }
    }

    _updateWaypoints(dt) {
      if (!this.waypoints || this.waypoints.length < 2) return;
      const target = this.waypoints[this.waypointIndex];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= this.speed * dt + 1.5) {
        this.x = target.x;
        this.y = target.y;
        this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
      } else {
        this.vx = (dx / dist) * this.speed;
        this.vy = (dy / dist) * this.speed;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
      }
    }

    _updateBounce(dt, solidObstacles, bounds) {
      const margin = this.radius + 6;
      const stepX = this.vx * dt;
      const stepY = this.vy * dt;

      this.x += stepX;
      if (this.x < margin || this.x > bounds.width - margin || this._hitsSolid(solidObstacles)) {
        this.x -= stepX;
        this.vx = -this.vx;
      }

      this.y += stepY;
      if (this.y < margin || this.y > bounds.height - margin || this._hitsSolid(solidObstacles)) {
        this.y -= stepY;
        this.vy = -this.vy;
      }
    }

    _updateStalker(dt, player, solidObstacles, bounds) {
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy);

      // Actively chase Bobbin when within 260px, otherwise patrol/bounce
      if (dist < 260 && dist > 1) {
        const chaseSpeed = this.speed * 1.08;
        this.vx = (dx / dist) * chaseSpeed;
        this.vy = (dy / dist) * chaseSpeed;
      } else if (Math.hypot(this.vx, this.vy) < 10) {
        this.vx = this.speed;
        this.vy = 0;
      }

      const margin = this.radius + 6;
      const stepX = this.vx * dt;
      const stepY = this.vy * dt;

      this.x += stepX;
      if (this.x < margin || this.x > bounds.width - margin || this._hitsSolid(solidObstacles)) {
        this.x -= stepX;
        if (dist >= 260) this.vx = -this.vx;
      }

      this.y += stepY;
      if (this.y < margin || this.y > bounds.height - margin || this._hitsSolid(solidObstacles)) {
        this.y -= stepY;
        if (dist >= 260) this.vy = -this.vy;
      }
    }

    _updateBoss(dt, player, solidObstacles, bounds, spawnProjectile) {
      this.bossStateTimer -= dt;
      this.projectileTimer -= dt;

      // Periodically fire acorn shockwave balls toward Bobbin
      if (this.projectileTimer <= 0 && spawnProjectile) {
        this.projectileTimer = 2.4;
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.hypot(dx, dy) || 1;
        spawnProjectile({
          x: this.x,
          y: this.y,
          vx: (dx / dist) * 210,
          vy: (dy / dist) * 210,
          radius: 7,
          life: 3.5
        });
      }

      if (this.bossState === "chase") {
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.hypot(dx, dy) || 1;
        this.vx = (dx / dist) * this.speed;
        this.vy = (dy / dist) * this.speed;
        this._moveWithSlide(this.vx * dt, this.vy * dt, solidObstacles, bounds);

        if (this.bossStateTimer <= 0) {
          this.bossState = "telegraph";
          this.bossStateTimer = 0.65;
          this.chargeVx = (dx / dist) * 320;
          this.chargeVy = (dy / dist) * 320;
        }
      } else if (this.bossState === "telegraph") {
        // Boss pauses and glows red before charging
        if (this.bossStateTimer <= 0) {
          this.bossState = "charge";
          this.bossStateTimer = 0.75;
        }
      } else if (this.bossState === "charge") {
        this._moveWithSlide(this.chargeVx * dt, this.chargeVy * dt, solidObstacles, bounds);
        if (this.bossStateTimer <= 0) {
          this.bossState = "chase";
          this.bossStateTimer = 2.5;
        }
      }
    }

    _moveWithSlide(stepX, stepY, solidObstacles, bounds) {
      const margin = this.radius + 8;
      this.x += stepX;
      this.x = Math.max(margin, Math.min(bounds.width - margin, this.x));
      if (this._hitsSolid(solidObstacles)) this.x -= stepX;

      this.y += stepY;
      this.y = Math.max(margin, Math.min(bounds.height - margin, this.y));
      if (this._hitsSolid(solidObstacles)) this.y -= stepY;
    }

    _hitsSolid(solidObstacles) {
      for (const obs of solidObstacles) {
        if (global.circleRectCollide(this.x, this.y, this.radius, obs)) return true;
      }
      return false;
    }

    /**
     * Render enemy sprite onto the 2D Canvas.
     */
    draw(ctx) {
      if (this.defeated) return;
      ctx.save();

      if (this.type === "movingTrap") {
        this._drawMovingSaw(ctx);
        ctx.restore();
        return;
      }

      // Shadow
      ctx.fillStyle = "rgba(35, 18, 5, 0.28)";
      ctx.beginPath();
      ctx.ellipse(this.x, this.y + this.radius - 1, this.radius * 0.9, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (this.type === "rat") {
        this._drawRat(ctx);
      } else if (this.type === "crow") {
        this._drawCrow(ctx);
      } else if (this.type === "stalker") {
        this._drawStalker(ctx);
      } else if (this.type === "boss") {
        this._drawBoss(ctx);
      }

      // Orbiting dizzy stars when stunned
      if (this.stunTimer > 0) {
        for (let i = 0; i < 3; i++) {
          const angle = this.animTime * 6 + (i * Math.PI * 2) / 3;
          const sx = this.x + Math.cos(angle) * 14;
          const sy = this.y - this.radius - 6 + Math.sin(angle) * 4;
          ctx.fillStyle = "#ffe033";
          ctx.strokeStyle = "#8a5a00";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    _drawRat(ctx) {
      const wobble = Math.sin(this.animTime * 12) * 1.5;
      // Tail
      ctx.strokeStyle = "#e08e8e";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      const tailDir = this.vx >= 0 ? -1 : 1;
      ctx.moveTo(this.x + tailDir * 10, this.y + 4);
      ctx.quadraticCurveTo(this.x + tailDir * 20, this.y - 4 + wobble, this.x + tailDir * 24, this.y + 4);
      ctx.stroke();

      // Ears
      ctx.fillStyle = "#8a7b79";
      ctx.strokeStyle = "#3c2f2f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x - 7, this.y - 9, 5, 0, Math.PI * 2);
      ctx.arc(this.x + 7, this.y - 9, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Body
      ctx.fillStyle = this.stunTimer > 0 ? "#a99fa8" : "#6f6260";
      ctx.beginPath();
      ctx.ellipse(this.x, this.y + wobble * 0.4, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing red eyes
      ctx.fillStyle = "#ff4444";
      ctx.beginPath();
      ctx.arc(this.x - 4, this.y - 2 + wobble * 0.4, 2, 0, Math.PI * 2);
      ctx.arc(this.x + 4, this.y - 2 + wobble * 0.4, 2, 0, Math.PI * 2);
      ctx.fill();

      // Pink nose
      ctx.fillStyle = "#f79c9c";
      ctx.beginPath();
      ctx.arc(this.x, this.y + 3 + wobble * 0.4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawCrow(ctx) {
      const flap = Math.sin(this.animTime * 16) * 6;
      // Wings
      ctx.fillStyle = "#2d3748";
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.x - 6, this.y);
      ctx.lineTo(this.x - 20, this.y - 8 + flap);
      ctx.lineTo(this.x - 10, this.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(this.x + 6, this.y);
      ctx.lineTo(this.x + 20, this.y - 8 + flap);
      ctx.lineTo(this.x + 10, this.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Body
      ctx.fillStyle = this.stunTimer > 0 ? "#4a5568" : "#1f2937";
      ctx.beginPath();
      ctx.arc(this.x, this.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Yellow beak + eyes
      ctx.fillStyle = "#f6ad55";
      ctx.beginPath();
      ctx.moveTo(this.x - 3, this.y + 2);
      ctx.lineTo(this.x + 3, this.y + 2);
      ctx.lineTo(this.x, this.y + 8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(this.x - 4, this.y - 3, 2, 0, Math.PI * 2);
      ctx.arc(this.x + 4, this.y - 3, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawStalker(ctx) {
      const pulse = Math.sin(this.animTime * 10) * 1.5;
      ctx.fillStyle = this.stunTimer > 0 ? "#805ad5" : "#4c1d95";
      ctx.strokeStyle = "#1e0b3b";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 13 + pulse * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Horns
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.moveTo(this.x - 9, this.y - 8);
      ctx.lineTo(this.x - 14, this.y - 17);
      ctx.lineTo(this.x - 3, this.y - 11);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(this.x + 9, this.y - 8);
      ctx.lineTo(this.x + 14, this.y - 17);
      ctx.lineTo(this.x + 3, this.y - 11);
      ctx.fill();

      // Glowing yellow eyes
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(this.x - 4.5, this.y - 2, 2.8, 0, Math.PI * 2);
      ctx.arc(this.x + 4.5, this.y - 2, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawMovingSaw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.animTime * 9);
      const teeth = 8;
      ctx.fillStyle = "#cbd5e1";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const angle = (i * Math.PI) / teeth;
        const r = i % 2 === 0 ? 16 : 10;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e53e3e";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawBoss(ctx) {
      const telegraph = this.bossState === "telegraph";
      const charge = this.bossState === "charge";

      // Telegraph danger aura
      if (telegraph || charge) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, 32, 0, Math.PI * 2);
        ctx.fillStyle = telegraph ? "rgba(255, 59, 59, 0.35)" : "rgba(255, 140, 0, 0.35)";
        ctx.fill();
      }

      // Boss shell
      ctx.fillStyle = telegraph ? "#c53030" : "#5b21b6";
      ctx.strokeStyle = "#220a45";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Golden Crown
      ctx.fillStyle = "#ffd93d";
      ctx.strokeStyle = "#8a5200";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.x - 14, this.y - 18);
      ctx.lineTo(this.x - 10, this.y - 31);
      ctx.lineTo(this.x - 3, this.y - 22);
      ctx.lineTo(this.x, this.y - 34);
      ctx.lineTo(this.x + 3, this.y - 22);
      ctx.lineTo(this.x + 10, this.y - 31);
      ctx.lineTo(this.x + 14, this.y - 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Fierce eyes
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(this.x - 8, this.y - 3, 4.5, 0, Math.PI * 2);
      ctx.arc(this.x + 8, this.y - 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(this.x - 7.5, this.y - 3, 2, 0, Math.PI * 2);
      ctx.arc(this.x + 7.5, this.y - 3, 2, 0, Math.PI * 2);
      ctx.fill();

      // Angry brow
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(this.x - 13, this.y - 10);
      ctx.lineTo(this.x - 4, this.y - 6);
      ctx.moveTo(this.x + 13, this.y - 10);
      ctx.lineTo(this.x + 4, this.y - 6);
      ctx.stroke();
    }
  }

  global.Enemy = Enemy;
})(window);
