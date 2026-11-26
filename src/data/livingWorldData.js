// Easy-to-edit data for San Miguel shops, schedules, stock & neighborhood NPCs

export const SHOPS_DATA = [
  {
    id: 'rocio',
    name: 'Rocío Carnicería & Granja',
    x: 72,
    z: 5.5, // right at Rocío's front entrance
    openPeriods: ['manana', 'tarde'],
    cash: 2400,
    stock: { carne: 4, pollo: 3 },
    maxStock: 8,
    supplyItem: 'cajon_carne',
    supplyReward: 450,
    isSupplier: false
  },
  {
    id: 'kangaroo',
    name: 'Kangaroo Fight & Fitness',
    x: 180,
    z: -14, // right at Kangaroo's Tribulato entrance
    openPeriods: ['manana', 'tarde', 'noche'],
    cash: 3200,
    stock: { bebidas: 5, suplementos: 3 },
    maxStock: 8,
    supplyItem: 'pack_bebidas',
    supplyReward: 500,
    isSupplier: false
  },
  {
    id: 'proveedor_espana',
    name: 'Proveedor Mayorista España',
    x: 42,
    z: 86, // España & Vicente López corner
    openPeriods: ['manana', 'tarde'],
    cash: 9000,
    stock: { cajon_carne: 20, pack_bebidas: 20, mercaderia: 20 },
    maxStock: 20,
    isSupplier: true
  },
  {
    id: 'kiosco_nocturno',
    name: 'Kiosco 24hs Tribulato',
    x: 150,
    z: 6, // Tribulato & Rosetti
    openPeriods: ['tarde', 'noche', 'madrugada'],
    cash: 1800,
    stock: { snacks: 3, agua: 4 },
    maxStock: 8,
    supplyItem: 'mercaderia',
    supplyReward: 380,
    isSupplier: false
  }
];

export const NPCS_DATA = [
  {
    id: 'npc_martina',
    name: 'Martina',
    role: 'Vecina de Rosetti',
    trait: 'buena_onda',
    shirtColor: 0xe11d48,
    home: { x: -20, z: 6.5 },
    schedule: { manana: 'rocio', tarde: 'kangaroo', noche: 'home', madrugada: 'home' }
  },
  {
    id: 'npc_carlos',
    name: 'Carlos',
    role: 'Oficinista apurado',
    trait: 'apurado',
    shirtColor: 0x0284c7,
    home: { x: 25, z: 6.5 },
    schedule: { manana: 'proveedor_espana', tarde: 'rocio', noche: 'kiosco_nocturno', madrugada: 'home' }
  },
  {
    id: 'npc_norma',
    name: 'Doña Norma',
    role: 'Jubilada del barrio',
    trait: 'charlatan',
    shirtColor: 0x9333ea,
    home: { x: -34, z: 86 },
    schedule: { manana: 'rocio', tarde: 'rocio', noche: 'home', madrugada: 'home' }
  },
  {
    id: 'npc_lucas',
    name: 'Lucas',
    role: 'Entrenador / Atleta',
    trait: 'buena_onda',
    shirtColor: 0x16a34a,
    home: { x: 146, z: 16 },
    schedule: { manana: 'kangaroo', tarde: 'kangaroo', noche: 'kiosco_nocturno', madrugada: 'home' }
  },
  {
    id: 'npc_hector',
    name: 'Héctor',
    role: 'Remisero de Tribulato',
    trait: 'quejoso',
    shirtColor: 0xd97706,
    home: { x: 148, z: 68 },
    schedule: { manana: 'kiosco_nocturno', tarde: 'proveedor_espana', noche: 'kiosco_nocturno', madrugada: 'kiosco_nocturno' }
  },
  {
    id: 'npc_sofia',
    name: 'Sofía',
    role: 'Estudiante',
    trait: 'apurado',
    shirtColor: 0xec4899,
    home: { x: 14, z: 86 },
    schedule: { manana: 'proveedor_espana', tarde: 'kangaroo', noche: 'kiosco_nocturno', madrugada: 'home' }
  },
  {
    id: 'npc_diego',
    name: 'Diego',
    role: 'Vecino de España',
    trait: 'charlatan',
    shirtColor: 0x0d9488,
    home: { x: 48, z: 32 },
    schedule: { manana: 'rocio', tarde: 'kiosco_nocturno', noche: 'kangaroo', madrugada: 'home' }
  },
  {
    id: 'npc_roberto',
    name: 'Roberto',
    role: 'Sereno nocturno',
    trait: 'quejoso',
    shirtColor: 0x475569,
    home: { x: -46, z: 46 },
    schedule: { manana: 'home', tarde: 'rocio', noche: 'kiosco_nocturno', madrugada: 'kiosco_nocturno' }
  }
];
