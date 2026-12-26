require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const prepareDatabase = require('./config/prepareDatabase');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const teamRoutes = require('./routes/teamRoutes');
const meetingRoutes = require('./routes/meetingRoutes');

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is not set. Copy .env.example to .env and fill it in.');
}

const app = express();
app.set('trust proxy', 1); // real client IP behind a hosting proxy, used by rate limiting
app.use(helmet());
// Set CLIENT_ORIGIN in production to allow only your frontend.
app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json({ limit: '20kb' }));

// Set up tables before the first request (also works on serverless hosts).
let ready;
app.use(async (req, res, next) => {
  try {
    ready ||= prepareDatabase();
    await ready;
    next();
  } catch (err) {
    ready = undefined; // retry on the next request
    console.error('Could not connect to MySQL:', err.message);
    res.status(503).json({ message: 'Database unavailable' });
  }
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/meetings', meetingRoutes);
app.use((req, res) => res.status(404).json({ message: 'Not found' }));

// Errors thrown by route handlers or the body parser end up here.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: status >= 500 ? 'Server error' : 'Invalid request' });
});

if (require.main === module) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`Server running on port ${port}`));
}

module.exports = app;
