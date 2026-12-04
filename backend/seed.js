import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'url';
import { connectDB } from './config/db.js';
import Product from './models/Product.js';
import User from './models/User.js';
import { products as initialProducts } from './data/products.js';

/**
 * Ensure initial catalog and demo admin account exist when database is empty.
 */
export async function seedIfEmpty() {
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany(initialProducts);
    console.log(`Seeded ${initialProducts.length} products into MongoDB.`);
  }
  await ensureAdminUser();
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
  await Product.deleteMany({});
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
