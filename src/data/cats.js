/**
 * Cat roster data (16 playable cats).
 * Stats derive coherently from each cat's 1..10 ratings.
 */
function makeStats({ hp, speed, power, scale = 1.0 }) {
  const speedRatio = (speed - 1) / 9;
  return {
    maxHp: Math.round(44 + hp * 10.4),
    speed: Math.round(230 + speed * 19),
    jumpForce: Math.round(640 + speed * 15),
    power: Number((0.68 + power * 0.06).toFixed(2)),
    lightDamage: Math.round(5 + power * 0.7),
    heavyDamage: Math.round(10 + power * 1.3),
    specialDamage: Math.round(18 + power * 1.8),
    scale,
    lightStartup: Number((0.105 - speedRatio * 0.045).toFixed(3)),
    lightActive: 0.12,
    lightRecovery: Number((0.155 - speedRatio * 0.055).toFixed(3)),
    heavyStartup: Number((0.23 - speedRatio * 0.09).toFixed(3)),
    heavyActive: 0.15,
    heavyRecovery: Number((0.28 - speedRatio * 0.08).toFixed(3))
  };
}

export const CATS = [
  {
    id: 'felina',
    name: 'Felina',
    title: 'Gata Blanca Callejera',
    description: 'Gata blanca equilibrada en todo: ágil, tenaz y letal con su Ráfaga Lunar.',
    overall: 7,
    isBoss: false,
    stats: makeStats({ hp: 7, speed: 7, power: 7, scale: 1.0 }),
    ratings: { hp: 7, speed: 7, power: 7 },
    special: {
      id: 'lunar_slash',
      name: 'Ráfaga Lunar',
      description: 'Desata dos cuchillas de luz lunar plateada que surcan la arena.',
      color: '#4cc9f0'
    },
    appearance: {
      furPrimary: '#fcfbff',
      furSecondary: '#d8d2ea',
      belly: '#ffffff',
      earInner: '#ffa6b8',
      eyeColor: '#24b36b',
      noseColor: '#ff6b8b',
      accessory: 'bandana',
      accessoryColor: '#e63946',
      stripePattern: 'none',
      tailStyle: 'normal',
      bodyWidth: 56,
      bodyHeight: 74,
      altPalette: {
        furPrimary: '#e8f4ff',
        furSecondary: '#b7cde6',
        accessoryColor: '#2a9d8f',
        eyeColor: '#ffd166'
      }
    },
    quotes: {
      intro: [
        '¡Prepárate, que hoy desayuné atún doble!',
        'Nueve vidas... y todas con ganas de pelear.',
        '¡Cuidado con las garras, que recién me hice la manicura!'
      ],
      victory: [
        '¡Miaw-nifico! ¿Alguien vio mi bola de estambre?',
        'Ahora sí, merezco una siesta al sol.',
        '¡Zarpazo limpio y directo al sillón!'
      ]
    }
  },
  {
    id: 'chiquitin',
    name: 'Chiquitín',
    title: 'Torbellino Naranja',
    description: 'Pequeño pero explosivo: golpea rápido y sorprende con su Zarpazo Cohete.',
    overall: 8,
    isBoss: false,
    stats: makeStats({ hp: 8, speed: 8, power: 8, scale: 0.94 }),
    ratings: { hp: 8, speed: 8, power: 8 },
    special: {
      id: 'rocket_claw',
      name: 'Zarpazo Cohete',
      description: 'Se impulsa hacia adelante disparando una garra cohete llameante.',
      color: '#ff8a3d'
    },
    appearance: {
      furPrimary: '#ffaa44',
      furSecondary: '#d66418',
      belly: '#fff6e0',
      earInner: '#ffb3c1',
      eyeColor: '#00b4d8',
      noseColor: '#ff758f',
      accessory: 'bandana',
      accessoryColor: '#3a86ff',
      stripePattern: 'tabby',
      tailStyle: 'normal',
      bodyWidth: 52,
      bodyHeight: 68,
      altPalette: {
        furPrimary: '#f77f00',
        furSecondary: '#9e2a2b',
        accessoryColor: '#ffd166',
        eyeColor: '#80ed99'
      }
    },
    quotes: {
      intro: [
        '¡Chiquito pero picoso, vas a ver mis zarpazos!',
        'No te confíes por mi tamaño... ¡muerdo duro!',
        '¡A que no atrapas mi Zarpazo Cohete!'
      ],
      victory: [
        '¡Ja! ¡El tamaño no gana peleas, michi!',
        '¡Campeón peso pluma del vecindario!',
        '¿Alguien dijo premio de croquetas?'
      ]
    }
  },
  {
    id: 'chanclita',
    name: 'Chanclita',
    title: 'Vaquita Temida',
    description: 'Gata manchada blanco y negro con puntería legendaria de chancla voladora.',
    overall: 8,
    isBoss: false,
    stats: makeStats({ hp: 8, speed: 8, power: 8, scale: 0.99 }),
    ratings: { hp: 8, speed: 8, power: 8 },
    special: {
      id: 'chancla_boom',
      name: 'Chanclazo Volador',
      description: 'Lanza una chancla giratoria con puntería infalible.',
      color: '#ff4d6d'
    },
    appearance: {
      furPrimary: '#fbfaff',
      furSecondary: '#221c30',
      belly: '#ffffff',
      earInner: '#ffa6b8',
      eyeColor: '#4cc9f0',
      noseColor: '#ff7096',
      accessory: 'bell',
      accessoryColor: '#ff4d6d',
      stripePattern: 'cow',
      tailStyle: 'normal',
      bodyWidth: 55,
      bodyHeight: 73,
      altPalette: {
        furPrimary: '#f0eef7',
        furSecondary: '#4a4e69',
        accessoryColor: '#ffd166',
        eyeColor: '#ff9f1c'
      }
    },
    quotes: {
      intro: [
        '¡Pórtate bien o saco la chancla voladora!',
        'Con mis manchitas de vaquita nadie me detiene.',
        '¡Escucha el cascabel... es tu última advertencia!'
      ],
      victory: [
        '¡Chanclazo certero y a dormir!',
        'Muu-cho respeto para la vaquita campeona.',
        '¡Nadie escapa de la chancla de Chanclita!'
      ]
    }
  },
  {
    id: 'simba',
    name: 'Simba',
    title: 'León de Cola Esponjada',
    description: 'Orgulloso gato naranja de melena y cola súper peluda que desata ciclones.',
    overall: 9,
    isBoss: false,
    stats: makeStats({ hp: 9, speed: 9, power: 9, scale: 1.05 }),
    ratings: { hp: 9, speed: 9, power: 9 },
    special: {
      id: 'fur_tornado',
      name: 'Tormenta de Cola',
      description: 'Gira su gigantesca cola peluda creando un tornado dorado.',
      color: '#ffb703'
    },
    appearance: {
      furPrimary: '#ff8c2b',
      furSecondary: '#c7510a',
      belly: '#ffe8bd',
      earInner: '#ff9ebb',
      eyeColor: '#ffb703',
      noseColor: '#e76f51',
      accessory: 'scarf',
      accessoryColor: '#ffd166',
      stripePattern: 'tabby',
      tailStyle: 'fluffy',
      fluffyMane: true,
      bodyWidth: 59,
      bodyHeight: 77,
      altPalette: {
        furPrimary: '#e07a24',
        furSecondary: '#7f3306',
        accessoryColor: '#4cc9f0',
        eyeColor: '#ff4d6d'
      }
    },
    quotes: {
      intro: [
        '¡Contempla la cola más esponjada de toda la arena!',
        'Mi rugido hace temblar hasta los sillones.',
        '¡Un giro de mi cola y sales volando!'
      ],
      victory: [
        '¡Esponjado, elegante e invencible!',
        '¡Ni un nudo en esta cola legendaria!',
        'El rey de la sala ha hablado.'
      ]
    }
  },
  {
    id: 'don_bigotes',
    name: 'Don Bigotes',
    title: 'Caballero del Cartón',
    description: 'Veterano robusto con bigote imponente y golpes pesados de respeto.',
    overall: 8,
    isBoss: false,
    stats: makeStats({ hp: 9, speed: 6, power: 9, scale: 1.12 }),
    ratings: { hp: 9, speed: 6, power: 9 },
    special: {
      id: 'kibble_rain',
      name: 'Lluvia de Croquetas',
      description: 'Invoca una lluvia de croquetas gigantes sobre el rival.',
      color: '#f2b872'
    },
    appearance: {
      furPrimary: '#7d8597',
      furSecondary: '#4a5163',
      belly: '#d8dde8',
      earInner: '#d89aa8',
      eyeColor: '#ffb703',
      noseColor: '#c97b84',
      accessory: 'tophat',
      accessoryColor: '#2b2d42',
      stripePattern: 'tuxedo',
      tailStyle: 'normal',
      mustache: true,
      capeColor: '#7209b7',
      bodyWidth: 66,
      bodyHeight: 80,
      altPalette: {
        furPrimary: '#5c6475',
        furSecondary: '#2d3240',
        accessoryColor: '#8d0801',
        eyeColor: '#ff4d6d'
      }
    },
    quotes: {
      intro: [
        '¡Mis bigotes exigen un duelo con elegancia!',
        'Nadie toca mi caja favorita sin probar mis zarpazos.',
        '¡Hora de la lluvia de croquetas, jovencito!'
      ],
      victory: [
        '¡La experiencia siempre pesa en el cuadrilátero!',
        'Un saludo cordial... desde la cima.',
        '¡Excelente combate, ahora pasen las croquetas!'
      ]
    }
  },
  {
    id: 'monica',
    name: 'Mónica',
    title: 'Emperatriz Naranja (Jefe Final)',
    description: 'Gata naranja imperial y Jefa Final absoluta 10/10. Velocidad fulminante, fuerza suprema y corona real.',
    overall: 10,
    isBoss: true,
    stats: makeStats({ hp: 10, speed: 10, power: 10, scale: 1.12 }),
    ratings: { hp: 10, speed: 10, power: 10 },
    special: {
      id: 'sonic_empress',
      name: 'Maullido Sónico Supremo',
      description: 'Desata una cascada real de ondas sónicas imperiales.',
      color: '#ff4d6d'
    },
    appearance: {
      furPrimary: '#ff7b29',
      furSecondary: '#b83b0a',
      belly: '#fff1cc',
      earInner: '#ffa6c1',
      eyeColor: '#3a86ff',
      noseColor: '#ff4d6d',
      accessory: 'boss_crown',
      accessoryColor: '#ffd166',
      stripePattern: 'tabby',
      tailStyle: 'fluffy',
      bossAura: true,
      capeColor: '#b5173e',
      capeTrim: '#ffd166',
      bodyWidth: 58,
      bodyHeight: 76,
      altPalette: {
        furPrimary: '#ff9f1c',
        furSecondary: '#9d2b06',
        accessoryColor: '#4cc9f0',
        eyeColor: '#ff006e'
      }
    },
    quotes: {
      intro: [
        '¡Arrodíllate ante la Emperatriz Suprema del Maullido!',
        'Llegaste lejos, minino... pero el trono es mío.',
        '¡Sube el volumen, porque nadie sobrevive a mi Maullido Supremo!'
      ],
      victory: [
        '¡10 de 10 en todo! ¡Larga vida a la Reina Mónica!',
        'Ni con nueve vidas podrás contra mi corona.',
        '¡Purr-fección absoluta en el Palacio Lunar!'
      ]
    }
  },
  // --- 10 extra cats scaling from 4/10 to 10/10 ---
  {
    id: 'pelusa',
    name: 'Pelusa',
    title: 'Bola de Sueño (4/10)',
    description: 'Gatita dormilona de 4/10. Tierna y esponjosa, ideal para calentar garras.',
    overall: 4,
    isBoss: false,
    stats: makeStats({ hp: 4, speed: 4, power: 4, scale: 0.92 }),
    ratings: { hp: 4, speed: 4, power: 4 },
    special: {
      id: 'sleepy_yarn',
      name: 'Ovillo Dormilón',
      description: 'Lanza un suave ovillo gigante que rebota dejando estela de sueño.',
      color: '#ffafcc'
    },
    appearance: {
      furPrimary: '#f5dcb8',
      furSecondary: '#d4b483',
      belly: '#fff8ec',
      earInner: '#ffb5c5',
      eyeColor: '#8d5b4c',
      noseColor: '#ff8fab',
      accessory: 'scarf',
      accessoryColor: '#ffafcc',
      stripePattern: 'none',
      tailStyle: 'fluffy',
      bodyWidth: 53,
      bodyHeight: 68,
      altPalette: {
        furPrimary: '#e6ccb2',
        furSecondary: '#b08968',
        accessoryColor: '#a2d2ff'
      }
    },
    quotes: {
      intro: [
        '¿Ya empezó la pelea? *bostezo* ¡Bueno, allá voy!',
        'Prometo no rasguñar muy fuerte... creo.'
      ],
      victory: [
        '¡Gané! ¿Ahora sí puedo volver a mi cojín?',
        '¡Y eso que estaba medio dormida!'
      ]
    }
  },
  {
    id: 'croqueto',
    name: 'Croqueto',
    title: 'Catador Glotón (5/10)',
    description: 'Gato café amante del plato lleno. Aguanta golpes, aunque corre poquito.',
    overall: 5,
    isBoss: false,
    stats: makeStats({ hp: 6, speed: 4, power: 5, scale: 1.04 }),
    ratings: { hp: 6, speed: 4, power: 5 },
    special: {
      id: 'mega_fish',
      name: 'Pescado Gigante',
      description: 'Arroja un enorme salmón giratorio en arco alto que salpica al caer.',
      color: '#ff9f1c'
    },
    appearance: {
      furPrimary: '#b57c4a',
      furSecondary: '#7f4f24',
      belly: '#f5e1c8',
      earInner: '#e8a598',
      eyeColor: '#52b788',
      noseColor: '#d47479',
      accessory: 'bell',
      accessoryColor: '#52b788',
      stripePattern: 'tabby',
      tailStyle: 'normal',
      bodyWidth: 62,
      bodyHeight: 74,
      altPalette: {
        furPrimary: '#9c6644',
        furSecondary: '#582f0e',
        accessoryColor: '#ffd166'
      }
    },
    quotes: {
      intro: [
        'Si gano rápido, llego a la merienda.',
        '¡Cuidado, que hoy comí doble ración!'
      ],
      victory: [
        '¡Victoria con sabor a salmón!',
        '¿Alguien dijo hora de la cena?'
      ]
    }
  },
  {
    id: 'calcetin',
    name: 'Calcetín',
    title: 'Botitas Grises (5/10)',
    description: 'Ágil gato gris con patitas blancas como calcetines limpios.',
    overall: 5,
    isBoss: false,
    stats: makeStats({ hp: 5, speed: 6, power: 4, scale: 0.96 }),
    ratings: { hp: 5, speed: 6, power: 4 },
    special: {
      id: 'sock_sprint',
      name: 'Ráfaga de Huellas',
      description: 'Dispara cuatro huellas veloces rebotando a distintas alturas.',
      color: '#90e0ef'
    },
    appearance: {
      furPrimary: '#8d99ae',
      furSecondary: '#58637a',
      belly: '#edf2f4',
      earInner: '#ffb3c1',
      eyeColor: '#ffd166',
      noseColor: '#ff758f',
      accessory: 'bow',
      accessoryColor: '#4cc9f0',
      stripePattern: 'tuxedo',
      tailStyle: 'normal',
      bodyWidth: 53,
      bodyHeight: 71,
      altPalette: {
        furPrimary: '#6c757d',
        furSecondary: '#343a40',
        accessoryColor: '#ff8a3d'
      }
    },
    quotes: {
      intro: [
        '¡No me pises los calcetines blancos!',
        'Voy saltando de mueble en mueble.'
      ],
      victory: [
        '¡Calcetines impecables y triunfo asegurado!',
        '¡Qué buen estiramiento!'
      ]
    }
  },
  {
    id: 'michi_laser',
    name: 'Michi-Láser',
    title: 'Cazador de Puntos (6/10)',
    description: 'Gato negro con lentes oscuros obsesionado con los rayos láser.',
    overall: 6,
    isBoss: false,
    stats: makeStats({ hp: 5, speed: 7, power: 6, scale: 0.98 }),
    ratings: { hp: 5, speed: 7, power: 6 },
    special: {
      id: 'laser_beam',
      name: 'Rayo Láser Rojo',
      description: 'Dispara un haz láser rojo directo al frente.',
      color: '#ff2a55'
    },
    appearance: {
      furPrimary: '#2b2638',
      furSecondary: '#171321',
      belly: '#4a425e',
      earInner: '#c97b84',
      eyeColor: '#ff2a55',
      noseColor: '#ff758f',
      accessory: 'glasses',
      accessoryColor: '#ff2a55',
      stripePattern: 'none',
      tailStyle: 'normal',
      bodyWidth: 54,
      bodyHeight: 72,
      altPalette: {
        furPrimary: '#3d3454',
        furSecondary: '#201a30',
        accessoryColor: '#4cc9f0'
      }
    },
    quotes: {
      intro: [
        'Objetivo fijado. ¡No te muevas, puntito rojo!',
        'Mis lentes bloquean el brillo de tus excusas.'
      ],
      victory: [
        'Misión cumplida, gato con estilo.',
        '¡Rayo láser 1, rival 0!'
      ]
    }
  },
  {
    id: 'canela',
    name: 'Canela',
    title: 'Cálico de Suerte (7/10)',
    description: 'Gata tricolor equilibrada y astuta con reflejos de jardín.',
    overall: 7,
    isBoss: false,
    stats: makeStats({ hp: 7, speed: 7, power: 7, scale: 0.98 }),
    ratings: { hp: 7, speed: 7, power: 7 },
    special: {
      id: 'spice_spiral',
      name: 'Remolino de Estambre',
      description: 'Lanza un doble espiral giratorio de estambre canela y dorado.',
      color: '#ff9f1c'
    },
    appearance: {
      furPrimary: '#fff3e6',
      furSecondary: '#e76f51',
      patchColor: '#5c3a21',
      belly: '#ffffff',
      earInner: '#ffa6b8',
      eyeColor: '#2ec4b6',
      noseColor: '#ff758f',
      accessory: 'bell',
      accessoryColor: '#ff9f1c',
      stripePattern: 'calico',
      tailStyle: 'normal',
      bodyWidth: 55,
      bodyHeight: 72,
      altPalette: {
        furPrimary: '#f4ece4',
        furSecondary: '#d90429',
        accessoryColor: '#2ec4b6'
      }
    },
    quotes: {
      intro: [
        '¡Tres colores significan triple suerte!',
        '¡Vamos a darle sabor canela a este combate!'
      ],
      victory: [
        '¡Dulce victoria de gato cálico!',
        'La suerte siempre acompaña a Canela.'
      ]
    }
  },
  {
    id: 'pantera',
    name: 'Pantera',
    title: 'Sombra del Callejón (7/10)',
    description: 'Veloz gato azul-negro experto en emboscadas nocturnas.',
    overall: 7,
    isBoss: false,
    stats: makeStats({ hp: 6, speed: 8, power: 7, scale: 1.0 }),
    ratings: { hp: 6, speed: 8, power: 7 },
    special: {
      id: 'shadow_blitz',
      name: 'Embestida Relámpago',
      description: 'Se lanza como rayo sombrío desatando una descarga eléctrica violeta.',
      color: '#9d4edd'
    },
    appearance: {
      furPrimary: '#30344c',
      furSecondary: '#181b2b',
      belly: '#4f5578',
      earInner: '#b56576',
      eyeColor: '#ffd166',
      noseColor: '#9d4edd',
      accessory: 'bandana',
      accessoryColor: '#9d4edd',
      stripePattern: 'none',
      tailStyle: 'normal',
      bodyWidth: 55,
      bodyHeight: 74,
      altPalette: {
        furPrimary: '#243b4a',
        furSecondary: '#101d26',
        accessoryColor: '#4cc9f0'
      }
    },
    quotes: {
      intro: [
        'Cuando parpadees, ya te di tres zarpazos.',
        'La noche pertenece a los michis veloces.'
      ],
      victory: [
        'Silencioso como sombra, letal como pantera.',
        'Nos vemos en la próxima azotea.'
      ]
    }
  },
  {
    id: 'taco',
    name: 'Taco',
    title: 'Gato Picante (8/10)',
    description: 'Atigrado dorado con carácter fuerte y golpes bien sazonados.',
    overall: 8,
    isBoss: false,
    stats: makeStats({ hp: 8, speed: 7, power: 9, scale: 1.03 }),
    ratings: { hp: 8, speed: 7, power: 9 },
    special: {
      id: 'chili_fireball',
      name: 'Bola Picante',
      description: 'Dispara una esfera de fuego picante con estela ardiente.',
      color: '#ff5400'
    },
    appearance: {
      furPrimary: '#f4a261',
      furSecondary: '#c1491b',
      belly: '#ffe8cc',
      earInner: '#ffa69e',
      eyeColor: '#2a9d8f',
      noseColor: '#e76f51',
      accessory: 'bandana',
      accessoryColor: '#2a9d8f',
      stripePattern: 'tabby',
      tailStyle: 'normal',
      bodyWidth: 58,
      bodyHeight: 75,
      altPalette: {
        furPrimary: '#e9c46a',
        furSecondary: '#9b2226',
        accessoryColor: '#e63946'
      }
    },
    quotes: {
      intro: [
        '¡Esto viene con salsa extra picante!',
        '¡Agárrate, que mis zarpazos sí enchilan!'
      ],
      victory: [
        '¡Con todo y cilantro! ¡Triunfo sabroso!',
        '¡Que pase el siguiente retador!'
      ]
    }
  },
  {
    id: 'duquesa',
    name: 'Duquesa',
    title: 'Siamés Real (9/10)',
    description: 'Siamés ultra veloz y elegante cuyos maullidos resuenan en todo el techo.',
    overall: 9,
    isBoss: false,
    stats: makeStats({ hp: 8, speed: 10, power: 9, scale: 0.98 }),
    ratings: { hp: 8, speed: 10, power: 9 },
    special: {
      id: 'velvet_scream',
      name: 'Aullido de Terciopelo',
      description: 'Emite tres ondas diamante violetas acompañadas de notas musicales.',
      color: '#b5179e'
    },
    appearance: {
      furPrimary: '#f3e5d0',
      furSecondary: '#593d2b',
      belly: '#fff8ef',
      earInner: '#e29578',
      eyeColor: '#00b4d8',
      noseColor: '#593d2b',
      accessory: 'bow',
      accessoryColor: '#b5179e',
      stripePattern: 'siamese',
      tailStyle: 'normal',
      bodyWidth: 54,
      bodyHeight: 74,
      altPalette: {
        furPrimary: '#e6d7c3',
        furSecondary: '#3d2b1f',
        accessoryColor: '#ff4d6d'
      }
    },
    quotes: {
      intro: [
        'Qué falta de etiqueta... tendré que educarte.',
        '¡Nadie iguala mi velocidad de pasarela!'
      ],
      victory: [
        'Elegancia pura de principio a fin.',
        'Puedes retirarte, plebeyo.'
      ]
    }
  },
  {
    id: 'tigreton',
    name: 'Tigretón',
    title: 'Coloso Atigrado (9/10)',
    description: 'Enorme gato tigre de cola esponjada, vida máxima y furia imparable.',
    overall: 9,
    isBoss: false,
    stats: makeStats({ hp: 10, speed: 8, power: 9, scale: 1.1 }),
    ratings: { hp: 10, speed: 8, power: 9 },
    special: {
      id: 'seismic_pounce',
      name: 'Salto Sísmico',
      description: 'Da un salto aplastante que levanta tres pilares sísmicos en el suelo.',
      color: '#ff6d00'
    },
    appearance: {
      furPrimary: '#f3722c',
      furSecondary: '#7a2500',
      belly: '#ffe5c4',
      earInner: '#ff9ebb',
      eyeColor: '#ffd166',
      noseColor: '#d90429',
      accessory: 'bandana',
      accessoryColor: '#d90429',
      stripePattern: 'tabby',
      tailStyle: 'fluffy',
      fluffyMane: true,
      bodyWidth: 64,
      bodyHeight: 79,
      altPalette: {
        furPrimary: '#f9844a',
        furSecondary: '#4a1800',
        accessoryColor: '#4cc9f0'
      }
    },
    quotes: {
      intro: [
        '¡Ruge como tigre o sal de mi camino!',
        '¡Cada zarpazo mío vale por tres!'
      ],
      victory: [
        '¡Fuerza felina sin límites!',
        '¡El más fiero del torneo!'
      ]
    }
  },
  {
    id: 'nube',
    name: 'El Emperador Nube',
    title: 'Leyenda Celestial (10/10)',
    description: 'Gato mítico 10/10 envuelto en aura celeste. Rival supremo en duelos de élite.',
    overall: 10,
    isBoss: false,
    stats: makeStats({ hp: 10, speed: 10, power: 10, scale: 1.06 }),
    ratings: { hp: 10, speed: 10, power: 10 },
    special: {
      id: 'cosmic_nova',
      name: 'Nova Celestial',
      description: 'Invoca una estrella cósmica radiante que irradia energía celeste.',
      color: '#4cc9f0'
    },
    appearance: {
      furPrimary: '#cfe8ff',
      furSecondary: '#7098c9',
      belly: '#ffffff',
      earInner: '#ffc2d4',
      eyeColor: '#ffd166',
      noseColor: '#ff8fab',
      accessory: 'halo',
      accessoryColor: '#ffd166',
      stripePattern: 'none',
      tailStyle: 'fluffy',
      fluffyMane: true,
      bodyWidth: 59,
      bodyHeight: 76,
      altPalette: {
        furPrimary: '#e2d4ff',
        furSecondary: '#866ec7',
        accessoryColor: '#4cc9f0'
      }
    },
    quotes: {
      intro: [
        'Descendí de las nubes para probar tus reflejos.',
        '¡Prepárate para enfrentar el poder 10 de 10!'
      ],
      victory: [
        'La serenidad siempre vence al caos.',
        '¡Asciende de nuevo cuando seas más fuerte!'
      ]
    }
  }
];

export function getCatById(id) {
  return CATS.find((cat) => cat.id === id) || CATS[0];
}
