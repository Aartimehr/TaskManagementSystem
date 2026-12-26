const { Sequelize } = require('sequelize');
require('dotenv').config();

const options = {
  dialect: 'mysql',
  dialectModule: require('mysql2'), // explicit so serverless builds include it
  logging: false,
  // Most hosted MySQL providers require TLS.
  dialectOptions: process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: true } } : {},
};

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, options)
  : new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
      ...options,
      host: process.env.DB_HOST || '127.0.0.1',
      port: process.env.DB_PORT || 3306,
    });

module.exports = sequelize;
