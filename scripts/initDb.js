const env = require('../src/config/env');
const { ensureDb } = require('../src/db/jsonDb');

try {
  ensureDb();
  console.log(`[OK] JSON storage initialized at ${env.dbPath}`);
  process.exit(0);
} catch (error) {
  console.error('[ERROR] Failed to initialize JSON storage:', error.message);
  process.exit(1);
}
