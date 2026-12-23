/** Start the server: `npm start` (or `npm run dev` to restart on changes). Settings: backend/.env (see .env.example). */
import './env.js';
import { loadConfig, redactUri } from './config.js';
import { connect } from './db.js';
import { createApp } from './app.js';

const config = loadConfig();
const { client, db } = await connect(config).catch(e => {
  console.error(`Could not connect to MongoDB at ${redactUri(config.mongoUri)}: ${e.message}`);
  process.exit(1);
});
const server = createApp({ db, config }).listen(config.port, () => {
  console.log(`${process.env.APP_NAME || 'Quantum Pictural Playground'} API on http://localhost:${config.port}/api  (db "${config.dbName}", origins: ${config.allowedOrigins.join(', ')}, links to ${config.frontendUrl})`);
});
const stop = async () => { server.close(); await client.close(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
