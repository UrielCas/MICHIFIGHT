import { PET_SAVE_KEY, PET_CATS, getPetFoodById, xpRequiredForLevel } from '../data/petConfig.js';

function clamp(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

function defaultCatNeeds() {
  return {
    hunger: 76,
    happiness: 78,
    energy: 84,
    sleeping: false
  };
}

function createInitialState() {
  const cats = {};
  for (const entry of PET_CATS) {
    cats[entry.id] = defaultCatNeeds();
  }
  return {
    version: 1,
    level: 1,
    xp: 0,
    coins: 35,
    activeCatId: 'simba',
    unlockedIds: ['simba'],
    bedMess: 22,
    poops: [{ id: 1, x: 255, y: 444 }],
    nextPoopId: 2,
    poopSpawnTimer: 16,
    happyBonusTimer: 12,
    cats
  };
}

function getStorage(storage) {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Pure simulation & persistence manager for Mi Michi mode.
 */
export class PetStateManager {
  constructor(storage = null) {
    this.storage = getStorage(storage);
    this.petCooldown = 0;
    this.state = this.load();
  }

  load() {
    const base = createInitialState();
    if (!this.storage) return base;

    try {
      const raw = this.storage.getItem(PET_SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;

      const level = Math.max(1, Math.floor(Number(parsed.level) || 1));
      const xp = Math.max(0, Math.floor(Number(parsed.xp) || 0));
      const coins = Math.max(0, Math.floor(Number(parsed.coins) || 0));

      const unlockedSet = new Set(['simba']);
      for (const entry of PET_CATS) {
        if (level >= entry.unlockLevel || (Array.isArray(parsed.unlockedIds) && parsed.unlockedIds.includes(entry.id) && level >= entry.unlockLevel)) {
          unlockedSet.add(entry.id);
        }
      }

      const activeCatId = unlockedSet.has(parsed.activeCatId) ? parsed.activeCatId : 'simba';
      const cats = {};
      for (const entry of PET_CATS) {
        const savedCat = parsed.cats?.[entry.id] || {};
        cats[entry.id] = {
          hunger: clamp(savedCat.hunger ?? 76, 0, 100),
          happiness: clamp(savedCat.happiness ?? 78, 0, 100),
          energy: clamp(savedCat.energy ?? 84, 0, 100),
          sleeping: Boolean(savedCat.sleeping)
        };
      }

      const poops = Array.isArray(parsed.poops)
        ? parsed.poops
            .slice(0, 4)
            .map((p, idx) => ({
              id: Number(p.id) || idx + 1,
              x: clamp(p.x ?? 260, 160, 560),
              y: clamp(p.y ?? 444, 434, 468)
            }))
        : base.poops;

      const maxPoopId = poops.reduce((acc, p) => Math.max(acc, p.id), 0);

      return {
        version: 1,
        level,
        xp,
        coins,
        activeCatId,
        unlockedIds: PET_CATS.filter((c) => unlockedSet.has(c.id)).map((c) => c.id),
        bedMess: clamp(parsed.bedMess ?? 0, 0, 100),
        poops,
        nextPoopId: Math.max(maxPoopId + 1, Number(parsed.nextPoopId) || 2),
        poopSpawnTimer: clamp(parsed.poopSpawnTimer ?? 18, 2, 40),
        happyBonusTimer: clamp(parsed.happyBonusTimer ?? 12, 1, 20),
        cats
      };
    } catch {
      return base;
    }
  }

  save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(PET_SAVE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage errors
    }
  }

  getActiveCatId() {
    return this.state.activeCatId;
  }

  getActiveNeeds() {
    return this.state.cats[this.state.activeCatId];
  }

  isUnlocked(catId) {
    return this.state.unlockedIds.includes(catId);
  }

  getCleanliness() {
    const score = 100 - this.state.bedMess * 0.65 - this.state.poops.length * 14;
    return Math.round(clamp(score, 0, 100));
  }

  getXpProgress() {
    const required = xpRequiredForLevel(this.state.level);
    return {
      level: this.state.level,
      xp: this.state.xp,
      required,
      pct: Math.min(100, Math.round((this.state.xp / required) * 100))
    };
  }

  selectCat(catId) {
    if (!this.isUnlocked(catId)) {
      return { ok: false, reason: 'locked' };
    }
    this.state.activeCatId = catId;
    this.save();
    return { ok: true, activeCatId: catId };
  }

  addXp(amount) {
    const gain = Math.max(0, Math.round(amount));
    if (gain <= 0) {
      return { xpGained: 0, leveledUp: false, newlyUnlocked: [] };
    }

    this.state.xp += gain;
    let leveledUp = false;
    const newlyUnlocked = [];

    while (this.state.xp >= xpRequiredForLevel(this.state.level)) {
      this.state.xp -= xpRequiredForLevel(this.state.level);
      this.state.level += 1;
      leveledUp = true;

      for (const entry of PET_CATS) {
        if (this.state.level >= entry.unlockLevel && !this.state.unlockedIds.includes(entry.id)) {
          this.state.unlockedIds.push(entry.id);
          newlyUnlocked.push(entry);
        }
      }
    }

    return { xpGained: gain, leveledUp, newlyUnlocked };
  }

  feed(foodId) {
    const food = getPetFoodById(foodId);
    if (!food) return { ok: false, reason: 'unknown_food' };
    if (this.state.coins < food.price) {
      return { ok: false, reason: 'no_coins', required: food.price };
    }

    const needs = this.getActiveNeeds();
    this.state.coins -= food.price;
    needs.sleeping = false;
    needs.hunger = clamp(needs.hunger + food.hunger, 0, 100);
    needs.happiness = clamp(needs.happiness + food.happiness, 0, 100);
    this.state.poopSpawnTimer = Math.max(3, this.state.poopSpawnTimer - 5);

    const xpRes = this.addXp(food.xp);
    this.save();
    return {
      ok: true,
      food,
      coinsGained: -food.price,
      ...xpRes
    };
  }

  pet() {
    if (this.petCooldown > 0) {
      return { ok: false, reason: 'cooldown' };
    }
    this.petCooldown = 0.45;

    const needs = this.getActiveNeeds();
    if (needs.sleeping) {
      needs.happiness = clamp(needs.happiness + 3, 0, 100);
      const xpRes = this.addXp(2);
      this.save();
      return { ok: true, sleeping: true, coinsGained: 0, ...xpRes };
    }

    needs.happiness = clamp(needs.happiness + 8, 0, 100);
    this.state.coins += 2;
    const xpRes = this.addXp(5);
    this.save();
    return {
      ok: true,
      sleeping: false,
      coinsGained: 2,
      ...xpRes
    };
  }

  toggleSleep() {
    const needs = this.getActiveNeeds();
    needs.sleeping = !needs.sleeping;
    this.save();
    return { ok: true, sleeping: needs.sleeping };
  }

  cleanPoop(poopId) {
    const idx = this.state.poops.findIndex((p) => p.id === poopId);
    if (idx === -1) return { ok: false, reason: 'not_found' };

    const [removed] = this.state.poops.splice(idx, 1);
    const needs = this.getActiveNeeds();
    needs.happiness = clamp(needs.happiness + 4, 0, 100);

    const coinsGained = 12;
    this.state.coins += coinsGained;
    const xpRes = this.addXp(14);
    this.save();

    return {
      ok: true,
      poop: removed,
      coinsGained,
      ...xpRes
    };
  }

  cleanBed() {
    if (this.state.bedMess <= 2) {
      return { ok: false, reason: 'already_clean' };
    }
    const messCleared = this.state.bedMess;
    this.state.bedMess = 0;

    const needs = this.getActiveNeeds();
    needs.happiness = clamp(needs.happiness + 5, 0, 100);

    const coinsGained = Math.max(8, Math.round(messCleared * 0.28));
    this.state.coins += coinsGained;
    const xpRes = this.addXp(12);
    this.save();

    return {
      ok: true,
      coinsGained,
      ...xpRes
    };
  }

  _spawnPoop() {
    if (this.state.poops.length >= 4) return null;
    // Keep poops on the left/center room floor (outside the bed area on the right)
    const x = Math.round(165 + Math.random() * 340);
    const y = Math.round(438 + Math.random() * 24);
    const poop = {
      id: this.state.nextPoopId++,
      x,
      y
    };
    this.state.poops.push(poop);
    return poop;
  }

  tick(dt) {
    const events = [];
    this.petCooldown = Math.max(0, this.petCooldown - dt);

    const needs = this.getActiveNeeds();
    const cleanliness = this.getCleanliness();

    if (needs.sleeping) {
      // Clean bed gives much faster rest!
      const recoveryRate = this.state.bedMess < 25 ? 6.0 : 3.0;
      needs.energy = clamp(needs.energy + recoveryRate * dt, 0, 100);
      needs.hunger = clamp(needs.hunger - 0.35 * dt, 0, 100);
      this.state.bedMess = clamp(this.state.bedMess + 0.55 * dt, 0, 100);

      if (needs.energy >= 100) {
        needs.sleeping = false;
        events.push({ type: 'woke_up' });
      }
    } else {
      needs.hunger = clamp(needs.hunger - 0.65 * dt, 0, 100);
      needs.energy = clamp(needs.energy - 0.45 * dt, 0, 100);
      const happyDrain = cleanliness < 45 || needs.hunger < 25 ? 0.9 : 0.35;
      needs.happiness = clamp(needs.happiness - happyDrain * dt, 0, 100);
      this.state.bedMess = clamp(this.state.bedMess + 0.42 * dt, 0, 100);
    }

    // Periodic poop spawn
    this.state.poopSpawnTimer -= dt;
    if (this.state.poopSpawnTimer <= 0) {
      this.state.poopSpawnTimer = 22 + Math.random() * 14;
      const spawned = this._spawnPoop();
      if (spawned) events.push({ type: 'poop_spawned', poop: spawned });
    }

    // Periodic caretaker coin & XP bonus when keeping cats happy and clean
    if (needs.happiness >= 70 && cleanliness >= 70 && needs.hunger >= 45) {
      this.state.happyBonusTimer -= dt;
      if (this.state.happyBonusTimer <= 0) {
        this.state.happyBonusTimer = 12;
        this.state.coins += 6;
        const xpRes = this.addXp(8);
        events.push({ type: 'happy_bonus', coinsGained: 6, ...xpRes });
      }
    }

    return events;
  }
}
