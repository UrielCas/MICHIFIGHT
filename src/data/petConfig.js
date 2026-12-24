export const PET_SAVE_KEY = 'michifight_pet_save_v1';

/**
 * Only the 5 cozy Mi Michi cats, unlocked every 3 household levels.
 */
export const PET_CATS = [
  {
    id: 'simba',
    unlockLevel: 1,
    tag: 'Inicial',
    cozyNote: 'Le encanta que le cepillen su cola súper esponjada.'
  },
  {
    id: 'chiquitin',
    unlockLevel: 3,
    tag: 'Nivel 3',
    cozyNote: 'Pide mimos y croquetas después de jugar.'
  },
  {
    id: 'felina',
    unlockLevel: 6,
    tag: 'Nivel 6',
    cozyNote: 'Blanquita, elegante y fan de las siestas al sol.'
  },
  {
    id: 'monica',
    unlockLevel: 9,
    tag: 'Nivel 9',
    cozyNote: 'Hasta una jefa naranja disfruta de caricias reales.'
  },
  {
    id: 'chanclita',
    unlockLevel: 12,
    tag: 'Especial • Nvl 12',
    cozyNote: 'La vaquita consentida de toda la casita.'
  }
];

export const PET_FOODS = [
  {
    id: 'kibble',
    name: 'Croquetas',
    icon: '🥣',
    price: 8,
    hunger: 22,
    happiness: 6,
    xp: 10,
    desc: 'Crujientes y económicas'
  },
  {
    id: 'tuna',
    name: 'Atún Fresco',
    icon: '🐟',
    price: 18,
    hunger: 42,
    happiness: 16,
    xp: 20,
    desc: 'Su plato favorito'
  },
  {
    id: 'churu',
    name: 'Churu Premio',
    icon: '🍡',
    price: 32,
    hunger: 32,
    happiness: 34,
    xp: 34,
    desc: '¡Premio cremoso especial!'
  }
];

export function xpRequiredForLevel(level) {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(50 + (safeLevel - 1) * 20);
}

export function getPetCatMeta(catId) {
  return PET_CATS.find((c) => c.id === catId) || PET_CATS[0];
}

export function getPetFoodById(foodId) {
  return PET_FOODS.find((f) => f.id === foodId) || null;
}

export const PET_MESSAGES = {
  petted: [
    '¡Prrrrr! Qué caricias tan ricas.',
    '¡Ronroneo feliz activado!',
    '¡Más mimos en las orejitas!'
  ],
  fed: [
    '¡Ñam ñam! Estaba delicioso.',
    '¡Panza llena, michi contento!',
    '¡Gracias por la comidita!'
  ],
  poopCleaned: [
    '¡Piso reluciente! +Monedas y XP.',
    '¡Qué limpio quedó el cuarto!'
  ],
  bedCleaned: [
    '¡Camita esponjada y limpia!',
    '¡Ahora descansará mucho mejor!'
  ],
  sleeping: '¡Shhh... está tomando una siesta!',
  happyBonus: '¡Tu michi está radiante! Bono de cuidado'
};
