const mongoose = require('mongoose');
const User = require('../src/models/User');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

async function check() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');
    const users = await User.find({});
    console.log('--- Users in Database ---');
    users.forEach(u => {
      console.log(`Username: "${u.username}", Role: "${u.role}", Hash: "${u.password}"`);
    });
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

check();
