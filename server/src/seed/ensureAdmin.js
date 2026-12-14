import env from '../config/env.js';
import User from '../models/User.js';

export async function ensureDefaultAdmin() {
  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    return existingAdmin;
  }

  return User.create({
    name: 'Portal Administrator',
    email: env.adminEmail,
    password: env.adminPassword,
    role: 'admin',
    department: 'Administration'
  });
}
