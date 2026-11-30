export const SITE = {
  whatsapp: '918275582899',
  // 24-hour IST. Index 0 is Sunday. Source: Google Business Profile.
  hours: [
    [10, 23], [10, 22], [10, 22], [10, 22], [10, 23], [10, 23], [10, 23],
  ],
};

// `shape` follows the real fixture in each room. `halo` is the colour of its light.
export const ROOMS = [
  {
    id: 'pod', name: 'The Pod', shape: 'circle', img: '/img/room-pod.webp', pos: '50% 47%', zoom: 1.12,
    wall: '#45443a', halo: '#f1f5a6',
    text: 'A round wooden seat lined with warm light. Lean back into the cushions and let the order take its time.',
    alt: 'A round wooden seating pod at Oliv, lit by a ring of warm light, with three cushions and an OLIV sign',
  },
  {
    id: 'arch', name: 'The Arch', shape: 'arch', img: '/img/room-arch.webp', pos: '44% 40%', zoom: 1,
    wall: '#4d4233', halo: '#dff07a',
    text: 'Soft sofas under a glowing alcove. The writing on the wall says “This must be the place.”',
    alt: 'A glowing arched alcove reading This Must Be The Place, above a sofa and a marble table',
  },
  {
    id: 'pampas', name: 'The Pampas Room', shape: 'wave', img: '/img/room-pampas.webp', pos: '50% 60%', zoom: 1,
    wall: '#651d19', halo: '#ffbe73',
    text: 'Long benches and marble-look tables between red brick and a wall of golden pampas grass. Bring the whole group.',
    alt: 'Dining room with wooden benches, white tabletops, pampas grass artwork and red brick walls',
  },
  {
    id: 'leaf', name: 'The Leaf Wall', shape: 'panel', img: '/img/room-leaf.webp', pos: '50% 60%', zoom: 1,
    wall: '#17301f', halo: '#f6f3dc',
    text: 'Wooden benches and pendant lamps, with leaves climbing the trellis all around you.',
    alt: 'Seating area with wooden benches, pendant lamps and a leaf-covered trellis wall',
  },
  {
    id: 'chandelier', name: 'The Chandelier', shape: 'pill', img: '/img/room-chandelier.webp', pos: '45% 50%', zoom: 1,
    wall: '#364750', halo: '#a5e3f2',
    text: 'Look up. Tier after tier of crystal falls from the ceiling, with two ice-blue lights beside it.',
    alt: 'A tall tiered crystal chandelier with two smaller ice-blue chandeliers',
  },
];

export const DISHES = [
  {
    id: 'fries', lines: ['Loaded', 'Fries'], price: 179, bg: '#e0a636', fg: '#1d1608',
    text: 'Spiced fries under two sauces, shredded beetroot and fresh coriander, with a creamy dip in its own corner.',
    img: '/img/plate-fries.webp', depth: '/img/plate-fries-depth.webp', scale: 1, roll: 1,
  },
  {
    id: 'schezwan', lines: ['Triple', 'Schezwan'], price: 179, bg: '#045242', fg: '#eceee1',
    text: 'Fried rice and noodles tossed together, a ring of crispy noodles and a bowl of hot gravy to pour over it all.',
    img: '/img/plate-schezwan.webp', depth: '/img/plate-schezwan-depth.webp', scale: 1.04, roll: 1,
  },
  {
    id: 'pasta', lines: ['White', 'Sauce'], price: 149, bg: '#7c2420', fg: '#f5ead8',
    text: 'Pasta in a silky white sauce, finished with a heap of grated cheese, cracked pepper and herbs.',
    img: '/img/plate-pasta.webp', depth: '/img/plate-pasta-depth.webp', scale: 1.12, roll: 0.16,
  },
];
