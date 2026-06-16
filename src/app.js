const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/api');

const app = express();

// Enable CORS for frontend development server
app.use(cors({
  origin: '*', // In production, restrict this to the frontend domain
  credentials: true
}));

app.use(express.json());

// API healthcheck endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date(), env: process.env.NODE_ENV });
});

// Mount routes
app.use('/api', apiRoutes);

module.exports = app;
