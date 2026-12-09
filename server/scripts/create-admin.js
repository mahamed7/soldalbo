/* eslint-disable no-console */
/**
 * Creates a restaurant admin (decision D-11: restaurants and admins are created by script).
 *
 * Existing restaurant:
 *   npm run create-admin -- --restaurant barwaaqo-kitchen --name "Faisal Ahmed" --phone 0637001234 [--email x@y.com]
 *
 * New restaurant (created with safe defaults; the admin then fills in settings in the app):
 *   npm run create-admin -- --new-restaurant "Restaurant Name" --restaurant-phone 0634555555 \
 *     --cuisine somali --district "Sheikh Osman" --name "Faisal Ahmed" --phone 0637001234
 *
 * The password is read from the ADMIN_PASSWORD environment variable if set, otherwise typed
 * at a hidden prompt. It is never accepted as a command-line argument (shell history).
 */
const readline = require('readline');
const { connectDb, disconnectDb } = require('../src/config/db');
const { User, Restaurant } = require('../src/models');
const { hashPassword } = require('../src/services/auth.service');
const {
  phone: phoneSchema,
  email: emailSchema,
  name: nameSchema,
  password: passwordSchema,
} = require('../src/validators/common');
const { CUISINE_KEYS, ROLES } = require('../src/constants');
const slugify = require('../src/utils/slug');

function args() {
  const out = {};
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      const next = argv[i + 1];
      out[key] = next && !next.startsWith('--') ? ((i += 1), next) : true;
    }
  }
  return out;
}

function hiddenPrompt(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

const parse = (schema, value, label) => {
  const r = schema.safeParse(value);
  if (!r.success) throw new Error(`${label}: ${r.error.issues[0].message}`);
  return r.data;
};

async function main() {
  const a = args();
  if (!a.name || !a.phone || (!a.restaurant && !a['new-restaurant'])) {
    console.log('Usage: see the comment at the top of scripts/create-admin.js');
    process.exitCode = 1;
    return;
  }
  const name = parse(nameSchema, a.name, 'name');
  const phone = parse(phoneSchema, a.phone, 'phone');
  const email = a.email ? parse(emailSchema, a.email, 'email') : undefined;

  const plain = process.env.ADMIN_PASSWORD || (await hiddenPrompt('Admin password: '));
  parse(passwordSchema, plain, 'password');

  await connectDb();

  const exists = await User.findOne({ $or: [{ phone }, ...(email ? [{ email }] : [])] });
  if (exists) throw new Error('A user with this phone or email already exists');

  let restaurant;
  if (a['new-restaurant']) {
    const cuisine = a.cuisine || 'somali';
    if (!CUISINE_KEYS.includes(cuisine))
      throw new Error(`cuisine must be one of ${CUISINE_KEYS.join(', ')}`);
    restaurant = await Restaurant.create({
      name: a['new-restaurant'],
      slug: slugify(a['new-restaurant']),
      cuisines: [cuisine],
      phone: parse(phoneSchema, a['restaurant-phone'] || a.phone, 'restaurant-phone'),
      address: { city: 'Borama', district: a.district || '' },
      openingHours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
        day,
        open: '08:00',
        close: '22:00',
        closed: false,
      })),
      // Starts closed and cash-only until the admin finishes the settings in the app.
      isAcceptingOrders: false,
      paymentMethods: {
        zaad: { enabled: false },
        edahab: { enabled: false },
        cash: { enabled: true },
      },
      menuCategories: [],
    });
    console.log(
      `Created restaurant "${restaurant.name}" (${restaurant.slug}). It is closed until the admin opens it.`,
    );
  } else {
    restaurant = await Restaurant.findOne({ slug: a.restaurant });
    if (!restaurant) throw new Error(`No restaurant with slug "${a.restaurant}"`);
  }

  await User.create({
    name,
    phone,
    email,
    passwordHash: await hashPassword(plain),
    role: ROLES.ADMIN,
    restaurant: restaurant._id,
  });
  console.log(
    `Admin ${name} (${phone}) can now sign in to the Admin Portal for ${restaurant.name}.`,
  );
}

main()
  .catch((err) => {
    console.error(`create-admin failed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => disconnectDb());
