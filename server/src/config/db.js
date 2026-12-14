import mongoose from 'mongoose';

export async function connectDatabase(mongoUri) {
  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(mongoUri);
  return connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
