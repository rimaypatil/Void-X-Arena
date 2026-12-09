const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const jksPath = path.resolve(__dirname, '../android/app/voidxarena-release.jks');
const propsPath = path.resolve(__dirname, '../android/keystore.properties');

if (fs.existsSync(jksPath) && fs.existsSync(propsPath)) {
  console.log('Keystore and android/keystore.properties already exist.');
  process.exit(0);
}

const password = crypto.randomBytes(24).toString('hex');

if (!fs.existsSync(jksPath)) {
  execFileSync(
    'keytool',
    [
      '-genkeypair',
      '-v',
      '-keystore',
      jksPath,
      '-keyalg',
      'RSA',
      '-keysize',
      '2048',
      '-validity',
      '10000',
      '-alias',
      'voidxarena',
      '-storepass',
      password,
      '-keypass',
      password,
      '-dname',
      'CN=Void X Arena, OU=Esports, O=Void X Arena, L=Bengaluru, ST=KA, C=IN',
    ],
    { stdio: 'inherit' }
  );
}

fs.writeFileSync(
  propsPath,
  `storeFile=voidxarena-release.jks\nstorePassword=${password}\nkeyAlias=voidxarena\nkeyPassword=${password}\n`,
  'utf8'
);

console.log('✅ Generated android/app/voidxarena-release.jks and android/keystore.properties');

