require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Task = require('../models/Task');

const seed = async () => {
  await connectDB();

  // Clear existing data
  await User.deleteMany({});
  await Task.deleteMany({});

  // Create users
  const adminPassword = await bcrypt.hash('admin123', 12);
  const userPassword = await bcrypt.hash('user123', 12);

  const [admin, user1, user2] = await User.insertMany([
    { name: 'Admin User', email: 'admin@example.com', password: adminPassword, role: 'admin' },
    { name: 'Alice Smith', email: 'alice@example.com', password: userPassword, role: 'user' },
    { name: 'Bob Jones', email: 'bob@example.com', password: userPassword, role: 'user' },
  ]);

  // Create sample tasks
  await Task.insertMany([
    { title: 'Set up project structure', description: 'Initialize repo and folder layout', status: 'done', priority: 'high', owner: admin._id },
    { title: 'Design database schema', description: 'Define User and Task models', status: 'done', priority: 'high', owner: admin._id },
    { title: 'Implement JWT auth', description: 'Register, login, getMe endpoints', status: 'in-progress', priority: 'high', owner: user1._id },
    { title: 'Write unit tests', description: 'Test auth and tasks endpoints', status: 'todo', priority: 'medium', owner: user1._id },
    { title: 'Build React frontend', description: 'Dashboard and task manager UI', status: 'in-progress', priority: 'medium', owner: user2._id },
    { title: 'Deploy with Docker', description: 'docker-compose.yml for full stack', status: 'todo', priority: 'low', owner: user2._id },
  ]);

  console.log('✅ Database seeded successfully!');
  console.log('👤 Admin:  admin@example.com / admin123');
  console.log('👤 Alice:  alice@example.com / user123');
  console.log('👤 Bob:    bob@example.com   / user123');

  mongoose.connection.close();
};

seed().catch((err) => { console.error(err); process.exit(1); });
