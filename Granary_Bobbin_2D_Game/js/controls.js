/**
 * controls.js
 * Handles keyboard input (Arrow Keys, WASD, Space, P, R, M)
 * and mobile on-screen touch D-pad + Sweep action button.
 */

(function (global) {
  class InputController {
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.keys = {
        up: false,
        down: false,
        left: false,
        right: false
      };
      this.touchDirs = {
        up: false,
        down: false,
        left: false,
        right: false
      };

      this._bindKeyboard();
      this._bindTouchControls();
    }

    /**
     * Attach keyboard listeners for movement, action, and shortcuts.
     */
    _bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        const code = e.code;

        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
          // Prevent browser scrolling while playing
          if (this.callbacks.isGameActive && this.callbacks.isGameActive()) {
            e.preventDefault();
          }
        }

        if (code === "ArrowUp" || code === "KeyW") this.keys.up = true;
        if (code === "ArrowDown" || code === "KeyS") this.keys.down = true;
        if (code === "ArrowLeft" || code === "KeyA") this.keys.left = true;
        if (code === "ArrowRight" || code === "KeyD") this.keys.right = true;

        if (code === "Space" && !e.repeat) {
          if (this.callbacks.onAction) this.callbacks.onAction();
        }
        if (code === "KeyP" && !e.repeat) {
          if (this.callbacks.onPauseToggle) this.callbacks.onPauseToggle();
        }
        if (code === "KeyR" && !e.repeat) {
          if (this.callbacks.onRestart) this.callbacks.onRestart();
        }
        if (code === "KeyM" && !e.repeat) {
          if (this.callbacks.onMuteToggle) this.callbacks.onMuteToggle();
        }
      });

      window.addEventListener("keyup", (e) => {
        const code = e.code;
        if (code === "ArrowUp" || code === "KeyW") this.keys.up = false;
        if (code === "ArrowDown" || code === "KeyS") this.keys.down = false;
        if (code === "ArrowLeft" || code === "KeyA") this.keys.left = false;
        if (code === "ArrowRight" || code === "KeyD") this.keys.right = false;
      });

      // Clear stuck keys when tab loses focus
      window.addEventListener("blur", () => this.reset());
    }

    /**
     * Attach pointer/touch events to the on-screen mobile D-pad and Sweep button.
     */
    _bindTouchControls() {
      const dpadButtons = document.querySelectorAll(".dpad-btn[data-dir]");
      dpadButtons.forEach((btn) => {
        const dir = btn.dataset.dir;
        const setDir = (active) => {
          this.touchDirs[dir] = active;
          btn.classList.toggle("active", active);
        };

        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          setDir(true);
        });
        btn.addEventListener("pointerup", (e) => {
          e.preventDefault();
          setDir(false);
        });
        btn.addEventListener("pointerleave", () => setDir(false));
        btn.addEventListener("pointercancel", () => setDir(false));
      });

      const actionBtn = document.getElementById("btn-touch-action");
      if (actionBtn) {
        actionBtn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          if (this.callbacks.onAction) this.callbacks.onAction();
        });
      }
    }

    /**
     * Returns a normalized 2D movement vector { dx, dy }.
     */
    getMovementVector() {
      let dx = 0;
      let dy = 0;

      if (this.keys.left || this.touchDirs.left) dx -= 1;
      if (this.keys.right || this.touchDirs.right) dx += 1;
      if (this.keys.up || this.touchDirs.up) dy -= 1;
      if (this.keys.down || this.touchDirs.down) dy += 1;

      if (dx !== 0 && dy !== 0) {
        const inv = 1 / Math.SQRT2;
        dx *= inv;
        dy *= inv;
      }

      return { dx, dy };
    }

    /**
     * Reset all movement inputs (useful on pause or screen transitions).
     */
    reset() {
      this.keys.up = this.keys.down = this.keys.left = this.keys.right = false;
      this.touchDirs.up = this.touchDirs.down = this.touchDirs.left = this.touchDirs.right = false;
      document.querySelectorAll(".dpad-btn.active").forEach((el) => el.classList.remove("active"));
    }
  }

  global.InputController = InputController;
})(window);
