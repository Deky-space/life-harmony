const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const { ensureDb, readDb, writeDb, nextId } = require('../src/db/jsonDb');

async function seedAdmin() {
  const email = String(env.seedAdminEmail || '').trim().toLowerCase();
  const password = env.seedAdminPassword;

  if (!email || !password) {
    throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set.');
  }

  ensureDb();
  const db = readDb();
  const existingAdmin = db.admin_users.find((admin) => admin.email === email);

  if (existingAdmin) {
    console.log(`[SKIP] Admin already exists: ${email}`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  db.admin_users.push({
    id: nextId(db.admin_users),
    email,
    password_hash: passwordHash,
    created_at: new Date().toISOString(),
  });

  writeDb(db);
  console.log(`[OK] Admin seeded: ${email}`);
}

seedAdmin()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('[ERROR] Failed to seed admin:', error.message);
    process.exit(1);
  });
