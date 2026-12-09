const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

class PasswordService {
  static async hash(password) {
    return new Promise((resolve, reject) => {
      const salt = crypto.randomBytes(16).toString('hex');
      crypto.pbkdf2(password, salt, 100000, 64, 'sha512', (err, derivedKey) => {
        if (err) return reject(err);
        resolve(`pbkdf2$100000$${salt}$${derivedKey.toString('hex')}`);
      });
    });
  }
}

const prisma = new PrismaClient();

async function main() {
  const identifier = process.argv[2];
  const newPassword = process.argv[3];

  if (!identifier) {
    console.log('Usage: node scripts/promote-user.js <email_or_username> [optional_new_password]');
    process.exit(1);
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: { equals: identifier, mode: 'insensitive' } },
        { username: { equals: identifier, mode: 'insensitive' } },
      ],
    },
  });

  if (!user) {
    console.error(`User with identifier "${identifier}" not found in database.`);
    process.exit(1);
  }

  const updateData = { role: 'ADMIN' };
  if (newPassword) {
    updateData.passwordHash = await PasswordService.hash(newPassword);
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: updateData,
    select: {
      id: true,
      email: true,
      username: true,
      role: true,
    },
  });

  console.log(`Successfully updated user:`, updated);
  if (newPassword) {
    console.log(`Password has been securely updated.`);
  }
}

main()
  .catch((e) => {
    console.error('Error:', e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
