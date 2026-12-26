require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is not set. Copy .env.example to .env and fill it in.');
}

const app = express();
// Set CLIENT_ORIGIN in production to allow only your frontend.
app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json());

// Create any missing tables before the first request (also works on serverless hosts).
let ready;
app.use(async (req, res, next) => {
  try {
    ready ||= sequelize.sync();
    await ready;
    next();
  } catch (err) {
    ready = undefined; // retry on the next request
    console.error('Could not connect to MySQL:', err.message);
    res.status(503).json({ message: 'Database unavailable' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

if (require.main === module) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`Server running on port ${port}`));
}

module.exports = app;
