import { exec } from 'child_process';
import path from 'path';
import * as fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const services = [
  {
    name: 'Core Services',
    dir: 'core-services',
    color: '\x1b[32m', 
    emoji: '🟢',
  },
  {
    name: 'API Gateway',
    dir: 'api-gateway',
    color: '\x1b[34m', 
    emoji: '🔵',
  },
  {
    name: 'Taxi Services',
    dir: 'taxi-services',
    color: '\x1b[33m', 
    emoji: '🟡',
  },
  {
    name: 'Payment Services',
    dir: 'payment-services',
    color: '\x1b[35m',
    emoji: '💳',
  },
];

function checkServicePath(servicePath) {
  if (!fs.existsSync(servicePath)) {
    console.log(`❌ ${servicePath} not found!`);
    return false;
  }
  return true;
}

function startService(service, index) {
  const servicePath = path.join(__dirname, service.dir);
  
  if (!checkServicePath(servicePath)) {
    console.log(`❌ ${service.name} directory not found!`);
    return;
  }

  const packageJsonPath = path.join(servicePath, 'package.json');
  if (!fs.existsSync(packageJsonPath)) {
    console.log(`❌ package.json not found in ${service.name}!`);
    return;
  }

  console.log(`${service.emoji} Starting ${service.name}...`);
  console.log(`📂 Path: ${servicePath}`);

  const command = `cd "${servicePath}" && npm run start:dev`;

  const platform = process.platform;

  if (platform === 'win32') {
    exec(`start "${service.name}" cmd /k "${command}"`);
  } else if (platform === 'darwin') {
    exec(`osascript -e 'tell application "Terminal" to do script "${command}"'`);
  } else {
    exec(`gnome-terminal --tab --title="${service.name}" -- bash -c "${command}; exec bash"`);
  }

  console.log(`✅ ${service.name} started successfully!\n`);
}

console.log('\x1b[36m%s\x1b[0m', '═══════════════════════════════════════════════');
console.log('\x1b[36m%s\x1b[0m', '  🚀 Starting All Microservices');
console.log('\x1b[36m%s\x1b[0m', '═══════════════════════════════════════════════');
console.log('');

services.forEach((service, index) => {
  setTimeout(() => {
    startService(service, index);
  }, index * 3000); 
});

setTimeout(() => {
  console.log('');
  console.log('\x1b[32m%s\x1b[0m', '✅ All services started successfully!');
  console.log('\x1b[36m%s\x1b[0m', '═══════════════════════════════════════════════');
  console.log('📌 Press Ctrl+C in each terminal to stop the service.');
}, services.length * 3000 + 1000);