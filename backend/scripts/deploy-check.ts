/**
 * Проверка готовности к деплою.
 * Запуск: npm run deploy:check
 */
import 'dotenv/config';

const required = ['DATABASE_URL', 'VK_APP_SECRET', 'VK_GROUP_TOKEN', 'VK_GROUP_ID'];
const optional = ['PORT', 'VITE_API_URL'];

let ok = true;

console.log('Deploy readiness check:\n');

for (const key of required) {
  const val = process.env[key];
  if (!val) {
    console.log(`  FAIL  ${key} — not set`);
    ok = false;
  } else {
    console.log(`  OK    ${key}`);
  }
}

for (const key of optional) {
  console.log(`  ${process.env[key] ? 'OK' : 'WARN'} ${key}${process.env[key] ? '' : ' — optional'}`);
}

if (process.env.DISABLE_NOTIFICATIONS === 'true') {
  console.log('  WARN  DISABLE_NOTIFICATIONS=true — push отключены');
}

console.log('\nFrontend: set VITE_VK_GROUP_ID=' + (process.env.VK_GROUP_ID || '?'));
console.log('Frontend production: VITE_API_URL=https://<your-backend-host>/api in frontend/.env.production');
console.log('Backend deploy: use render.yaml (Render) or backend/railway.json (Railway) from GitHub');
console.log('VK deploy: set VITE_VK_APP_ID in frontend/.env, then cd frontend && npm run deploy');
console.log('Run: npm run db:migrate-exchange && npm run db:seed');

process.exit(ok ? 0 : 1);
