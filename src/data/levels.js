import { CATS, getCatById } from './cats.js';

export const STAGES = [
  {
    id: 'living_room',
    name: 'Sala del Sillón',
    subtitle: 'Zona de rasguños prohibidos',
    accent: '#4cc9f0'
  },
  {
    id: 'garden',
    name: 'Jardín Soleado',
    subtitle: 'Rascadores entre flores',
    accent: '#52d681'
  },
  {
    id: 'rooftop',
    name: 'Azotea al Atardecer',
    subtitle: 'Duelo entre tejas y antenas',
    accent: '#ff8a3d'
  },
  {
    id: 'neon_alley',
    name: 'Callejón Neón',
    subtitle: 'Noche de luces y latas de atún',
    accent: '#b5179e'
  },
  {
    id: 'cardboard_throne',
    name: 'Trono de Cartón',
    subtitle: 'Fortaleza de cajas reales',
    accent: '#ffd166'
  },
  {
    id: 'monica_palace',
    name: 'Palacio Lunar',
    subtitle: 'Santuario de la Jefa Final',
    accent: '#ff4d6d'
  }
];

export const DIFFICULTIES = [
  { id: 'easy', label: 'Fácil' },
  { id: 'normal', label: 'Normal' },
  { id: 'hard', label: 'Difícil' }
];

const DIFFICULTY_PRESETS = {
  easy: {
    id: 'easy',
    label: 'Fácil',
    damageMultiplier: 0.75,
    bossHpBonus: 0,
    free: {
      thinkMin: 0.85,
      thinkMax: 1.35,
      attackCooldownMin: 0.9,
      attackCooldownMax: 1.35,
      blockChance: 0.1,
      projReactChance: 0.15,
      aggroChance: 0.45,
      lightRatio: 0.85,
      specialChance: 0.18,
      specialCooldown: 4.5,
      approachChance: 0.54,
      jumpChance: 0.04,
      blockDurationMin: 0.18,
      blockDurationMax: 0.28
    },
    tournamentStart: {
      thinkMin: 1.08,
      thinkMax: 1.42,
      attackCooldownMin: 1.08,
      attackCooldownMax: 1.45,
      blockChance: 0.06,
      projReactChance: 0.1,
      aggroChance: 0.36,
      lightRatio: 0.9,
      specialChance: 0.1,
      specialCooldown: 5.5,
      approachChance: 0.48,
      jumpChance: 0.03,
      blockDurationMin: 0.16,
      blockDurationMax: 0.24
    },
    tournamentEnd: {
      thinkMin: 0.8,
      thinkMax: 1.12,
      attackCooldownMin: 0.8,
      attackCooldownMax: 1.15,
      blockChance: 0.13,
      projReactChance: 0.2,
      aggroChance: 0.55,
      lightRatio: 0.78,
      specialChance: 0.24,
      specialCooldown: 3.8,
      approachChance: 0.62,
      jumpChance: 0.05,
      blockDurationMin: 0.2,
      blockDurationMax: 0.3
    }
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    damageMultiplier: 1.0,
    bossHpBonus: 10,
    free: {
      thinkMin: 0.42,
      thinkMax: 0.68,
      attackCooldownMin: 0.48,
      attackCooldownMax: 0.72,
      blockChance: 0.25,
      projReactChance: 0.38,
      aggroChance: 0.65,
      lightRatio: 0.65,
      specialChance: 0.48,
      specialCooldown: 2.2,
      approachChance: 0.74,
      jumpChance: 0.11,
      blockDurationMin: 0.22,
      blockDurationMax: 0.34
    },
    tournamentStart: {
      thinkMin: 0.55,
      thinkMax: 0.76,
      attackCooldownMin: 0.58,
      attackCooldownMax: 0.82,
      blockChance: 0.17,
      projReactChance: 0.28,
      aggroChance: 0.52,
      lightRatio: 0.72,
      specialChance: 0.34,
      specialCooldown: 2.8,
      approachChance: 0.66,
      jumpChance: 0.08,
      blockDurationMin: 0.2,
      blockDurationMax: 0.3
    },
    tournamentEnd: {
      thinkMin: 0.38,
      thinkMax: 0.58,
      attackCooldownMin: 0.4,
      attackCooldownMax: 0.62,
      blockChance: 0.31,
      projReactChance: 0.46,
      aggroChance: 0.74,
      lightRatio: 0.58,
      specialChance: 0.6,
      specialCooldown: 1.8,
      approachChance: 0.8,
      jumpChance: 0.13,
      blockDurationMin: 0.24,
      blockDurationMax: 0.38
    }
  },
  hard: {
    id: 'hard',
    label: 'Difícil',
    damageMultiplier: 1.0,
    bossHpBonus: 15,
    free: {
      thinkMin: 0.14,
      thinkMax: 0.26,
      attackCooldownMin: 0.24,
      attackCooldownMax: 0.42,
      blockChance: 0.55,
      projReactChance: 0.75,
      aggroChance: 0.82,
      lightRatio: 0.56,
      specialChance: 0.82,
      specialCooldown: 0.9,
      approachChance: 0.88,
      jumpChance: 0.16,
      blockDurationMin: 0.24,
      blockDurationMax: 0.4
    },
    tournamentStart: {
      thinkMin: 0.24,
      thinkMax: 0.36,
      attackCooldownMin: 0.34,
      attackCooldownMax: 0.52,
      blockChance: 0.38,
      projReactChance: 0.58,
      aggroChance: 0.68,
      lightRatio: 0.64,
      specialChance: 0.62,
      specialCooldown: 1.45,
      approachChance: 0.78,
      jumpChance: 0.12,
      blockDurationMin: 0.22,
      blockDurationMax: 0.36
    },
    tournamentEnd: {
      thinkMin: 0.11,
      thinkMax: 0.22,
      attackCooldownMin: 0.19,
      attackCooldownMax: 0.34,
      blockChance: 0.65,
      projReactChance: 0.85,
      aggroChance: 0.9,
      lightRatio: 0.5,
      specialChance: 0.9,
      specialCooldown: 0.75,
      approachChance: 0.92,
      jumpChance: 0.18,
      blockDurationMin: 0.26,
      blockDurationMax: 0.42
    }
  }
};

function lerpProfile(start, end, t) {
  const out = {};
  for (const key of Object.keys(start)) {
    out[key] = Number((start[key] + (end[key] - start[key]) * t).toFixed(3));
  }
  return out;
}

export function resolveDifficultyConfig(difficultyId = 'easy', tournamentLevelIndex = null, totalLevels = 6) {
  const preset = DIFFICULTY_PRESETS[difficultyId] || DIFFICULTY_PRESETS.easy;
  let aiProfile = { ...preset.free };

  if (typeof tournamentLevelIndex === 'number' && tournamentLevelIndex >= 0) {
    const denom = Math.max(1, totalLevels - 1);
    const t = Math.max(0, Math.min(1, tournamentLevelIndex / denom));
    aiProfile = lerpProfile(preset.tournamentStart, preset.tournamentEnd, t);
  }

  return {
    id: preset.id,
    label: preset.label,
    damageMultiplier: preset.damageMultiplier,
    bossHpBonus: preset.bossHpBonus,
    aiProfile
  };
}

export function getStageById(id) {
  return STAGES.find((stage) => stage.id === id) || STAGES[0];
}

export const TOURNAMENT_LEVELS = [
  {
    levelNumber: 1,
    name: 'Nvl 1: Sala del Sillón',
    stageId: 'living_room',
    isBoss: false,
    tierRange: [4, 5],
    preferredIds: ['pelusa', 'croqueto', 'calcetin']
  },
  {
    levelNumber: 2,
    name: 'Nvl 2: Jardín Soleado',
    stageId: 'garden',
    isBoss: false,
    tierRange: [6, 7],
    preferredIds: ['michi_laser', 'felina', 'canela', 'pantera']
  },
  {
    levelNumber: 3,
    name: 'Nvl 3: Azotea al Atardecer',
    stageId: 'rooftop',
    isBoss: false,
    tierRange: [7, 8],
    preferredIds: ['chiquitin', 'chanclita', 'felina', 'taco']
  },
  {
    levelNumber: 4,
    name: 'Nvl 4: Callejón Neón',
    stageId: 'neon_alley',
    isBoss: false,
    tierRange: [8, 9],
    preferredIds: ['chanclita', 'chiquitin', 'don_bigotes', 'taco']
  },
  {
    levelNumber: 5,
    name: 'Semifinal: Trono de Cartón',
    stageId: 'cardboard_throne',
    isBoss: false,
    tierRange: [9, 9],
    preferredIds: ['simba', 'duquesa', 'tigreton', 'don_bigotes']
  },
  {
    levelNumber: 6,
    name: 'Final: Palacio Lunar',
    stageId: 'monica_palace',
    isBoss: true,
    tierRange: [10, 10],
    preferredIds: ['monica']
  }
];

function pickOpponentForLevel(level, playerCatId, usedIds) {
  // Never match the player against themselves in Tournament Mode
  const available = CATS.filter((cat) => cat.id !== playerCatId && !usedIds.has(cat.id));

  // First try preferred iconic picks for this stage
  for (const prefId of level.preferredIds) {
    const match = available.find((cat) => cat.id === prefId);
    if (match) return match;
  }

  // Otherwise pick closest rating inside tierRange, keeping Mónica reserved for Final if available
  const [minTier, maxTier] = level.tierRange;
  const nonFinalPool = available.filter((cat) => cat.id !== 'monica' && cat.id !== 'nube');
  const pool = nonFinalPool.length > 0 ? nonFinalPool : available;

  const inRange = pool.filter((cat) => cat.overall >= minTier && cat.overall <= maxTier);
  if (inRange.length > 0) return inRange[0];

  const target = (minTier + maxTier) * 0.5;
  return [...pool].sort((a, b) => Math.abs(a.overall - target) - Math.abs(b.overall - target))[0];
}

/**
 * Builds the 6-level escalating tournament ladder for the chosen player cat.
 * Closes against Mónica (10/10 Final Boss), or El Emperador Nube (10/10) if player chose Mónica.
 */
export function buildTournamentLadder(playerCatId) {
  const usedIds = new Set([playerCatId]);
  const bossCat = playerCatId === 'monica' ? getCatById('nube') : getCatById('monica');
  usedIds.add(bossCat.id);

  return TOURNAMENT_LEVELS.map((level, index) => {
    if (index === TOURNAMENT_LEVELS.length - 1) {
      return {
        ...level,
        name: playerCatId === 'monica' ? 'Final: Duelo 10/10' : level.name,
        opponentId: bossCat.id,
        opponentName: bossCat.name,
        opponentOverall: bossCat.overall,
        isAltPalette: false
      };
    }

    const chosen = pickOpponentForLevel(level, playerCatId, usedIds) || getCatById('felina');
    usedIds.add(chosen.id);

    return {
      ...level,
      opponentId: chosen.id,
      opponentName: chosen.name,
      opponentOverall: chosen.overall,
      isAltPalette: false
    };
  });
}
