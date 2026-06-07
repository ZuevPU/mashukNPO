CREATE TABLE IF NOT EXISTS "exchange_assignments" (
  "id" serial PRIMARY KEY NOT NULL,
  "question_id" integer NOT NULL,
  "assigned_user_id" integer NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

DO $$ BEGIN
  ALTER TABLE "exchange_assignments" ADD CONSTRAINT "exchange_assignments_question_id_exchange_questions_id_fk"
    FOREIGN KEY ("question_id") REFERENCES "exchange_questions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "exchange_assignments" ADD CONSTRAINT "exchange_assignments_assigned_user_id_users_id_fk"
    FOREIGN KEY ("assigned_user_id") REFERENCES "users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
