require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Customer = require('./models/Customer');
const Hub = require('./models/Hub');
const Parcel = require('./models/Parcel');

const SEED_HUBS = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Mumbai Western Express Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
  {
    name: 'Surat Ring Road Hub',
    city: 'Surat',
    pincode: '395002',
    isOperational: true,
  },
  {
    name: 'Vadodara Maintenance Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: false,
  },
];

async function seed() {
  await connectDB(process.env.MONGO_URI);

  await Hub.deleteMany({});
  const hubs = await Hub.insertMany(SEED_HUBS);

  const customerPassword = await bcrypt.hash('Customer@123', 10);
  const agentPassword = await bcrypt.hash('Agent@123', 10);
  const adminPassword = await bcrypt.hash('Admin@123', 10);

  const demoCustomer = await Customer.findOneAndUpdate(
    { email: 'priyansh.customer@swiftparcel.in' },
    {
      name: 'Priyansh Kakkad',
      email: 'priyansh.customer@swiftparcel.in',
      password: customerPassword,
      phone: '9876543210',
      role: 'customer',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Customer.findOneAndUpdate(
    { email: 'agent@swiftparcel.in' },
    {
      name: 'Dispatch Agent',
      email: 'agent@swiftparcel.in',
      password: agentPassword,
      phone: '9876500001',
      role: 'agent',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Customer.findOneAndUpdate(
    { email: 'admin@swiftparcel.in' },
    {
      name: 'System Admin',
      email: 'admin@swiftparcel.in',
      password: adminPassword,
      phone: '9876500002',
      role: 'admin',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Parcel.deleteMany({ customerId: demoCustomer._id });
  await Parcel.insertMany([
    {
      trackingId: 'SP1733640001001A',
      customerId: demoCustomer._id,
      originHubId: hubs[0]._id,
      destinationCity: 'Bengaluru',
      weightKg: 2.5,
      serviceType: 'express',
      charge: 150,
      status: 'booked',
    },
    {
      trackingId: 'SP1733640001002B',
      customerId: demoCustomer._id,
      originHubId: hubs[1]._id,
      destinationCity: 'Pune',
      weightKg: 4,
      serviceType: 'standard',
      charge: 130,
      status: 'in-transit',
    },
    {
      trackingId: 'SP1733640001003C',
      customerId: demoCustomer._id,
      originHubId: hubs[2]._id,
      destinationCity: 'Jaipur',
      weightKg: 1.5,
      serviceType: 'standard',
      charge: 80,
      status: 'delivered',
    },
  ]);

  console.log(`[SEED] Inserted ${hubs.length} hubs (including 1 non-operational), 3 demo accounts (customer, agent, admin), and 3 sample parcels.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[SEED] Failed:', err.message);
  process.exit(1);
});
