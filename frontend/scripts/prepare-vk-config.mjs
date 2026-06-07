/**
 * Генерирует vk-hosting-config.json из VITE_VK_APP_ID в .env
 */
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

function loadEnv() {
  const envPath = resolve(root, '.env');
  const vars = {};
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, 'utf8').split('\n')) {
      const m = line.match(/^([^#=]+)=(.*)$/);
      if (m) vars[m[1].trim()] = m[2].trim();
    }
  }
  return vars;
}

const env = loadEnv();
const appId = Number(env.VITE_VK_APP_ID || 0);

if (!appId) {
  console.warn('WARN: VITE_VK_APP_ID не задан — укажите ID мини-приложения в frontend/.env перед деплоем');
}

const config = {
  static_path: 'dist',
  app_id: appId,
  endpoints: {
    mobile: 'index.html',
    mvk: 'index.html',
    web: 'index.html',
  },
};

writeFileSync(resolve(root, 'vk-hosting-config.json'), JSON.stringify(config, null, 2) + '\n');
console.log(`vk-hosting-config.json updated (app_id: ${appId})`);
