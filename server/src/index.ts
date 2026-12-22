import { app } from './app.js';
import { connectDb } from './config/db.js';
import { env } from './config/env.js';

await connectDb();

app.listen(env.PORT, '127.0.0.1', () => {
  console.log(`API running on http://localhost:${env.PORT}`);
});