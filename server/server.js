require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDB();
    const server = app.listen(PORT, () => {
      console.log(`DevTrack API listening on port ${PORT}`);
    });

    const shutdown = (signal) => {
      console.log(`${signal} received. Closing server...`);
      server.close(() => {
        const mongoose = require('mongoose');
        mongoose.connection.close(false).finally(() => process.exit(0));
      });
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error(`Unable to start DevTrack API: ${error.message}`);
    process.exit(1);
  }
}

if (require.main === module) startServer();
module.exports = startServer;
