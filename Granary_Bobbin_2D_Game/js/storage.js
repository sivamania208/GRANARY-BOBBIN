/**
 * storage.js
 * Manages saving and loading player progress using browser Local Storage.
 * Stores unlocked phase count (1–20), highest score, per-phase stars/scores, and mute preference.
 */

(function (global) {
  const STORAGE_KEY = "granary_bobbin_save_v1";

  const DEFAULT_SAVE = {
    unlockedPhase: 1,
    highScore: 0,
    muted: false,
    phaseStars: {},
    phaseScores: {}
  };

  const StorageManager = {
    /**
     * Load progress safely from Local Storage.
     * Falls back to default save data if storage is empty or unavailable.
     */
    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          return { ...DEFAULT_SAVE, phaseStars: {}, phaseScores: {} };
        }
        const parsed = JSON.parse(raw);
        return {
          unlockedPhase: Math.min(20, Math.max(1, Number(parsed.unlockedPhase) || 1)),
          highScore: Math.max(0, Number(parsed.highScore) || 0),
          muted: Boolean(parsed.muted),
          phaseStars: parsed.phaseStars && typeof parsed.phaseStars === "object" ? parsed.phaseStars : {},
          phaseScores: parsed.phaseScores && typeof parsed.phaseScores === "object" ? parsed.phaseScores : {}
        };
      } catch (err) {
        console.warn("Local Storage unavailable, using session defaults:", err);
        return { ...DEFAULT_SAVE, phaseStars: {}, phaseScores: {} };
      }
    },

    /**
     * Save the full progress object to Local Storage.
     */
    save(data) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (err) {
        console.warn("Could not write to Local Storage:", err);
      }
    },

    /**
     * Record a cleared phase, update stars, unlock the next phase, and update high score.
     */
    recordPhaseClear(phaseNumber, phaseTotalScore, totalRunScore, stars) {
      const data = this.load();
      if (phaseNumber < 20) {
        data.unlockedPhase = Math.max(data.unlockedPhase, phaseNumber + 1);
      } else {
        data.unlockedPhase = 20;
      }

      const key = String(phaseNumber);
      data.phaseStars[key] = Math.max(data.phaseStars[key] || 0, stars);
      data.phaseScores[key] = Math.max(data.phaseScores[key] || 0, phaseTotalScore);
      data.highScore = Math.max(data.highScore, totalRunScore, phaseTotalScore);

      this.save(data);
      return data;
    },

    /**
     * Update only the highest score if a new record is achieved.
     */
    updateHighScore(score) {
      const data = this.load();
      if (score > data.highScore) {
        data.highScore = score;
        this.save(data);
      }
      return data;
    },

    /**
     * Persist mute setting.
     */
    setMuted(muted) {
      const data = this.load();
      data.muted = Boolean(muted);
      this.save(data);
      return data;
    },

    /**
     * Reset all saved progress back to Phase 1.
     */
    reset() {
      const fresh = { ...DEFAULT_SAVE, phaseStars: {}, phaseScores: {} };
      this.save(fresh);
      return fresh;
    }
  };

  global.GranaryStorage = StorageManager;
})(window);
