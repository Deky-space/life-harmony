const bcrypt = require('bcryptjs');
const { readDb } = require('../db/jsonDb');

function findAdminByEmail(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const db = readDb();

  return db.admin_users.find((admin) => admin.email === normalizedEmail) || null;
}

async function verifyAdmin(email, password) {
  const admin = findAdminByEmail(email);

  if (!admin) {
    return null;
  }

  const isValid = await bcrypt.compare(password, admin.password_hash);

  if (!isValid) {
    return null;
  }

  return {
    id: admin.id,
    email: admin.email,
  };
}

module.exports = {
  verifyAdmin,
};
