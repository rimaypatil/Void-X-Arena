const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('Searching for Java JDK / JBR...');

const candidatePaths = [
  'C:\\Program Files\\Android\\Android Studio\\jbr',
  'C:\\Program Files\\Java',
  'C:\\Program Files (x86)\\Java',
  path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk')
];

let foundJavaHome = null;

for (const p of candidatePaths) {
  if (fs.existsSync(p)) {
    if (fs.existsSync(path.join(p, 'bin', 'java.exe'))) {
      foundJavaHome = p;
      break;
    }
    // Check subdirectories
    try {
      const subs = fs.readdirSync(p);
      for (const s of subs) {
        const subPath = path.join(p, s);
        if (fs.existsSync(path.join(subPath, 'bin', 'java.exe'))) {
          foundJavaHome = subPath;
          break;
        }
      }
    } catch (e) {}
  }
  if (foundJavaHome) break;
}

console.log(`Found JAVA_HOME: ${foundJavaHome}`);

if (foundJavaHome) {
  const env = { ...process.env, JAVA_HOME: foundJavaHome, PATH: `${path.join(foundJavaHome, 'bin')};${process.env.PATH}` };
  console.log('Executing gradlew assembleDebug with JAVA_HOME...');
  const rootDir = path.resolve(__dirname, '..');
  const androidDir = path.join(rootDir, 'android');
  try {
    const out = execSync('.\\gradlew.bat assembleDebug', { cwd: androidDir, env, encoding: 'utf8' });
    console.log('BUILD SUCCESS:\n' + out);
  } catch (err) {
    console.error('BUILD FAILED:\n' + err.message);
    if (err.stdout) console.log('stdout:\n' + err.stdout);
    if (err.stderr) console.log('stderr:\n' + err.stderr);
  }
} else {
  console.error('Could not find java.exe in standard paths.');
}
