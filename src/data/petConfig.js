export const PET_SAVE_KEY = 'michifight_pet_save_v1';

/**
 * Only the 5 cozy Mi Michi cats, unlocked every 3 household levels.
 */
export const PET_CATS = [
  {
    id: 'simba',
    unlockLevel: 1,
    tag: 'Inicial',
    defaultRoomId: 'living_room',
    voicePitch: 0.94,
    cozyNote: 'Le encanta que le cepillen su cola súper esponjada.'
  },
  {
    id: 'chiquitin',
    unlockLevel: 3,
    tag: 'Nivel 3',
    defaultRoomId: 'playroom',
    voicePitch: 1.24,
    cozyNote: 'Pide mimos y croquetas después de jugar.'
  },
  {
    id: 'felina',
    unlockLevel: 6,
    tag: 'Nivel 6',
    defaultRoomId: 'sunny_patio',
    voicePitch: 1.12,
    cozyNote: 'Blanquita, elegante y fan de las siestas al sol.'
  },
  {
    id: 'monica',
    unlockLevel: 9,
    tag: 'Nivel 9',
    defaultRoomId: 'night_bedroom',
    voicePitch: 1.04,
    cozyNote: 'Hasta una jefa naranja disfruta de caricias reales.'
  },
  {
    id: 'chanclita',
    unlockLevel: 12,
    tag: 'Especial • Nvl 12',
    defaultRoomId: 'kitchen',
    voicePitch: 1.16,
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

export const PET_SLEEP_POSES = [
  'curl',
  'stretch_side',
  'belly_up',
  'face_paw',
  'knead_settle'
];

export const DEFAULT_PET_ROOM_ID = 'living_room';
export const MAX_CATS_PER_ROOM = 2;

export const PET_NEED_BUBBLES = {
  hunger: '🍖',
  energy: '💤',
  clean: '💩',
  happiness: '❤️'
};

export const PET_ROOMS = [
  {
    id: 'living_room',
    name: 'Sala Acogedora',
    icon: '🛋️',
    desc: 'Sillón cálido, repisa y rascador',
    floorY: 435,
    roamBounds: { minX: 185, maxX: 565 },
    bowl: {
      x: 612,
      y: 435,
      hitRect: { x: 582, y: 404, w: 64, h: 44 }
    },
    bed: {
      x: 768,
      y: 435,
      sleepY: 416,
      approachX: 645,
      facing: -1,
      hitRect: { x: 660, y: 368, w: 215, h: 90 }
    },
    furniture: [
      {
        id: 'cat_tower',
        label: 'Torre rascador',
        surfaceY: 274,
        minX: 82,
        maxX: 152,
        centerX: 117,
        baseApproachX: 192,
        hitRect: { x: 64, y: 248, w: 112, h: 192 },
        sitBias: 0.72
      },
      {
        id: 'sofa',
        label: 'Sillón',
        surfaceY: 344,
        minX: 325,
        maxX: 515,
        centerX: 420,
        baseApproachX: 420,
        hitRect: { x: 288, y: 292, w: 266, h: 146 },
        sitBias: 0.55
      },
      {
        id: 'low_shelf',
        label: 'Repisa',
        surfaceY: 222,
        minX: 562,
        maxX: 672,
        centerX: 617,
        baseApproachX: 555,
        hitRect: { x: 536, y: 196, w: 164, h: 54 },
        sitBias: 0.8
      }
    ]
  },
  {
    id: 'night_bedroom',
    name: 'Cuarto Nocturno',
    icon: '🌙',
    desc: 'Cama mullida, lamparita y luna',
    floorY: 435,
    roamBounds: { minX: 175, maxX: 545 },
    bowl: {
      x: 472,
      y: 435,
      hitRect: { x: 442, y: 404, w: 64, h: 44 }
    },
    bed: {
      x: 760,
      y: 435,
      sleepY: 396,
      approachX: 632,
      facing: -1,
      hitRect: { x: 642, y: 344, w: 244, h: 112 }
    },
    furniture: [
      {
        id: 'window_bench',
        label: 'Banca de ventana',
        surfaceY: 334,
        minX: 138,
        maxX: 282,
        centerX: 210,
        baseApproachX: 255,
        hitRect: { x: 112, y: 308, w: 198, h: 130 },
        sitBias: 0.82,
        lookAtWindow: true
      },
      {
        id: 'high_shelf',
        label: 'Estante alto',
        surfaceY: 226,
        minX: 362,
        maxX: 482,
        centerX: 422,
        baseApproachX: 422,
        hitRect: { x: 336, y: 202, w: 172, h: 50 },
        sitBias: 0.85
      },
      {
        id: 'nightstand',
        label: 'Mesita de noche',
        surfaceY: 358,
        minX: 552,
        maxX: 596,
        centerX: 574,
        baseApproachX: 522,
        hitRect: { x: 538, y: 340, w: 96, h: 98 },
        sitBias: 0.78
      }
    ]
  },
  {
    id: 'sunny_patio',
    name: 'Patio Soleado',
    icon: '🌿',
    desc: 'Plantas, cajita y cielo luminoso',
    floorY: 435,
    roamBounds: { minX: 180, maxX: 585 },
    bowl: {
      x: 486,
      y: 435,
      hitRect: { x: 456, y: 404, w: 64, h: 44 }
    },
    bed: {
      x: 772,
      y: 435,
      sleepY: 416,
      approachX: 650,
      facing: -1,
      hitRect: { x: 668, y: 368, w: 208, h: 90 }
    },
    furniture: [
      {
        id: 'patio_sofa',
        label: 'Sillón de patio',
        surfaceY: 346,
        minX: 118,
        maxX: 274,
        centerX: 196,
        baseApproachX: 242,
        hitRect: { x: 92, y: 294, w: 208, h: 144 },
        sitBias: 0.6
      },
      {
        id: 'cardboard_box',
        label: 'Caja de cartón',
        surfaceY: 374,
        minX: 348,
        maxX: 438,
        centerX: 393,
        baseApproachX: 393,
        hitRect: { x: 326, y: 354, w: 134, h: 84 },
        sitBias: 0.78
      },
      {
        id: 'patio_table',
        label: 'Mesita de madera',
        surfaceY: 338,
        minX: 522,
        maxX: 610,
        centerX: 566,
        baseApproachX: 538,
        hitRect: { x: 498, y: 318, w: 138, h: 120 },
        sitBias: 0.72
      }
    ]
  },
  {
    id: 'kitchen',
    name: 'Cocina Gatuna',
    icon: '🍽️',
    desc: 'Barra, refri, despensa y platos',
    floorY: 435,
    roamBounds: { minX: 185, maxX: 555 },
    bowl: {
      x: 590,
      y: 435,
      hitRect: { x: 550, y: 402, w: 86, h: 46 }
    },
    bed: {
      x: 774,
      y: 435,
      sleepY: 416,
      approachX: 654,
      facing: -1,
      hitRect: { x: 670, y: 368, w: 208, h: 90 }
    },
    furniture: [
      {
        id: 'fridge_top',
        label: 'Refri',
        surfaceY: 232,
        minX: 74,
        maxX: 156,
        centerX: 115,
        baseApproachX: 198,
        hitRect: { x: 56, y: 208, w: 122, h: 228 },
        sitBias: 0.85
      },
      {
        id: 'kitchen_counter',
        label: 'Barra de cocina',
        surfaceY: 322,
        minX: 274,
        maxX: 492,
        centerX: 383,
        baseApproachX: 383,
        hitRect: { x: 246, y: 306, w: 278, h: 130 },
        sitBias: 0.6
      },
      {
        id: 'treat_shelf',
        label: 'Repisa baja',
        surfaceY: 238,
        minX: 562,
        maxX: 672,
        centerX: 617,
        baseApproachX: 550,
        hitRect: { x: 540, y: 214, w: 156, h: 52 },
        sitBias: 0.8
      }
    ]
  },
  {
    id: 'playroom',
    name: 'Cuarto de Juegos',
    icon: '🧶',
    desc: 'Repisas altas, túnel y ventanal',
    floorY: 435,
    roamBounds: { minX: 180, maxX: 560 },
    bowl: {
      x: 586,
      y: 435,
      hitRect: { x: 556, y: 404, w: 64, h: 44 }
    },
    bed: {
      x: 774,
      y: 435,
      sleepY: 416,
      approachX: 652,
      facing: -1,
      hitRect: { x: 670, y: 368, w: 208, h: 90 }
    },
    furniture: [
      {
        id: 'climb_step_low',
        label: 'Repisa de salto',
        surfaceY: 296,
        minX: 98,
        maxX: 212,
        centerX: 155,
        baseApproachX: 195,
        hitRect: { x: 78, y: 274, w: 154, h: 48 },
        sitBias: 0.75,
        lookAtWindow: true
      },
      {
        id: 'cat_tunnel',
        label: 'Túnel de juegos',
        surfaceY: 366,
        minX: 356,
        maxX: 484,
        centerX: 420,
        baseApproachX: 420,
        hitRect: { x: 332, y: 348, w: 176, h: 88 },
        sitBias: 0.65
      },
      {
        id: 'climb_step_high',
        label: 'Repisa alta',
        surfaceY: 218,
        minX: 554,
        maxX: 674,
        centerX: 614,
        baseApproachX: 555,
        hitRect: { x: 534, y: 196, w: 162, h: 48 },
        sitBias: 0.85,
        lookAtWindow: true
      }
    ]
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

export function getPetRoomById(roomId) {
  return PET_ROOMS.find((r) => r.id === roomId) || PET_ROOMS[0];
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
  goingToBed: 'Yendo a su camita para descansar... 🌙',
  wokeStretch: '¡A estirarse! Buenos días, michi ☀️',
  roomChanged: '¡Qué linda habitación! 🏡',
  jumpedUp: '¡Hop! ¡Subió a descansar!',
  happyBonus: '¡Tu michi está radiante! Bono de cuidado'
};
