import dotenv from 'dotenv';

dotenv.config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/staff_appointment_portal',
  jwtSecret: process.env.JWT_SECRET || 'dev_fallback_jwt_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  escalationHours: Number(process.env.ESCALATION_HOURS) || 48,
  adminEmail: process.env.ADMIN_EMAIL || 'admin@university.edu',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@123'
};

export default env;
