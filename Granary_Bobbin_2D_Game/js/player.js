/**
 * player.js
 * Represents Bobbin, the cartoon granary hero.
 * Handles smooth movement, wall/obstacle sliding collision, lives, invulnerability frames,
 * Spacebar Broom Sweep special attack, and cartoon canvas rendering.
 */

(function (global) {
  function circleRectCollide(cx, cy, r, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  class Player {
    constructor(x, y) {
      this.spawnX = x;
      this.spawnY = y;
      this.x = x;
      this.y = y;
      this.radius = 13;
      this.speed = 195;

      this.lives = 3;
      this.maxLives = 3;

      this.invulnTimer = 0;
      this.hurtFlash = 0;

      // Spacebar Broom Sweep action
      this.attackTimer = 0;
      this.attackDuration = 0.28;
      this.attackCooldown = 0;
      this.attackCooldownMax = 1.1;
      this.attackRadius = 64;
      this.hitIdsThisSwing = new Set();

      this.facingX = 1;
      this.facingY = 0;
      this.walkPhase = 0;
      this.isMoving = false;
    }

    /**
     * Trigger Bobbin's Broom Sweep special attack if cooldown has elapsed.
     * Returns true if the sweep started.
     */
    triggerAttack() {
      if (this.attackCooldown > 0) return false;
      this.attackTimer = this.attackDuration;
      this.attackCooldown = this.attackCooldownMax;
      this.hitIdsThisSwing.clear();
      return true;
    }

    /**
     * Inflict 1 life of damage unless Bobbin is currently invulnerable.
     * Returns true if damage was applied.
     */
    takeDamage() {
      if (this.invulnTimer > 0) return false;
      this.lives = Math.max(0, this.lives - 1);
      this.invulnTimer = 1.6;
      this.hurtFlash = 0.45;
      return true;
    }

    /**
     * Update movement, timers, and resolve obstacle collisions smoothly.
     */
    update(dt, inputVector, solidObstacles, bounds) {
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt);
      if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - dt);
      if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);

      const { dx, dy } = inputVector;
      this.isMoving = dx !== 0 || dy !== 0;

      if (this.isMoving) {
        this.facingX = dx;
        this.facingY = dy;
        this.walkPhase += dt * 13;
      }

      const margin = this.radius + 6;
      const moveX = dx * this.speed * dt;
      const moveY = dy * this.speed * dt;

      // Move X and resolve solid obstacles
      this.x += moveX;
      this.x = Math.max(margin, Math.min(bounds.width - margin, this.x));
      for (const obs of solidObstacles) {
        if (circleRectCollide(this.x, this.y, this.radius, obs)) {
          this.x -= moveX;
          break;
        }
      }

      // Move Y and resolve solid obstacles
      this.y += moveY;
      this.y = Math.max(margin, Math.min(bounds.height - margin, this.y));
      for (const obs of solidObstacles) {
        if (circleRectCollide(this.x, this.y, this.radius, obs)) {
          this.y -= moveY;
          break;
        }
      }
    }

    /**
     * Draw cartoon Bobbin onto the 2D Canvas.
     */
    draw(ctx) {
      ctx.save();

      // Blink during invulnerability frames
      if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Draw Broom Sweep shockwave ring when attacking
      if (this.attackTimer > 0) {
        const progress = 1 - this.attackTimer / this.attackDuration;
        const ringRadius = 22 + progress * (this.attackRadius - 18);
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.x, this.y, ringRadius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 224, 102, ${0.32 * (1 - progress)})`;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = `rgba(255, 183, 3, ${0.9 * (1 - progress)})`;
        ctx.stroke();

        // Spinning sweep arc
        const spinAngle = progress * Math.PI * 2.5;
        ctx.beginPath();
        ctx.arc(this.x, this.y, ringRadius - 4, spinAngle, spinAngle + Math.PI * 1.1);
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.strokeStyle = "#fff8d6";
        ctx.stroke();
        ctx.restore();
      }

      const bob = this.isMoving ? Math.abs(Math.sin(this.walkPhase)) * 3 : 0;

      // Ground shadow
      ctx.fillStyle = "rgba(45, 22, 5, 0.28)";
      ctx.beginPath();
      ctx.ellipse(this.x, this.y + 13, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animated boots
      const footOffset = this.isMoving ? Math.sin(this.walkPhase) * 3.5 : 0;
      ctx.fillStyle = "#5c3317";
      ctx.beginPath();
      ctx.arc(this.x - 5, this.y + 11 + footOffset, 4, 0, Math.PI * 2);
      ctx.arc(this.x + 5, this.y + 11 - footOffset, 4, 0, Math.PI * 2);
      ctx.fill();

      // Body (blue farmer overalls)
      ctx.fillStyle = this.hurtFlash > 0 ? "#ff6b6b" : "#3a7bd5";
      ctx.strokeStyle = "#203b66";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(this.x - 9, this.y - 2 - bob, 18, 13, 5);
      ctx.fill();
      ctx.stroke();

      // Overall buttons
      ctx.fillStyle = "#ffd94a";
      ctx.beginPath();
      ctx.arc(this.x - 4, this.y + 2 - bob, 1.5, 0, Math.PI * 2);
      ctx.arc(this.x + 4, this.y + 2 - bob, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Broom held by Bobbin (rotates during sweep)
      ctx.save();
      ctx.translate(this.x, this.y + 2 - bob);
      const sweepRot = this.attackTimer > 0
        ? (1 - this.attackTimer / this.attackDuration) * Math.PI * 4
        : (this.facingX < 0 ? -0.35 : 0.35);
      ctx.rotate(sweepRot);
      ctx.strokeStyle = "#7c4718";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(6, -6);
      ctx.lineTo(17, 10);
      ctx.stroke();
      ctx.fillStyle = "#f2b830";
      ctx.strokeStyle = "#6b3e12";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(14, 7);
      ctx.lineTo(22, 9);
      ctx.lineTo(20, 16);
      ctx.lineTo(12, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Head
      ctx.fillStyle = "#ffdfba";
      ctx.strokeStyle = "#6b3e12";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(this.x, this.y - 8 - bob, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rosy cheeks
      ctx.fillStyle = "rgba(255, 130, 130, 0.65)";
      ctx.beginPath();
      ctx.arc(this.x - 5.5, this.y - 6 - bob, 2.2, 0, Math.PI * 2);
      ctx.arc(this.x + 5.5, this.y - 6 - bob, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Eyes looking slightly in movement direction
      const lookX = Math.max(-1.6, Math.min(1.6, this.facingX * 1.5));
      const lookY = Math.max(-1.2, Math.min(1.2, this.facingY * 1.2));
      ctx.fillStyle = "#2b1b12";
      ctx.beginPath();
      ctx.arc(this.x - 3.2 + lookX, this.y - 8.5 - bob + lookY, 1.7, 0, Math.PI * 2);
      ctx.arc(this.x + 3.2 + lookX, this.y - 8.5 - bob + lookY, 1.7, 0, Math.PI * 2);
      ctx.fill();

      // Straw Hat
      ctx.fillStyle = "#f5c242";
      ctx.strokeStyle = "#6b3e12";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(this.x, this.y - 14.5 - bob, 14, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffd966";
      ctx.beginPath();
      ctx.arc(this.x, this.y - 15 - bob, 7.5, Math.PI, 0);
      ctx.fill();
      ctx.stroke();

      // Red hat ribbon
      ctx.strokeStyle = "#d9483b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(this.x - 7, this.y - 15.2 - bob);
      ctx.lineTo(this.x + 7, this.y - 15.2 - bob);
      ctx.stroke();

      ctx.restore();
    }
  }

  global.Player = Player;
  global.circleRectCollide = circleRectCollide;
})(window);
