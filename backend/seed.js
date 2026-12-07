import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'url';
import { connectDB } from './config/db.js';
import Product from './models/Product.js';
import User from './models/User.js';
import { products as initialProducts } from './data/products.js';

export const SHOEKART_PRODUCT_FILTER = {
  id: { $exists: true, $type: 'string' },
  name: { $exists: true },
  price: { $exists: true },
};

let seedPromise = null;
let seededOnce = false;

/**
 * Ensure initial ShoeKart sneaker catalog and demo admin account exist once per warm instance.
 */
export async function seedIfEmpty() {
  if (seededOnce) return;
  if (!seedPromise) {
    seedPromise = (async () => {
      const count = await Product.countDocuments(SHOEKART_PRODUCT_FILTER);
      if (count === 0) {
        await Product.bulkWrite(
          initialProducts.map((item) => ({
            updateOne: {
              filter: { id: item.id },
              update: { $setOnInsert: item },
              upsert: true,
            },
          }))
        );
        console.log(`Seeded ${initialProducts.length} ShoeKart products into MongoDB.`);
      }
      await ensureAdminUser();
      seededOnce = true;
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function ensureAdminUser() {
  const adminEmail = 'admin@shoekart.in';
  const existing = await User.findOne({ email: adminEmail });
  if (!existing) {
    const password = await bcrypt.hash('Admin@123', 10);
    await User.create({
      name: 'ShoeKart Admin',
      email: adminEmail,
      phone: '+91 1800-555-0199',
      password,
      role: 'admin',
    });
    console.log('Seeded default admin user (admin@shoekart.in).');
  }
}

async function runSeed() {
  await connectDB();
  await Product.deleteMany(SHOEKART_PRODUCT_FILTER);
  await Product.insertMany(initialProducts);
  await ensureAdminUser();
  console.log(`Successfully seeded ${initialProducts.length} products.`);
  process.exit(0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runSeed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
