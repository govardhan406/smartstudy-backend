require('dotenv').config();
const prisma = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 5000;

// Database initialization & Server Boot
async function startServer() {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('Database connected successfully.');

    // Seed/Upsert Research Groups
    await prisma.researchGroup.upsert({
      where: { id: 'GROUP_A' },
      update: {},
      create: {
        id: 'GROUP_A',
        name: 'Group A: Digital Study Planner Users',
        description: 'Students using the interactive digital study planner application.'
      }
    });

    await prisma.researchGroup.upsert({
      where: { id: 'GROUP_B' },
      update: {},
      create: {
        id: 'GROUP_B',
        name: 'Group B: Manual Planning Users',
        description: 'Students manually tracking planned vs completed study hours.'
      }
    });
    console.log('Default Research Groups verified.');

    app.listen(PORT, () => {
      console.log(`Server is running in ${process.env.NODE_ENV} mode on port ${PORT}`);
    });
  } catch (error) {
    console.error('Fatal error starting backend server:', error);
    process.exit(1);
  }
}

startServer();
