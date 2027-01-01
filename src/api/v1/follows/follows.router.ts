import express from 'express';
const follows = express.Router();

follows.get('/', (_req, res) => {
  res.json({
    message: 'ok',
  });
});

export default follows;
