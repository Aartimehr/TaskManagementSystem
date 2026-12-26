const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const signIn = (user) => ({
  token: jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '24h' }),
  user: { id: user.id, username: user.username },
});

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

exports.register = async (req, res) => {
  const username = clean(req.body?.username);
  const email = clean(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!username || username.length > 50 || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'A username and a valid email are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }

  try {
    await User.create({ username, email, password: await bcrypt.hash(password, 10) });
    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'User already exists' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.login = async (req, res) => {
  const email = clean(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  try {
    const user = email && (await User.findOne({ where: { email } }));
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }
    res.json(signIn(user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
