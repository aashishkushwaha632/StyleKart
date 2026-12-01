import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';

/**
 * Secure Admin Seed Script
 * ------------------------
 * Usage:
 *   Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env (or environment), then run:
 *   node scripts/seedAdmin.js
 *
 * Security:
 *   - Reads credentials from environment variables only (never hardcoded)
 *   - Never logs passwords
 *   - Does not overwrite an existing user's password or role
 */
const seedAdmin = async () => {
  const adminName = (process.env.ADMIN_NAME || 'StyleKart Admin').trim();
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    console.error('❌ Missing required environment variables: ADMIN_EMAIL and ADMIN_PASSWORD');
    console.error('   Add them to backend/.env before running this script.');
    process.exit(1);
  }

  if (adminPassword.length < 6) {
    console.error('❌ ADMIN_PASSWORD must be at least 6 characters long.');
    process.exit(1);
  }

  try {
    await connectDB();

    const existingUser = await User.findOne({ email: adminEmail }).select('email role');

    if (existingUser) {
      console.log(
        `ℹ️ Account already exists for ${existingUser.email} (role: ${existingUser.role}). No changes were made.`
      );
      return;
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    const adminUser = await User.create({
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: 'admin'
    });

    console.log(`✅ Admin account created successfully: ${adminUser.email} (id: ${adminUser._id})`);
  } catch (err) {
    console.error('❌ Failed to seed admin account:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedAdmin();
