import express from 'express';
import cookieParser from 'cookie-parser';
import { publicApi } from '../server/routes/publicApi.js';
import { adminApi } from '../server/routes/adminApi.js';
import { initDatabase } from '../server/db.js';

const app = express();

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Initialize SQLite WASM database on serverless invocation
let dbInitialized = false;
app.use(async (req, res, next) => {
  if (!dbInitialized) {
    try {
      await initDatabase();
      dbInitialized = true;
    } catch (err) {
      console.error('Database initialization error in serverless function:', err);
    }
  }
  next();
});

// Routes
app.use('/api', publicApi);
app.use('/api/admin', adminApi);

export default app;
