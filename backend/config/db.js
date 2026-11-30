import mongoose from 'mongoose';
import { config } from './env.js';

const connectDB = async () => {
  try {
    if (!config.mongoUri) {
      throw new Error('MONGODB_URI is missing in .env file');
    }

    console.log('⏳ Connecting to MongoDB Atlas...');
    const connection = await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 8000 // 8 second timeout to avoid indefinite hanging
    });

    console.log('=========================================');
    console.log('✅ MongoDB Connected Successfully');
    console.log(`🌍 Database Host: ${connection.connection.host}`);
    console.log(`📂 Database Name: ${connection.connection.name}`);
    console.log('=========================================');

    return connection;
  } catch (error) {
    console.error('=========================================');
    console.error('❌ MongoDB Connection Failed:');
    console.error(error.message);
    console.error('-----------------------------------------');
    console.error('👉 ACTION REQUIRED IN MONGODB ATLAS:');
    console.error('1. Open: https://cloud.mongodb.com');
    console.error('2. Go to "Security" -> "Network Access"');
    console.error('3. Click "+ Add IP Address" and select "Allow Access from Anywhere" (0.0.0.0/0)');
    console.error('=========================================');
    process.exit(1);
  }
};

export default connectDB;
