require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { port } = require('./config/config');

const start = async () => {
  await connectDB();
  app.listen(port, () => {
    console.log(`🚀 Server running on http://localhost:${port}`);
    console.log(`📚 Swagger docs at http://localhost:${port}/api-docs`);
  });
};

start();
