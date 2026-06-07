require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Task = require('./models/Task');

const seed = async () => {
  await connectDB();

  await Task.deleteMany({});
  await User.deleteMany({});

  const password = await bcrypt.hash('password123', 10);

  const manager = await User.create({
    username: 'manager1',
    email: 'manager@example.com',
    password,
    role: 'manager',
  });

  const teamLead1 = await User.create({
    username: 'lead1',
    email: 'lead1@example.com',
    password,
    role: 'team_lead',
  });

  const teamLead2 = await User.create({
    username: 'lead2',
    email: 'lead2@example.com',
    password,
    role: 'team_lead',
  });

  const emp1 = await User.create({
    username: 'emp1',
    email: 'emp1@example.com',
    password,
    role: 'employee',
    teamLead: teamLead1._id,
  });

  const emp2 = await User.create({
    username: 'emp2',
    email: 'emp2@example.com',
    password,
    role: 'employee',
    teamLead: teamLead1._id,
  });

  const emp3 = await User.create({
    username: 'emp3',
    email: 'emp3@example.com',
    password,
    role: 'employee',
    teamLead: teamLead2._id,
  });

  await Task.insertMany([
    {
      title: 'Prepare sprint report',
      description: 'Compile weekly sprint metrics',
      status: 'pending',
      createdBy: manager._id,
      assignedTo: teamLead1._id,
    },
    {
      title: 'Fix login bug',
      description: 'Resolve JWT expiry issue on mobile',
      status: 'pending',
      createdBy: teamLead1._id,
      assignedTo: emp1._id,
    },
    {
      title: 'Update API docs',
      description: 'Document task endpoints',
      status: 'completed',
      createdBy: emp1._id,
      assignedTo: emp1._id,
    },
    {
      title: 'Design dashboard',
      description: 'Create wireframes for manager view',
      status: 'pending',
      createdBy: teamLead2._id,
      assignedTo: emp3._id,
    },
  ]);

  console.log('Seed data created successfully');
  console.log('Demo accounts (password: password123):');
  console.log('  Manager:  manager@example.com');
  console.log('  Team Lead: lead1@example.com, lead2@example.com');
  console.log('  Employee: emp1@example.com, emp2@example.com, emp3@example.com');

  process.exit(0);
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
