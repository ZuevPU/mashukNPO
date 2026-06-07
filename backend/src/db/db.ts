import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.js';
import 'dotenv/config';

const connectionString = process.env.DATABASE_URL!;
const client = postgres(connectionString, {
  ssl: { rejectUnauthorized: false },
  connect_timeout: 10,
  idle_timeout: 20,
});
export const db = drizzle(client, { schema });
