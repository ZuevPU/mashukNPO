/**
 * Тест отправки VK-сообщения через messages.send.
 * Запуск: npm run test:push -- <vk_user_id>
 */
import 'dotenv/config';

const vkUserId = process.argv[2];
const token = process.env.VK_GROUP_TOKEN;

if (!token) {
  console.error('VK_GROUP_TOKEN not set in .env');
  process.exit(1);
}
if (!vkUserId) {
  console.error('Usage: npm run test:push -- <vk_user_id>');
  process.exit(1);
}

async function testPush() {
  const params = new URLSearchParams({
    access_token: token,
    user_id: vkUserId,
    message: 'Тест push от Форум НФО. Если вы видите это — уведомления работают!',
    random_id: String(Math.floor(Math.random() * 2_000_000_000)),
    v: '5.199',
  });

  const res = await fetch(`https://api.vk.com/method/messages.send?${params}`, { method: 'POST' });
  const data = await res.json();

  if (data.error) {
    console.error('VK API error:', data.error);
    process.exit(1);
  }

  console.log('Message sent successfully:', data.response);
}

testPush().catch((e) => {
  console.error(e);
  process.exit(1);
});
