require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Event = require('../models/Event');

const DAY = 24 * 60 * 60 * 1000;

const DEMO_EVENTS = [
  {
    eventCode: 'EVT-001',
    name: 'Indie Rock Night',
    venue: 'Hard Rock Cafe, Bengaluru',
    category: 'concert',
    dateTime: new Date(Date.now() + 5 * DAY),
    ticketPrice: 1200,
    seatsAvailable: 120,
  },
  {
    eventCode: 'EVT-002',
    name: 'Full-Stack Craft Conference',
    venue: 'Prestige Tech Park, Bengaluru',
    category: 'conference',
    dateTime: new Date(Date.now() + 12 * DAY),
    ticketPrice: 2500,
    seatsAvailable: 300,
  },
  {
    eventCode: 'EVT-003',
    name: 'India vs Australia T20',
    venue: 'M. Chinnaswamy Stadium',
    category: 'sports',
    dateTime: new Date(Date.now() + 20 * DAY),
    ticketPrice: 1800,
    seatsAvailable: 450,
  },
  {
    eventCode: 'EVT-004',
    name: 'Hamlet — A Modern Retelling',
    venue: 'Ranga Shankara, Bengaluru',
    category: 'theatre',
    dateTime: new Date(Date.now() + 8 * DAY),
    ticketPrice: 750,
    seatsAvailable: 80,
  },
];

async function seed() {
  await connectDB(process.env.MONGODB_URI);

  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  let admin = await User.findOne({ email });

  if (admin) {
    admin.role = 'admin';
    await admin.save();
    console.log(`Admin already exists: ${email}`);
  } else {
    admin = await User.create({
      name: process.env.ADMIN_NAME || 'Admin',
      email,
      password: process.env.ADMIN_PASSWORD || 'Admin@12345',
      role: 'admin',
    });
    console.log(`Admin created: ${email}`);
  }

  if ((await Event.countDocuments()) === 0) {
    await Event.insertMany(DEMO_EVENTS);
    console.log(`Created ${DEMO_EVENTS.length} demo events`);
  } else {
    console.log('Events already exist, skipping demo events');
  }

  await mongoose.disconnect();
  console.log('Done.');
}

seed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
