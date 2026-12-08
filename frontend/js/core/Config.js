/**
 * Config — Centralised thresholds and settings.
 */
const Config = {
  // Pedagogical budgets
  maxAdditiveTerms: 8,         // Category A threshold
  maxContractionRank: 22,      // Max open wires on any intermediate tensor (2^22 entries ≈ 64 MB)

  // Sync
  debounceMs: 500,             // Debounce delay before auto-sync

  // Verification
  numericTolerance: 1e-9,      // Tolerance for matrix comparison
};

export default Config;
