import {
  PET_SAVE_KEY,
  PET_CATS,
  PET_ROOMS,
  DEFAULT_PET_ROOM_ID,
  MAX_CATS_PER_ROOM,
  PET_NEED_BUBBLES,
  PET_SLEEP_POSES,
  getPetCatMeta,
  getPetFoodById,
  getPetRoomById,
  xpRequiredForLevel
} from '../data/petConfig.js';

function clamp(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

function defaultCatNeeds(entry) {
  return {
    hunger: 76,
    happiness: 78,
    energy: 84,
    cleanliness: 82,
    currentRoom: entry?.defaultRoomId || DEFAULT_PET_ROOM_ID,
    pose: 'idle',
    sleeping: false,
    isSleeping: false
  };
}

function createDefaultRoomBedMess() {
  const map = {};
  for (const room of PET_ROOMS) {
    map[room.id] = room.id === DEFAULT_PET_ROOM_ID ? 22 : 0;
  }
  return map;
}

function createInitialState() {
  const cats = {};
  for (const entry of PET_CATS) {
    cats[entry.id] = defaultCatNeeds(entry);
  }
  return {
    version: 2,
    level: 1,
    xp: 0,
    coins: 35,
    activeCatId: 'simba',
    activeRoomId: DEFAULT_PET_ROOM_ID,
    unlockedIds: ['simba'],
    bedMess: 22,
    roomBedMess: createDefaultRoomBedMess(),
    poops: [{ id: 1, x: 255, y: 444, roomId: DEFAULT_PET_ROOM_ID }],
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

function isValidRoomId(roomId) {
  return PET_ROOMS.some((r) => r.id === roomId);
}

/**
 * Pure simulation & persistence manager for Mi Michi mode.
 * Supports 5 rooms, multiple unlocked cats simultaneously (max 2/room),
 * per-room mess & poops, need bubbles, and backward-compatible saves.
 */
export class PetStateManager {
  constructor(storage = null) {
    this.storage = getStorage(storage);
    this.petCooldown = 0;
    this._autoWakeByCat = new Map();
    this.state = this.load();
    this._syncAllAutoWakeFlags();
  }

  _syncAllAutoWakeFlags() {
    this._autoWakeByCat.clear();
    for (const entry of PET_CATS) {
      const needs = this.state.cats[entry.id];
      this._autoWakeByCat.set(entry.id, Boolean(needs?.sleeping && needs.energy < 99.5));
    }
  }

  _findRoomWithSpace(preferredRoomId, counts, fallbackRoomId = DEFAULT_PET_ROOM_ID) {
    if (isValidRoomId(preferredRoomId) && (counts[preferredRoomId] || 0) < MAX_CATS_PER_ROOM) {
      return preferredRoomId;
    }
    if (isValidRoomId(fallbackRoomId) && (counts[fallbackRoomId] || 0) < MAX_CATS_PER_ROOM) {
      return fallbackRoomId;
    }
    for (const room of PET_ROOMS) {
      if ((counts[room.id] || 0) < MAX_CATS_PER_ROOM) {
        return room.id;
      }
    }
    return DEFAULT_PET_ROOM_ID;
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
        if (
          level >= entry.unlockLevel ||
          (Array.isArray(parsed.unlockedIds) && parsed.unlockedIds.includes(entry.id) && level >= entry.unlockLevel)
        ) {
          unlockedSet.add(entry.id);
        }
      }

      const activeCatId = unlockedSet.has(parsed.activeCatId) ? parsed.activeCatId : 'simba';
      const activeRoomId = isValidRoomId(parsed.activeRoomId) ? parsed.activeRoomId : DEFAULT_PET_ROOM_ID;

      // Room bed mess (backward compatible with single `bedMess` field)
      const roomBedMess = {};
      for (const room of PET_ROOMS) {
        if (parsed.roomBedMess && typeof parsed.roomBedMess === 'object' && parsed.roomBedMess[room.id] != null) {
          roomBedMess[room.id] = clamp(parsed.roomBedMess[room.id], 0, 100);
        } else if (room.id === activeRoomId && parsed.bedMess != null) {
          roomBedMess[room.id] = clamp(parsed.bedMess, 0, 100);
        } else {
          roomBedMess[room.id] = 0;
        }
      }

      // Poops per room (backward compatible with poops missing `roomId`)
      const poops = Array.isArray(parsed.poops)
        ? parsed.poops
            .slice(0, 5)
            .map((p, idx) => ({
              id: Number(p.id) || idx + 1,
              x: clamp(p.x ?? 260, 160, 560),
              y: clamp(p.y ?? 444, 434, 468),
              roomId: isValidRoomId(p.roomId) ? p.roomId : activeRoomId
            }))
        : base.poops.map((p) => ({ ...p, roomId: activeRoomId }));

      const maxPoopId = poops.reduce((acc, p) => Math.max(acc, p.id), 0);

      // Assign rooms for all cats while respecting MAX_CATS_PER_ROOM = 2 for unlocked cats
      const roomCounts = {};
      const cats = {};
      for (const entry of PET_CATS) {
        const savedCat = parsed.cats?.[entry.id] || {};
        const sleeping = Boolean(savedCat.sleeping ?? savedCat.isSleeping);
        const preferred = isValidRoomId(savedCat.currentRoom)
          ? savedCat.currentRoom
          : entry.id === activeCatId
            ? activeRoomId
            : entry.defaultRoomId || DEFAULT_PET_ROOM_ID;

        let assignedRoom = preferred;
        if (unlockedSet.has(entry.id)) {
          assignedRoom = entry.id === activeCatId && !isValidRoomId(savedCat.currentRoom)
            ? activeRoomId
            : this._findRoomWithSpace(preferred, roomCounts, entry.defaultRoomId);
          roomCounts[assignedRoom] = (roomCounts[assignedRoom] || 0) + 1;
        }

        const roomPoops = poops.filter((p) => p.roomId === assignedRoom).length;
        const cleanVal = clamp(100 - (roomBedMess[assignedRoom] || 0) * 0.65 - roomPoops * 14, 0, 100);

        cats[entry.id] = {
          hunger: clamp(savedCat.hunger ?? 76, 0, 100),
          happiness: clamp(savedCat.happiness ?? 78, 0, 100),
          energy: clamp(savedCat.energy ?? 84, 0, 100),
          cleanliness: Math.round(cleanVal),
          currentRoom: assignedRoom,
          pose: typeof savedCat.pose === 'string' ? savedCat.pose : sleeping ? 'sleep' : 'idle',
          sleeping,
          isSleeping: sleeping
        };
      }

      return {
        version: 2,
        level,
        xp,
        coins,
        activeCatId,
        activeRoomId,
        unlockedIds: PET_CATS.filter((c) => unlockedSet.has(c.id)).map((c) => c.id),
        bedMess: roomBedMess[activeRoomId] ?? 0,
        roomBedMess,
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
      this.state.bedMess = this.getRoomBedMess(this.state.activeRoomId);
      for (const entry of PET_CATS) {
        const c = this.state.cats[entry.id];
        if (c) {
          c.isSleeping = Boolean(c.sleeping);
          c.cleanliness = this.getCleanliness(entry.id);
        }
      }
      this.storage.setItem(PET_SAVE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage errors
    }
  }

  getActiveCatId() {
    return this.state.activeCatId;
  }

  getActiveRoomId() {
    return isValidRoomId(this.state.activeRoomId) ? this.state.activeRoomId : DEFAULT_PET_ROOM_ID;
  }

  getActiveRoom() {
    return getPetRoomById(this.getActiveRoomId());
  }

  getCatNeeds(catId = this.state.activeCatId) {
    return this.state.cats[catId] || this.state.cats[this.state.activeCatId];
  }

  getActiveNeeds() {
    return this.getCatNeeds(this.state.activeCatId);
  }

  isUnlocked(catId) {
    return this.state.unlockedIds.includes(catId);
  }

  getCatsInRoom(roomId = this.getActiveRoomId()) {
    return this.state.unlockedIds.filter((catId) => this.state.cats[catId]?.currentRoom === roomId);
  }

  getPoopsInRoom(roomId = this.getActiveRoomId()) {
    return this.state.poops.filter((p) => (p.roomId || this.getActiveRoomId()) === roomId);
  }

  getRoomBedMess(roomId = this.getActiveRoomId()) {
    if (this.state.roomBedMess && this.state.roomBedMess[roomId] != null) {
      return this.state.roomBedMess[roomId];
    }
    return roomId === this.getActiveRoomId() ? this.state.bedMess || 0 : 0;
  }

  _setRoomBedMess(roomId, value) {
    const clamped = clamp(value, 0, 100);
    if (!this.state.roomBedMess) this.state.roomBedMess = createDefaultRoomBedMess();
    this.state.roomBedMess[roomId] = clamped;
    if (roomId === this.getActiveRoomId()) {
      this.state.bedMess = clamped;
    }
  }

  getCleanliness(catId = this.state.activeCatId) {
    const cat = this.getCatNeeds(catId);
    const roomId = cat?.currentRoom || this.getActiveRoomId();
    const bedMess = this.getRoomBedMess(roomId);
    const poopCount = this.getPoopsInRoom(roomId).length;
    const score = 100 - bedMess * 0.65 - poopCount * 14;
    const rounded = Math.round(clamp(score, 0, 100));
    if (cat) cat.cleanliness = rounded;
    return rounded;
  }

  /**
   * Returns highest-priority visual need bubble for a cat, or null if content.
   */
  getCatNeedBubble(catId = this.state.activeCatId) {
    const needs = this.getCatNeeds(catId);
    if (!needs || needs.sleeping) return null;

    const roomId = needs.currentRoom || this.getActiveRoomId();
    const poopsHere = this.getPoopsInRoom(roomId).length;
    const clean = this.getCleanliness(catId);

    if (needs.hunger <= 42) {
      return { type: 'hunger', icon: PET_NEED_BUBBLES.hunger };
    }
    if (needs.energy <= 38) {
      return { type: 'energy', icon: PET_NEED_BUBBLES.energy };
    }
    if (clean <= 52 || poopsHere > 0) {
      return { type: 'clean', icon: PET_NEED_BUBBLES.clean };
    }
    if (needs.happiness <= 45) {
      return { type: 'happiness', icon: PET_NEED_BUBBLES.happiness };
    }
    return null;
  }

  /**
   * Compact summary of a room for dropdown menu badges & alerts.
   */
  getRoomSummary(roomId) {
    const catIds = this.getCatsInRoom(roomId);
    const poopCount = this.getPoopsInRoom(roomId).length;
    const bedMess = this.getRoomBedMess(roomId);
    const bedDirty = bedMess > 25;
    const alertSet = new Set();

    if (poopCount > 0 || bedDirty) {
      alertSet.add(PET_NEED_BUBBLES.clean);
    }
    for (const cid of catIds) {
      const bubble = this.getCatNeedBubble(cid);
      if (bubble) alertSet.add(bubble.icon);
    }

    return {
      roomId,
      catIds,
      poopCount,
      bedMess,
      bedDirty,
      alerts: [...alertSet]
    };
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

  focusCat(catId) {
    if (!this.isUnlocked(catId)) return { ok: false, reason: 'locked' };
    this.state.activeCatId = catId;
    this.save();
    return { ok: true, activeCatId: catId };
  }

  visitCat(catId) {
    if (!this.isUnlocked(catId)) return { ok: false, reason: 'locked' };
    const cat = this.state.cats[catId];
    this.state.activeCatId = catId;
    if (isValidRoomId(cat.currentRoom)) {
      this.state.activeRoomId = cat.currentRoom;
    }
    this.state.bedMess = this.getRoomBedMess(this.state.activeRoomId);
    this.save();
    return {
      ok: true,
      activeCatId: catId,
      activeRoomId: this.state.activeRoomId,
      room: this.getActiveRoom()
    };
  }

  bringCatToRoom(catId, roomId = this.getActiveRoomId()) {
    if (!this.isUnlocked(catId)) return { ok: false, reason: 'locked' };
    if (!isValidRoomId(roomId)) return { ok: false, reason: 'unknown_room' };

    const cat = this.state.cats[catId];
    const occupants = this.getCatsInRoom(roomId).filter((id) => id !== catId);
    let displacedCatId = null;

    if (occupants.length >= MAX_CATS_PER_ROOM) {
      // Relocate a non-focused occupant to another room with space
      const victimId = occupants.find((id) => id !== this.state.activeCatId) || occupants[0];
      const counts = {};
      for (const id of this.state.unlockedIds) {
        const r = this.state.cats[id]?.currentRoom;
        if (r && id !== victimId) counts[r] = (counts[r] || 0) + 1;
      }
      counts[roomId] = (counts[roomId] || 0) + 1;
      const meta = getPetCatMeta(victimId);
      const destRoom = PET_ROOMS.find((r) => r.id !== roomId && (counts[r.id] || 0) < MAX_CATS_PER_ROOM)?.id || meta.defaultRoomId;
      this.state.cats[victimId].currentRoom = destRoom;
      displacedCatId = victimId;
    }

    cat.currentRoom = roomId;
    this.state.activeCatId = catId;
    this.state.activeRoomId = roomId;
    this.state.bedMess = this.getRoomBedMess(roomId);
    this.save();

    return {
      ok: true,
      activeCatId: catId,
      activeRoomId: roomId,
      room: getPetRoomById(roomId),
      displacedCatId
    };
  }

  selectCat(catId) {
    return this.visitCat(catId);
  }

  selectRoom(roomId) {
    if (!isValidRoomId(roomId)) {
      return { ok: false, reason: 'unknown_room' };
    }
    this.state.activeRoomId = roomId;
    this.state.bedMess = this.getRoomBedMess(roomId);

    // Focus a cat in the new room if present and current focus isn't there
    const catsHere = this.getCatsInRoom(roomId);
    if (catsHere.length > 0 && !catsHere.includes(this.state.activeCatId)) {
      this.state.activeCatId = catsHere[0];
    }

    this.save();
    return {
      ok: true,
      activeRoomId: roomId,
      activeCatId: this.state.activeCatId,
      room: getPetRoomById(roomId)
    };
  }

  setCatPose(catId, pose) {
    const cat = this.state.cats[catId];
    if (cat && typeof pose === 'string') {
      cat.pose = pose;
    }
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
          const counts = {};
          for (const id of this.state.unlockedIds) {
            const r = this.state.cats[id]?.currentRoom;
            if (r) counts[r] = (counts[r] || 0) + 1;
          }
          const assignedRoom = this._findRoomWithSpace(entry.defaultRoomId, counts);
          this.state.cats[entry.id].currentRoom = assignedRoom;
          this.state.unlockedIds.push(entry.id);
          newlyUnlocked.push(entry);
        }
      }
    }

    return { xpGained: gain, leveledUp, newlyUnlocked };
  }

  feed(foodId, catId = this.state.activeCatId) {
    const food = getPetFoodById(foodId);
    if (!food) return { ok: false, reason: 'unknown_food' };
    if (this.state.coins < food.price) {
      return { ok: false, reason: 'no_coins', required: food.price };
    }

    const needs = this.getCatNeeds(catId);
    this.state.coins -= food.price;
    needs.sleeping = false;
    needs.isSleeping = false;
    this._autoWakeByCat.set(catId, false);
    needs.hunger = clamp(needs.hunger + food.hunger, 0, 100);
    needs.happiness = clamp(needs.happiness + food.happiness, 0, 100);
    this.state.poopSpawnTimer = Math.max(3, this.state.poopSpawnTimer - 5);

    const xpRes = this.addXp(food.xp);
    this.save();
    return {
      ok: true,
      catId,
      food,
      coinsGained: -food.price,
      ...xpRes
    };
  }

  pet(catId = this.state.activeCatId) {
    if (this.petCooldown > 0) {
      return { ok: false, reason: 'cooldown' };
    }
    this.petCooldown = 0.45;

    const needs = this.getCatNeeds(catId);
    if (needs.sleeping) {
      needs.happiness = clamp(needs.happiness + 3, 0, 100);
      const xpRes = this.addXp(2);
      this.save();
      return { ok: true, catId, sleeping: true, coinsGained: 0, ...xpRes };
    }

    needs.happiness = clamp(needs.happiness + 8, 0, 100);
    this.state.coins += 2;
    const xpRes = this.addXp(5);
    this.save();
    return {
      ok: true,
      catId,
      sleeping: false,
      coinsGained: 2,
      ...xpRes
    };
  }

  startSleeping(catId = this.state.activeCatId) {
    const needs = this.getCatNeeds(catId);
    needs.sleeping = true;
    needs.isSleeping = true;
    needs.pose = 'sleep';
    this._autoWakeByCat.set(catId, needs.energy < 99.5);
    this.save();
    return { ok: true, catId, sleeping: true };
  }

  wakeUp(catId = this.state.activeCatId) {
    const needs = this.getCatNeeds(catId);
    needs.sleeping = false;
    needs.isSleeping = false;
    needs.pose = 'idle';
    this._autoWakeByCat.set(catId, false);
    this.save();
    return { ok: true, catId, sleeping: false };
  }

  toggleSleep(catId = this.state.activeCatId) {
    const needs = this.getCatNeeds(catId);
    return needs.sleeping ? this.wakeUp(catId) : this.startSleeping(catId);
  }

  cleanPoop(poopId) {
    const idx = this.state.poops.findIndex((p) => p.id === poopId);
    if (idx === -1) return { ok: false, reason: 'not_found' };

    const [removed] = this.state.poops.splice(idx, 1);
    const roomId = removed.roomId || this.getActiveRoomId();
    for (const cid of this.getCatsInRoom(roomId)) {
      this.state.cats[cid].happiness = clamp(this.state.cats[cid].happiness + 4, 0, 100);
    }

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

  cleanBed(roomId = this.getActiveRoomId()) {
    const currentMess = this.getRoomBedMess(roomId);
    if (currentMess <= 2) {
      return { ok: false, reason: 'already_clean' };
    }
    this._setRoomBedMess(roomId, 0);

    for (const cid of this.getCatsInRoom(roomId)) {
      this.state.cats[cid].happiness = clamp(this.state.cats[cid].happiness + 5, 0, 100);
    }

    const coinsGained = Math.max(8, Math.round(currentMess * 0.28));
    this.state.coins += coinsGained;
    const xpRes = this.addXp(12);
    this.save();

    return {
      ok: true,
      roomId,
      coinsGained,
      ...xpRes
    };
  }

  _spawnPoop() {
    if (this.state.poops.length >= 5) return null;
    const activeRoom = this.getActiveRoomId();
    const inhabited = [...new Set(this.state.unlockedIds.map((id) => this.state.cats[id]?.currentRoom).filter(Boolean))];
    const candidates = inhabited.filter((r) => this.getPoopsInRoom(r).length < 2);
    if (candidates.length === 0) return null;

    // Favor current room 70% of the time so gameplay stays lively
    const roomId = candidates.includes(activeRoom) && Math.random() < 0.7
      ? activeRoom
      : candidates[Math.floor(Math.random() * candidates.length)];

    const x = Math.round(165 + Math.random() * 340);
    const y = Math.round(438 + Math.random() * 24);
    const poop = {
      id: this.state.nextPoopId++,
      x,
      y,
      roomId
    };
    this.state.poops.push(poop);
    return poop;
  }

  tick(dt) {
    const events = [];
    this.petCooldown = Math.max(0, this.petCooldown - dt);

    const activeRoomId = this.getActiveRoomId();

    // Update ALL unlocked cats; cats in other rooms decay gently at 0.3x
    for (const catId of this.state.unlockedIds) {
      const needs = this.state.cats[catId];
      if (!needs) continue;
      const inActiveRoom = needs.currentRoom === activeRoomId;
      const decayScale = inActiveRoom ? 1.0 : 0.3;
      const roomMess = this.getRoomBedMess(needs.currentRoom);
      const cleanliness = this.getCleanliness(catId);

      if (needs.sleeping) {
        const recoveryRate = roomMess < 25 ? 3.5 : 2.0;
        needs.energy = clamp(needs.energy + recoveryRate * dt, 0, 100);
        needs.hunger = clamp(needs.hunger - 0.35 * decayScale * dt, 0, 100);
        if (inActiveRoom) {
          this._setRoomBedMess(needs.currentRoom, roomMess + 0.55 * dt);
        } else {
          this._setRoomBedMess(needs.currentRoom, roomMess + 0.16 * dt);
        }

        if (this._autoWakeByCat.get(catId) && needs.energy >= 100) {
          needs.sleeping = false;
          needs.isSleeping = false;
          needs.pose = 'idle';
          this._autoWakeByCat.set(catId, false);
          events.push({ type: 'woke_up', catId, roomId: needs.currentRoom });
        }
      } else {
        needs.hunger = clamp(needs.hunger - 0.65 * decayScale * dt, 0, 100);
        needs.energy = clamp(needs.energy - 0.45 * decayScale * dt, 0, 100);
        const happyDrain = cleanliness < 45 || needs.hunger < 25 ? 0.9 : 0.35;
        needs.happiness = clamp(needs.happiness - happyDrain * decayScale * dt, 0, 100);
        if (inActiveRoom) {
          this._setRoomBedMess(needs.currentRoom, roomMess + 0.28 * dt);
        }
      }
      needs.cleanliness = this.getCleanliness(catId);
    }

    // Periodic poop spawn
    this.state.poopSpawnTimer -= dt;
    if (this.state.poopSpawnTimer <= 0) {
      this.state.poopSpawnTimer = 22 + Math.random() * 14;
      const spawned = this._spawnPoop();
      if (spawned) events.push({ type: 'poop_spawned', poop: spawned });
    }

    // Periodic caretaker coin & XP bonus when keeping the focused cat happy & clean
    const activeNeeds = this.getActiveNeeds();
    const activeClean = this.getCleanliness(this.state.activeCatId);
    if (activeNeeds.happiness >= 70 && activeClean >= 70 && activeNeeds.hunger >= 45) {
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

/**
 * Pure behavior & locomotion state machine for a single cat inside a room.
 * Handles walking to bed, dimming lights, cycling sleep poses, waking stretch,
 * autonomous/tapped parabolic jumps onto furniture, and peer separation.
 */
export class PetBehaviorController {
  constructor(room, options = {}) {
    this.room = room || getPetRoomById(DEFAULT_PET_ROOM_ID);
    this.sleepPoseInterval = Math.max(0.5, Number(options.sleepPoseInterval) || 3.2);
    this.rng = typeof options.rng === 'function' ? options.rng : Math.random;

    this.x = (this.room.roamBounds.minX + this.room.roamBounds.maxX) * 0.5;
    this.y = this.room.floorY;
    this.facing = 1;
    this.phase = 'floor_idle';
    this.walkPhase = 0;

    this.targetX = this.x;
    this.stateTimer = 1.6;

    this.currentFurniture = null;
    this.targetFurniture = null;
    this.furnitureSubPose = 'sit_look';

    this.lightDim = 0;
    this.sleepPoseIndex = 0;
    this.sleepPose = PET_SLEEP_POSES[0];
    this.sleepPoseTimer = this.sleepPoseInterval;
    this.poseShiftPulse = 0;

    this.jumpProgress = 0;
    this.jumpDuration = 0.52;
    this.jumpStartX = this.x;
    this.jumpStartY = this.y;
    this.jumpEndX = this.x;
    this.jumpEndY = this.y;
    this.jumpArcPeakY = this.y;

    this.pendingAction = null;
    this.bedTransition = null;
    this.bedSpotOffset = { dx: 0, dy: 0 };
  }

  _randRange(min, max) {
    return min + this.rng() * (max - min);
  }

  _pickRoamX(minGap = 55, peers = []) {
    const { minX, maxX } = this.room.roamBounds;
    let best = this._randRange(minX, maxX);
    for (let attempt = 0; attempt < 6; attempt++) {
      let candidate = this._randRange(minX, maxX);
      if (Math.abs(candidate - this.x) < minGap) {
        candidate = this.x < (minX + maxX) * 0.5 ? maxX - 30 : minX + 30;
      }
      candidate = clamp(candidate, minX, maxX);
      const tooClose = peers.some((p) => p.currentFurniture == null && !['sleeping', 'climbing_bed'].includes(p.phase) && Math.abs(candidate - p.x) < 85);
      best = candidate;
      if (!tooClose) break;
    }
    return clamp(best, minX, maxX);
  }

  _pickFurnitureSpot(furn) {
    if (!furn) return this.x;
    const span = furn.maxX - furn.minX;
    if (span <= 8) return furn.centerX;
    return clamp(this._randRange(furn.minX, furn.maxX), furn.minX, furn.maxX);
  }

  _getBedTarget(peers = []) {
    const peerInBed = peers.some((p) => p.phase === 'sleeping' || p.phase === 'climbing_bed');
    if (peerInBed) {
      this.bedSpotOffset = { dx: -44, dy: 6 };
    } else {
      this.bedSpotOffset = { dx: 0, dy: 0 };
    }
    return {
      x: this.room.bed.x + this.bedSpotOffset.dx,
      y: this.room.bed.sleepY + this.bedSpotOffset.dy
    };
  }

  _startJump(endX, endY, duration = 0.52) {
    this.jumpStartX = this.x;
    this.jumpStartY = this.y;
    this.jumpEndX = endX;
    this.jumpEndY = endY;
    this.jumpArcPeakY = Math.min(this.jumpStartY, this.jumpEndY) - (46 + Math.abs(this.jumpEndY - this.jumpStartY) * 0.25);
    this.jumpDuration = duration;
    this.jumpProgress = 0;
    if (Math.abs(endX - this.x) > 2) {
      this.facing = endX >= this.x ? 1 : -1;
    }
  }

  _beginJumpDown() {
    if (!this.currentFurniture) {
      this.phase = 'floor_idle';
      this.stateTimer = 0.6;
      return;
    }
    const destX = clamp(
      this.currentFurniture.baseApproachX,
      this.room.roamBounds.minX,
      this.room.roamBounds.maxX
    );
    this.facing = destX >= this.x ? 1 : -1;
    this.phase = 'crouch_jump_down';
    this.stateTimer = 0.28;
  }

  _beginWalkToBed() {
    this.currentFurniture = null;
    this.targetFurniture = null;
    this.pendingAction = null;
    this.targetX = this.room.bed.approachX;
    this.facing = this.targetX >= this.x ? 1 : -1;
    this.phase = 'walking_to_bed';
  }

  syncFromLoadedState(isSleeping, room = this.room, slotIndex = 0) {
    this.room = room || this.room;
    this.currentFurniture = null;
    this.targetFurniture = null;
    this.pendingAction = null;
    this.bedTransition = null;
    this.jumpProgress = 0;
    this.poseShiftPulse = 0;

    if (isSleeping) {
      const dx = slotIndex > 0 ? -44 : 0;
      const dy = slotIndex > 0 ? 6 : 0;
      this.bedSpotOffset = { dx, dy };
      this.x = this.room.bed.x + dx;
      this.y = this.room.bed.sleepY + dy;
      this.facing = this.room.bed.facing;
      this.phase = 'sleeping';
      this.lightDim = 1;
      this.sleepPoseIndex = slotIndex % PET_SLEEP_POSES.length;
      this.sleepPose = PET_SLEEP_POSES[this.sleepPoseIndex];
      this.sleepPoseTimer = this.sleepPoseInterval;
    } else {
      const { minX, maxX } = this.room.roamBounds;
      const frac = slotIndex === 0 ? 0.36 : 0.72;
      this.x = clamp(minX + (maxX - minX) * frac, minX, maxX);
      this.y = this.room.floorY;
      this.facing = slotIndex === 0 ? 1 : -1;
      this.phase = 'floor_idle';
      this.lightDim = 0;
      this.stateTimer = 1.2 + slotIndex * 0.9;
    }
  }

  setRoom(room, slotIndex = 0) {
    if (!room) return;
    this.room = room;
    this.bedTransition = null;
    this.jumpProgress = 0;

    if (this.phase === 'sleeping' || this.phase === 'waking_stretch') {
      const dx = slotIndex > 0 ? -44 : 0;
      const dy = slotIndex > 0 ? 6 : 0;
      this.bedSpotOffset = { dx, dy };
      this.x = room.bed.x + dx;
      this.y = room.bed.sleepY + dy;
      this.facing = room.bed.facing;
      this.currentFurniture = null;
      this.targetFurniture = null;
      this.pendingAction = null;
      return;
    }

    if (this.phase === 'walking_to_bed' || this.phase === 'climbing_bed') {
      this.y = room.floorY;
      this.x = clamp(this.x, room.roamBounds.minX, room.roamBounds.maxX);
      this.targetX = room.bed.approachX;
      this.facing = this.targetX >= this.x ? 1 : -1;
      this.phase = 'walking_to_bed';
      this.currentFurniture = null;
      this.targetFurniture = null;
      return;
    }

    this.currentFurniture = null;
    this.targetFurniture = null;
    this.pendingAction = null;
    const { minX, maxX } = room.roamBounds;
    if (slotIndex > 0) {
      this.x = clamp(minX + (maxX - minX) * 0.72, minX, maxX);
    } else {
      this.x = clamp(this.x, minX, maxX);
    }
    this.y = room.floorY;
    this.phase = 'floor_idle';
    this.stateTimer = 1.1;
  }

  isSleepingOrHeadingToBed() {
    return (
      this.phase === 'walking_to_bed' ||
      this.phase === 'climbing_bed' ||
      this.phase === 'sleeping'
    );
  }

  commandSleep() {
    if (this.isSleepingOrHeadingToBed()) {
      return { ok: false, reason: 'already_sleeping' };
    }

    if (this.phase === 'on_furniture_idle' || this.phase === 'on_furniture_walk') {
      this.pendingAction = { type: 'sleep' };
      this._beginJumpDown();
      return { ok: true, queued: true };
    }

    if (
      this.phase === 'crouch_jump_up' ||
      this.phase === 'jumping_up' ||
      this.phase === 'crouch_jump_down' ||
      this.phase === 'jumping_down'
    ) {
      this.pendingAction = { type: 'sleep' };
      return { ok: true, queued: true };
    }

    if (this.phase === 'waking_stretch' || this.phase === 'exiting_bed') {
      this.bedTransition = {
        startX: this.x,
        startY: this.y,
        endX: this.room.bed.x + this.bedSpotOffset.dx,
        endY: this.room.bed.sleepY + this.bedSpotOffset.dy,
        elapsed: 0,
        duration: 0.32
      };
      this.phase = 'climbing_bed';
      return { ok: true, queued: false };
    }

    this._beginWalkToBed();
    return { ok: true, queued: false };
  }

  commandWake() {
    this.pendingAction = null;

    if (this.phase === 'walking_to_bed' || this.phase === 'climbing_bed') {
      this.bedTransition = null;
      this.y = this.room.floorY;
      this.x = clamp(this.x, this.room.roamBounds.minX, this.room.roamBounds.maxX);
      this.phase = 'floor_idle';
      this.stateTimer = 1.2;
      return { ok: true, stretching: false };
    }

    if (this.phase === 'sleeping') {
      this.phase = 'waking_stretch';
      this.stateTimer = 1.35;
      return { ok: true, stretching: true };
    }

    return { ok: false, reason: 'not_sleeping' };
  }

  commandJumpToFurniture(furnitureId) {
    if (this.isSleepingOrHeadingToBed() || this.phase === 'waking_stretch' || this.phase === 'exiting_bed') {
      return { ok: false, reason: 'sleeping' };
    }

    const furn = this.room.furniture.find((f) => f.id === furnitureId);
    if (!furn) return { ok: false, reason: 'not_found' };

    if (
      this.currentFurniture &&
      this.currentFurniture.id === furn.id &&
      (this.phase === 'on_furniture_idle' || this.phase === 'on_furniture_walk')
    ) {
      this.targetX = this._pickFurnitureSpot(furn);
      this.phase = 'on_furniture_walk';
      return { ok: true, furniture: furn, sameSurface: true };
    }

    if (
      this.currentFurniture &&
      (this.phase === 'on_furniture_idle' || this.phase === 'on_furniture_walk')
    ) {
      this.pendingAction = { type: 'furniture', furnitureId: furn.id };
      this._beginJumpDown();
      return { ok: true, furniture: furn, queued: true };
    }

    if (
      this.phase === 'crouch_jump_up' ||
      this.phase === 'jumping_up' ||
      this.phase === 'crouch_jump_down' ||
      this.phase === 'jumping_down'
    ) {
      this.pendingAction = { type: 'furniture', furnitureId: furn.id };
      return { ok: true, furniture: furn, queued: true };
    }

    this.targetFurniture = furn;
    this.targetX = clamp(furn.baseApproachX, this.room.roamBounds.minX, this.room.roamBounds.maxX);
    this.facing = this.targetX >= this.x ? 1 : -1;
    this.phase = 'approach_furniture';
    return { ok: true, furniture: furn };
  }

  commandEat() {
    if (this.isSleepingOrHeadingToBed()) {
      this.commandWake();
      this.pendingAction = { type: 'eat' };
      return { readyNow: false };
    }

    if (this.phase === 'waking_stretch' || this.phase === 'exiting_bed') {
      this.pendingAction = { type: 'eat' };
      return { readyNow: false };
    }

    if (
      this.currentFurniture &&
      (this.phase === 'on_furniture_idle' || this.phase === 'on_furniture_walk')
    ) {
      this.pendingAction = { type: 'eat' };
      this._beginJumpDown();
      return { readyNow: false };
    }

    if (
      this.phase === 'crouch_jump_up' ||
      this.phase === 'jumping_up' ||
      this.phase === 'crouch_jump_down' ||
      this.phase === 'jumping_down'
    ) {
      this.pendingAction = { type: 'eat' };
      return { readyNow: false };
    }

    this.pendingAction = null;
    this.targetFurniture = null;
    this.phase = 'floor_idle';
    this.stateTimer = 1.2;
    return { readyNow: true };
  }

  commandApproachBowl() {
    if (!this.room.bowl) return this.commandEat();
    const res = this.commandEat();
    if (!res.readyNow) return res;
    const bowlTargetX = clamp(this.room.bowl.x - 56, this.room.roamBounds.minX, this.room.roamBounds.maxX);
    if (Math.abs(bowlTargetX - this.x) > 16) {
      this.targetX = bowlTargetX;
      this.facing = bowlTargetX >= this.x ? 1 : -1;
      this.phase = 'floor_walk';
      return { readyNow: true, movedToBowl: true };
    }
    this.facing = 1;
    return { readyNow: true, movedToBowl: false };
  }

  _consumePendingAction(events) {
    if (!this.pendingAction) return false;
    const action = this.pendingAction;
    this.pendingAction = null;

    if (action.type === 'sleep') {
      this._beginWalkToBed();
      return true;
    }

    if (action.type === 'eat') {
      this.phase = 'floor_idle';
      this.stateTimer = 1.2;
      events.push({ type: 'ready_to_eat' });
      return true;
    }

    if (action.type === 'furniture') {
      const furn = this.room.furniture.find((f) => f.id === action.furnitureId);
      if (furn) {
        this.targetFurniture = furn;
        this.targetX = clamp(furn.baseApproachX, this.room.roamBounds.minX, this.room.roamBounds.maxX);
        this.facing = this.targetX >= this.x ? 1 : -1;
        this.phase = 'approach_furniture';
        return true;
      }
    }

    return false;
  }

  update(dt, { pausedForPet = false, pausedForEat = false, peers = [], lookAtX = null } = {}) {
    const events = [];
    const safeDt = Math.max(0, dt);

    // Smooth room lighting transition (only dims once actually in bed sleeping)
    if (this.phase === 'sleeping') {
      this.lightDim = Math.min(1, this.lightDim + safeDt * 1.15);
    } else {
      this.lightDim = Math.max(0, this.lightDim - safeDt * 1.25);
    }

    this.poseShiftPulse = Math.max(0, this.poseShiftPulse - safeDt * 3.2);

    if ((pausedForPet || pausedForEat) && this.phase !== 'sleeping' && this.phase !== 'waking_stretch') {
      return events;
    }

    // Subtle attention tracking (e.g. playroom window bird)
    if (
      lookAtX != null &&
      (this.phase === 'floor_idle' || this.phase === 'on_furniture_idle') &&
      Math.abs(lookAtX - this.x) > 18
    ) {
      this.facing = lookAtX >= this.x ? 1 : -1;
    }

    switch (this.phase) {
      case 'floor_idle': {
        this.stateTimer -= safeDt;
        if (this.stateTimer <= 0) {
          const occupiedIds = new Set(peers.map((p) => p.currentFurniture?.id).filter(Boolean));
          const freeFurniture = this.room.furniture.filter((f) => !occupiedIds.has(f.id));
          const furnPool = freeFurniture.length > 0 ? freeFurniture : this.room.furniture;

          if (furnPool.length > 0 && this.rng() < 0.45) {
            const idx = Math.floor(this.rng() * furnPool.length);
            const furn = furnPool[Math.min(idx, furnPool.length - 1)];
            this.targetFurniture = furn;
            this.targetX = clamp(furn.baseApproachX, this.room.roamBounds.minX, this.room.roamBounds.maxX);
            this.facing = this.targetX >= this.x ? 1 : -1;
            this.phase = 'approach_furniture';
          } else {
            this.targetX = this._pickRoamX(55, peers);
            this.facing = this.targetX >= this.x ? 1 : -1;
            this.phase = 'floor_walk';
          }
        }
        break;
      }

      case 'floor_walk': {
        const dx = this.targetX - this.x;
        if (Math.abs(dx) <= 6) {
          this.x = this.targetX;
          this.phase = 'floor_idle';
          this.stateTimer = this._randRange(1.6, 3.2);
        } else {
          const dir = dx >= 0 ? 1 : -1;
          this.facing = dir;
          const step = dir * 68 * safeDt;
          this.x = Math.abs(step) >= Math.abs(dx) ? this.targetX : this.x + step;
          this.walkPhase += safeDt * 7.8;
        }
        break;
      }

      case 'approach_furniture': {
        if (!this.targetFurniture) {
          this.phase = 'floor_idle';
          this.stateTimer = 1.0;
          break;
        }
        const dx = this.targetX - this.x;
        if (Math.abs(dx) <= 8) {
          this.x = this.targetX;
          this.facing = this.targetFurniture.centerX >= this.x ? 1 : -1;
          this.phase = 'crouch_jump_up';
          this.stateTimer = 0.28;
        } else {
          const dir = dx >= 0 ? 1 : -1;
          this.facing = dir;
          const step = dir * 82 * safeDt;
          this.x = Math.abs(step) >= Math.abs(dx) ? this.targetX : this.x + step;
          this.walkPhase += safeDt * 8.6;
        }
        break;
      }

      case 'crouch_jump_up': {
        this.stateTimer -= safeDt;
        if (this.stateTimer <= 0) {
          const furn = this.targetFurniture;
          if (!furn) {
            this.phase = 'floor_idle';
            this.stateTimer = 1.0;
            break;
          }
          const landX = this._pickFurnitureSpot(furn);
          this._startJump(landX, furn.surfaceY, 0.54);
          this.phase = 'jumping_up';
          events.push({ type: 'jump_start', direction: 'up', furniture: furn });
        }
        break;
      }

      case 'jumping_up': {
        this.jumpProgress = Math.min(1, this.jumpProgress + safeDt / this.jumpDuration);
        const t = this.jumpProgress;
        const u = 1 - t;
        this.x = u * this.jumpStartX + t * this.jumpEndX;
        this.y =
          u * u * this.jumpStartY +
          2 * u * t * this.jumpArcPeakY +
          t * t * this.jumpEndY;

        if (this.jumpProgress >= 1) {
          this.currentFurniture = this.targetFurniture;
          this.targetFurniture = null;
          this.x = this.jumpEndX;
          this.y = this.currentFurniture ? this.currentFurniture.surfaceY : this.room.floorY;
          this.furnitureSubPose = this.currentFurniture && this.rng() < this.currentFurniture.sitBias
            ? 'sit_look'
            : 'loaf_rest';
          if (this.currentFurniture?.lookAtWindow) {
            this.facing = -1;
          }
          this.phase = 'on_furniture_idle';
          this.stateTimer = this._randRange(2.2, 4.4);
          events.push({ type: 'landed', furniture: this.currentFurniture });
          if (this.pendingAction) {
            if (this.pendingAction.type === 'furniture' && this.currentFurniture?.id === this.pendingAction.furnitureId) {
              this.pendingAction = null;
            } else {
              this._beginJumpDown();
            }
          }
        }
        break;
      }

      case 'on_furniture_idle': {
        if (!this.currentFurniture) {
          this.y = this.room.floorY;
          this.phase = 'floor_idle';
          this.stateTimer = 1.0;
          break;
        }
        this.stateTimer -= safeDt;
        if (this.stateTimer <= 0) {
          const roll = this.rng();
          const span = this.currentFurniture.maxX - this.currentFurniture.minX;
          if (roll < 0.38 && span > 18) {
            this.targetX = this._pickFurnitureSpot(this.currentFurniture);
            this.facing = this.targetX >= this.x ? 1 : -1;
            this.phase = 'on_furniture_walk';
          } else if (roll < 0.62) {
            const options = ['sit_look', 'loaf_rest', 'idle'];
            this.furnitureSubPose = options[Math.floor(this.rng() * options.length) % options.length];
            this.stateTimer = this._randRange(2.0, 3.8);
          } else {
            this._beginJumpDown();
          }
        }
        break;
      }

      case 'on_furniture_walk': {
        if (!this.currentFurniture) {
          this.y = this.room.floorY;
          this.phase = 'floor_idle';
          this.stateTimer = 1.0;
          break;
        }
        const dx = this.targetX - this.x;
        if (Math.abs(dx) <= 5) {
          this.x = this.targetX;
          this.phase = 'on_furniture_idle';
          this.furnitureSubPose = this.rng() < this.currentFurniture.sitBias ? 'sit_look' : 'loaf_rest';
          this.stateTimer = this._randRange(2.0, 3.8);
        } else {
          const dir = dx >= 0 ? 1 : -1;
          this.facing = dir;
          const step = dir * 56 * safeDt;
          this.x = Math.abs(step) >= Math.abs(dx) ? this.targetX : this.x + step;
          this.walkPhase += safeDt * 7.2;
        }
        break;
      }

      case 'crouch_jump_down': {
        this.stateTimer -= safeDt;
        if (this.stateTimer <= 0) {
          const furn = this.currentFurniture;
          const landX = furn
            ? clamp(furn.baseApproachX, this.room.roamBounds.minX, this.room.roamBounds.maxX)
            : clamp(this.x, this.room.roamBounds.minX, this.room.roamBounds.maxX);
          this._startJump(landX, this.room.floorY, 0.5);
          this.phase = 'jumping_down';
          events.push({ type: 'jump_start', direction: 'down', furniture: furn });
        }
        break;
      }

      case 'jumping_down': {
        this.jumpProgress = Math.min(1, this.jumpProgress + safeDt / this.jumpDuration);
        const t = this.jumpProgress;
        const u = 1 - t;
        this.x = u * this.jumpStartX + t * this.jumpEndX;
        this.y =
          u * u * this.jumpStartY +
          2 * u * t * this.jumpArcPeakY +
          t * t * this.jumpEndY;

        if (this.jumpProgress >= 1) {
          this.currentFurniture = null;
          this.x = this.jumpEndX;
          this.y = this.room.floorY;
          this.phase = 'floor_idle';
          this.stateTimer = this._randRange(1.0, 2.0);
          events.push({ type: 'landed', furniture: null });
          this._consumePendingAction(events);
        }
        break;
      }

      case 'walking_to_bed': {
        const dx = this.room.bed.approachX - this.x;
        if (Math.abs(dx) <= 6) {
          this.x = this.room.bed.approachX;
          const bedTarget = this._getBedTarget(peers);
          this.facing = bedTarget.x >= this.x ? 1 : -1;
          this.bedTransition = {
            startX: this.x,
            startY: this.y,
            endX: bedTarget.x,
            endY: bedTarget.y,
            elapsed: 0,
            duration: 0.32
          };
          this.phase = 'climbing_bed';
        } else {
          const dir = dx >= 0 ? 1 : -1;
          this.facing = dir;
          const step = dir * 78 * safeDt;
          this.x = Math.abs(step) >= Math.abs(dx) ? this.room.bed.approachX : this.x + step;
          this.walkPhase += safeDt * 8.4;
        }
        break;
      }

      case 'climbing_bed': {
        if (!this.bedTransition) {
          const bedTarget = this._getBedTarget(peers);
          this.bedTransition = {
            startX: this.x,
            startY: this.y,
            endX: bedTarget.x,
            endY: bedTarget.y,
            elapsed: 0,
            duration: 0.32
          };
        }
        const tr = this.bedTransition;
        tr.elapsed = Math.min(tr.duration, tr.elapsed + safeDt);
        const t = tr.elapsed / tr.duration;
        const ease = 1 - (1 - t) * (1 - t);
        this.x = tr.startX + (tr.endX - tr.startX) * ease;
        this.y = tr.startY + (tr.endY - tr.startY) * ease - Math.sin(t * Math.PI) * 24;

        if (tr.elapsed >= tr.duration) {
          this.bedTransition = null;
          this.x = this.room.bed.x + this.bedSpotOffset.dx;
          this.y = this.room.bed.sleepY + this.bedSpotOffset.dy;
          this.facing = this.room.bed.facing;
          this.phase = 'sleeping';
          this.sleepPoseIndex = 0;
          this.sleepPose = PET_SLEEP_POSES[0];
          this.sleepPoseTimer = this.sleepPoseInterval;
          this.poseShiftPulse = 1;
          events.push({ type: 'arrived_at_bed' });
        }
        break;
      }

      case 'sleeping': {
        this.sleepPoseTimer -= safeDt;
        if (this.sleepPoseTimer <= 0) {
          this.sleepPoseIndex = (this.sleepPoseIndex + 1) % PET_SLEEP_POSES.length;
          this.sleepPose = PET_SLEEP_POSES[this.sleepPoseIndex];
          this.sleepPoseTimer = this.sleepPoseInterval;
          this.poseShiftPulse = 1;
          events.push({ type: 'sleep_pose_changed', pose: this.sleepPose });
        }
        break;
      }

      case 'waking_stretch': {
        this.stateTimer -= safeDt;
        if (this.stateTimer <= 0) {
          this.facing = this.room.bed.approachX >= this.x ? 1 : -1;
          this.bedTransition = {
            startX: this.x,
            startY: this.y,
            endX: this.room.bed.approachX,
            endY: this.room.floorY,
            elapsed: 0,
            duration: 0.35
          };
          this.phase = 'exiting_bed';
        }
        break;
      }

      case 'exiting_bed': {
        if (!this.bedTransition) {
          this.bedTransition = {
            startX: this.x,
            startY: this.y,
            endX: this.room.bed.approachX,
            endY: this.room.floorY,
            elapsed: 0,
            duration: 0.35
          };
        }
        const tr = this.bedTransition;
        tr.elapsed = Math.min(tr.duration, tr.elapsed + safeDt);
        const t = tr.elapsed / tr.duration;
        const ease = 1 - (1 - t) * (1 - t);
        this.x = tr.startX + (tr.endX - tr.startX) * ease;
        this.y = tr.startY + (tr.endY - tr.startY) * ease - Math.sin(t * Math.PI) * 18;

        if (tr.elapsed >= tr.duration) {
          this.bedTransition = null;
          this.x = this.room.bed.approachX;
          this.y = this.room.floorY;
          events.push({ type: 'wake_stretch_done' });
          if (!this._consumePendingAction(events)) {
            this.targetX = this._pickRoamX(55, peers);
            this.facing = this.targetX >= this.x ? 1 : -1;
            this.phase = 'floor_walk';
          }
        }
        break;
      }

      default: {
        this.phase = 'floor_idle';
        this.stateTimer = 1.2;
      }
    }

    return events;
  }

  getRenderPose({ isHappy = false, isEating = false } = {}) {
    if (this.phase === 'sleeping') {
      return {
        pose: 'sleep',
        sleepPose: this.sleepPose,
        expressionHint: isHappy ? 'sleep_happy' : 'sleep',
        shadowY: null
      };
    }

    if (this.phase === 'waking_stretch') {
      return {
        pose: 'stretch_yawn',
        sleepPose: this.sleepPose,
        expressionHint: 'yawn',
        shadowY: null
      };
    }

    if (isEating && !this.currentFurniture) {
      return {
        pose: 'eat',
        sleepPose: this.sleepPose,
        expressionHint: 'happy',
        shadowY: null
      };
    }

    if (isHappy) {
      return {
        pose: 'sit_pet',
        sleepPose: this.sleepPose,
        expressionHint: 'happy',
        shadowY: null
      };
    }

    switch (this.phase) {
      case 'floor_walk':
      case 'approach_furniture':
      case 'on_furniture_walk':
      case 'walking_to_bed':
        return { pose: 'walk', sleepPose: this.sleepPose, expressionHint: null, shadowY: null };
      case 'crouch_jump_up':
      case 'crouch_jump_down':
        return { pose: 'crouch', sleepPose: this.sleepPose, expressionHint: 'normal', shadowY: null };
      case 'jumping_up':
      case 'jumping_down':
      case 'climbing_bed':
      case 'exiting_bed':
        return {
          pose: 'jump',
          sleepPose: this.sleepPose,
          expressionHint: 'normal',
          shadowY: this.room.floorY
        };
      case 'on_furniture_idle':
        return {
          pose: this.furnitureSubPose || 'sit_look',
          sleepPose: this.sleepPose,
          expressionHint: null,
          shadowY: null
        };
      case 'floor_idle':
      default:
        return { pose: 'idle', sleepPose: this.sleepPose, expressionHint: null, shadowY: null };
    }
  }
}
