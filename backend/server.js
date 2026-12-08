require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { registerNotificationListeners } = require('./listeners/notificationListener');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDB(process.env.MONGO_URI);
    registerNotificationListeners();

    app.listen(PORT, () => {
      console.log(`[SERVER] SwiftParcel API listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error(`[SERVER] Failed to start: ${err.message}`);
    process.exit(1);
  }
}

startServer();
