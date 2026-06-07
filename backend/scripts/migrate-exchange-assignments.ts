import 'dotenv/config';
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL!, {
  ssl: { rejectUnauthorized: false },
  max: 1,
});

async function migrate() {
  await sql`
    CREATE TABLE IF NOT EXISTS exchange_assignments (
      id SERIAL PRIMARY KEY,
      question_id INTEGER NOT NULL REFERENCES exchange_questions(id) ON DELETE CASCADE,
      assigned_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `;
  console.log('exchange_assignments table ready');
  await sql.end();
}

migrate().catch((e) => {
  console.error(e);
  process.exit(1);
});
