import { app } from './app.js';
import { connectDb } from './config/db.js';
import { env } from './config/env.js';

await connectDb();

// Only this computer can connect during development; a live host must accept outside visitors.
const host = process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1';

app.listen(env.PORT, host, () => {
  console.log(`API running on port ${env.PORT}`);
});