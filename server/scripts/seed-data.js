// Fictional demo data. Restaurant names, people, phones and merchant numbers are made up.
// Merchant numbers are obvious placeholders: each real restaurant enters its own public
// merchant number in the Admin Portal (A10 settings). Prices are integer cents (USD).

const hours = (open, close, closedDays = []) =>
  [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open, close, closed: closedDays.includes(day) }));

const restaurants = [
  {
    key: 'barwaaqo',
    name: 'Barwaaqo Kitchen',
    description: 'Home-style Somali rice, pasta and soups, cooked fresh every day.',
    cuisines: ['somali'],
    phone: '+252634100001',
    address: { district: 'Sheikh Osman', street: 'Road 1', landmark: 'Near the main mosque' },
    openingHours: hours('07:00', '23:00'),
    isFeatured: true,
    rating: 4.7,
    fulfillment: {
      pickupEnabled: true,
      deliveryEnabled: true,
      deliveryFeeCents: 100,
      minOrderCents: 300,
      avgPrepMinutes: 25,
      deliveryAreaNote: 'Sheikh Osman, Central Borama and Qoorgaab',
    },
    paymentMethods: {
      zaad: { enabled: true, merchantNumber: 'DEMO-ZAAD-101' },
      edahab: { enabled: true, merchantNumber: 'DEMO-EDAHAB-101' },
      cash: { enabled: true },
    },
    menu: {
      'Rice dishes': [
        [
          'Bariis iskukaris with goat meat',
          'Spiced rice with tender hilib ari, banana on the side.',
          500,
        ],
        ['Bariis with camel meat', 'Spiced rice with slow-cooked hilib geel.', 600],
        ['Federation', 'Half rice, half pasta, with chicken and sauce.', 450],
      ],
      Pasta: [
        ['Baasto with beef suqaar', 'Pasta with diced beef, peppers and onion.', 400],
        ['Baasto with chicken', 'Pasta in tomato sauce with chicken.', 380],
      ],
      'Soups & sides': [
        ['Maraq', 'Meat soup with fresh lime.', 200],
        ['Sambuusa (3 pcs)', 'Crispy pastries filled with spiced meat.', 100],
        ['Muufo with hilib', 'Flatbread with stewed meat.', 350],
      ],
      Drinks: [
        ['Fresh mango juice', 'Fresh cambe, no added water.', 150],
        ['Shaah', 'Somali spiced tea.', 50],
        ['Lemon & mint juice', 'Fresh and cold.', 150],
      ],
    },
  },
  {
    key: 'naasa',
    name: 'Naasa Hablood Grill',
    description: 'Charcoal grill, suqaar and fresh sabaayad.',
    cuisines: ['grill', 'somali'],
    phone: '+252634100002',
    address: {
      district: 'Central Borama',
      street: 'Hargeisa Road',
      landmark: 'Opposite the old market',
    },
    openingHours: hours('11:00', '23:30'),
    isFeatured: true,
    rating: 4.5,
    fulfillment: {
      pickupEnabled: true,
      deliveryEnabled: true,
      deliveryFeeCents: 150,
      minOrderCents: 400,
      avgPrepMinutes: 30,
    },
    paymentMethods: {
      zaad: { enabled: true, merchantNumber: 'DEMO-ZAAD-102' },
      edahab: { enabled: false },
      cash: { enabled: true },
    },
    menu: {
      Grill: [
        ['Grilled chicken quarter with fries', 'Charcoal chicken with fries and salad.', 400],
        ['Mixed grill platter', 'Chicken, goat and beef, for two.', 900],
        ['Goat ribs', 'Hilib ari dubban with rice or fries.', 700],
      ],
      Suqaar: [
        ['Suqaar with sabaayad', 'Diced beef with peppers and two sabaayad.', 300, 350],
        ['Camel suqaar', 'Diced hilib geel with onion and spices.', 450],
      ],
      Sides: [
        ['Fries', 'Crispy potato fries.', 150],
        ['Salad', 'Tomato, cucumber, onion and lime.', 100],
        ['Sabaayad (2 pcs)', 'Soft layered flatbread.', 80],
      ],
      Drinks: [
        ['Soda', 'Cold bottle.', 60],
        ['Water', 'Small bottle.', 30],
      ],
    },
  },
  {
    key: 'cadaado',
    name: 'Cadaado Café',
    description: 'Evening café: shaah, qaxwo and snacks until late.',
    cuisines: ['cafe'],
    phone: '+252634100003',
    address: {
      district: 'Qoorgaab',
      street: 'University Road',
      landmark: 'Next to the Qoorgaab roundabout',
    },
    openingHours: hours('16:00', '01:00'),
    isFeatured: false,
    rating: 4.3,
    fulfillment: {
      pickupEnabled: true,
      deliveryEnabled: true,
      deliveryFeeCents: 100,
      minOrderCents: 200,
      avgPrepMinutes: 15,
    },
    paymentMethods: {
      zaad: { enabled: false },
      edahab: { enabled: true, merchantNumber: 'DEMO-EDAHAB-103' },
      cash: { enabled: true },
    },
    menu: {
      'Coffee & tea': [
        ['Shaah', 'Somali spiced tea.', 50],
        ['Shaah with milk', 'Spiced milk tea.', 60],
        ['Qaxwo', 'Somali coffee with cardamom.', 70],
        ['Cappuccino', 'Espresso with steamed milk.', 200],
      ],
      Snacks: [
        ['Sambuusa (3 pcs)', 'Meat or vegetable.', 100],
        ['Bajiye (6 pcs)', 'Bean fritters with chutney.', 100],
      ],
      Cakes: [
        ['Halwo plate', 'Traditional halwo, cut to share.', 150, 200],
        ['Cake slice', 'Vanilla or chocolate.', 180],
      ],
    },
  },
  {
    key: 'hiddo',
    name: 'Hiddo Breakfast House',
    description: 'Canjeero, laxoox and beer for an early start.',
    cuisines: ['breakfast', 'somali'],
    phone: '+252634100004',
    address: {
      district: 'Haddi',
      street: 'Airport Road',
      landmark: 'Behind the Haddi market',
    },
    openingHours: hours('05:30', '12:00'),
    isFeatured: true,
    rating: 4.6,
    fulfillment: {
      pickupEnabled: true,
      deliveryEnabled: true,
      deliveryFeeCents: 50,
      minOrderCents: 200,
      avgPrepMinutes: 15,
    },
    paymentMethods: {
      zaad: { enabled: true, merchantNumber: 'DEMO-ZAAD-104' },
      edahab: { enabled: false },
      cash: { enabled: true },
    },
    menu: {
      'Breakfast plates': [
        ['Canjeero with beer', 'Canjeero with fried liver and onion.', 250],
        ['Canjeero with suqaar', 'Canjeero with diced beef.', 300],
        ['Foul with bread', 'Stewed beans with olive oil.', 200],
        ['Eggs with sabaayad', 'Scrambled eggs, tomato and onion.', 220],
      ],
      Breads: [
        ['Laxoox with honey & ghee', 'Spongy laxoox, honey and subag.', 150],
        ['Muufo with honey', 'Warm muufo bread.', 120],
      ],
      Drinks: [
        ['Shaah', 'Somali spiced tea.', 50],
        ['Milk tea', 'Shaah with fresh milk.', 60],
        ['Fresh orange juice', 'Squeezed to order.', 150],
      ],
    },
  },
  {
    key: 'dhalanteed',
    name: 'Dhalanteed Burgers',
    description: 'Burgers, wings and shawarma.',
    cuisines: ['fast_food'],
    phone: '+252634100005',
    address: { district: 'Hayayaabe', street: 'Road 3', landmark: 'Near Hayayaabe school' },
    openingHours: hours('12:00', '00:00'),
    isFeatured: false,
    rating: 4.2,
    fulfillment: {
      pickupEnabled: true,
      deliveryEnabled: true,
      deliveryFeeCents: 100,
      minOrderCents: 300,
      avgPrepMinutes: 20,
    },
    paymentMethods: {
      zaad: { enabled: true, merchantNumber: 'DEMO-ZAAD-105' },
      edahab: { enabled: true, merchantNumber: 'DEMO-EDAHAB-105' },
      cash: { enabled: true },
    },
    menu: {
      Burgers: [
        ['Beef burger with fries', 'Beef patty, lettuce, tomato, fries.', 450],
        ['Cheese burger', 'Double cheese, pickles, fries.', 500, 600],
        ['Chicken burger', 'Crispy chicken, garlic sauce.', 420],
      ],
      Chicken: [
        ['Chicken wings (6 pcs)', 'Spicy or BBQ.', 400],
        ['Shawarma wrap', 'Chicken shawarma with garlic sauce.', 300],
      ],
      Sides: [
        ['Fries', 'Crispy fries.', 150],
        ['Onion rings', 'Battered onion rings.', 180],
      ],
      Drinks: [
        ['Soda', 'Cold can.', 60],
        ['Milkshake', 'Vanilla, chocolate or strawberry.', 250],
      ],
    },
  },
  {
    key: 'geedcambe',
    name: 'Geed Cambe Juice Bar',
    description: 'Fresh juices, smoothies and cold desserts.',
    cuisines: ['juice_desserts'],
    phone: '+252634100006',
    address: { district: 'Sheikh Osman', street: 'Road 5', landmark: 'Next to the blue pharmacy' },
    openingHours: hours('09:00', '22:00'),
    isFeatured: false,
    rating: 4.4,
    fulfillment: {
      pickupEnabled: true,
      deliveryEnabled: false,
      deliveryFeeCents: 0,
      minOrderCents: 0,
      avgPrepMinutes: 10,
    },
    paymentMethods: {
      zaad: { enabled: true, merchantNumber: 'DEMO-ZAAD-106' },
      edahab: { enabled: false },
      cash: { enabled: true },
    },
    menu: {
      'Fresh juices': [
        ['Fresh mango juice', 'Cambe, no added water.', 150],
        ['Papaya juice', 'Fresh papaya.', 150],
        ['Avocado juice', 'Thick avocado with a little honey.', 200],
        ['Mixed fruit cocktail', 'Layered mango, avocado and papaya.', 200, 250],
      ],
      Smoothies: [['Banana smoothie', 'Banana, milk and dates.', 220]],
      Desserts: [
        ['Fruit salad', 'Seasonal fruit with cream.', 200],
        ['Ice cream cup', 'Two scoops.', 150],
        ['Halwo plate', 'Traditional halwo.', 150],
      ],
    },
  },
];

const customers = [
  {
    name: 'Amina Yusuf',
    phone: '+252634000001',
    email: 'amina@example.test',
    address: {
      label: 'Home',
      district: 'Sheikh Osman',
      landmark: 'Near the main mosque',
      notes: 'Blue gate',
    },
  },
  {
    name: 'Hodan Ali',
    phone: '+252634000002',
    address: { label: 'Home', district: 'Central Borama', landmark: 'Behind the old market' },
  },
  {
    name: 'Abdirahman Farah',
    phone: '+252634000003',
    email: 'abdirahman@example.test',
    address: { label: 'Office', district: 'Qoorgaab', landmark: 'Amoud University main gate' },
  },
  {
    name: 'Khadar Muse',
    phone: '+252654000004',
    address: { label: 'Home', district: 'Haddi', landmark: 'Near the market' },
  },
  {
    name: 'Sahra Jama',
    phone: '+252634000005',
    address: { label: 'Home', district: 'Hayayaabe', landmark: 'Next to the school' },
  },
  {
    name: 'Mustafe Ismail',
    phone: '+252654000006',
    address: { label: 'Home', district: 'Sheikh Osman', landmark: 'Opposite the blue pharmacy' },
  },
  {
    name: 'Ayaan Warsame',
    phone: '+252634000007',
    address: { label: 'Home', district: 'Sheikh Makahil', landmark: 'Near the water tank' },
  },
  {
    name: 'Liban Hassan',
    phone: '+252634000008',
    address: { label: 'Office', district: 'Central Borama', landmark: 'Hargeisa Road, 2nd floor' },
  },
];

module.exports = { restaurants, customers };
