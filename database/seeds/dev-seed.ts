/**
 * Local development & integration-test seed script ONLY.
 * Never imported by runtime app code. Creates two rural schools to verify tenant isolation.
 */
import argon2 from "argon2";
import pg from "pg";
import { uuidv7 } from "@scl/shared";

const DEV_SEED_PASSWORD =
  process.env.DEV_SEED_PASSWORD ?? "SchoolConnectDev!2026";

async function seed() {
  const connectionString =
    process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("MIGRATION_DATABASE_URL is required for seeding");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run dev seed in production");
  }

  const client = new pg.Client({ connectionString });
  await client.connect();

  try {
    const hash = await argon2.hash(DEV_SEED_PASSWORD, {
      type: argon2.argon2id,
    });
    await client.query("BEGIN");

    const schoolAId = uuidv7();
    const schoolBId = uuidv7();
    const consentId = uuidv7();

    await client.query(
      `INSERT INTO consent_versions (id, version, title_en, title_te, body_en, body_te, is_active)
       VALUES ($1, '1.0', 'Parental Consent Notice', 'తల్లిదండ్రుల సమ్మతి ప్రకటన',
               'DRAFT — For legal review. Parent/guardian consents to educational records processing under India DPDP Act.',
               'ముసాయిదా — న్యాయ సమీక్ష కొరకు. భారత DPDP చట్టం ప్రకారం విద్యా రికార్డుల ప్రాసెసింగ్‌కు తల్లిదండ్రులు/సంరక్షకుల సమ్మతి.', true)
       ON CONFLICT (version) DO NOTHING`,
      [consentId],
    );

    await client.query(
      `INSERT INTO schools (id, code, name, address, status)
       VALUES ($1, 'ZPHS-GNT', 'ZPHS Guntur Main', 'Station Road, Guntur, Andhra Pradesh', 'active'),
              ($2, 'SVS-WGL', 'Sri Vidya Niketan Warangal', 'Kazipet, Warangal, Telangana', 'active')
       ON CONFLICT (code) DO NOTHING`,
      [schoolAId, schoolBId],
    );

    const existingA = await client.query<{ id: string }>(
      "SELECT id FROM schools WHERE code = 'ZPHS-GNT'",
    );
    const sA = existingA.rows[0]?.id ?? schoolAId;

    await client.query(
      `INSERT INTO school_branding (school_id, accent_color, tagline)
       VALUES ($1, '#1F5C47', 'Learn with Discipline')
       ON CONFLICT (school_id) DO NOTHING`,
      [sA],
    );

    const rolesToSeed: Array<{ email: string; name: string; role: string }> = [
      {
        email: "owner@zphs-gnt.local",
        name: "Subba Rao (Chairman)",
        role: "school_owner",
      },
      {
        email: "principal@zphs-gnt.local",
        name: "Padmavathi (Principal)",
        role: "principal",
      },
      {
        email: "office@zphs-gnt.local",
        name: "Venkatesh (Office)",
        role: "office_admin",
      },
      {
        email: "teacher@zphs-gnt.local",
        name: "Anitha (Maths & Class 8A)",
        role: "teacher",
      },
      {
        email: "parent@zphs-gnt.local",
        name: "Lakshmi (Parent)",
        role: "parent",
      },
    ];

    for (const u of rolesToSeed) {
      const uid = uuidv7();
      await client.query(
        `INSERT INTO users (id, email, full_name, status)
         VALUES ($1, $2, $3, 'active')
         ON CONFLICT (email) DO NOTHING`,
        [uid, u.email, u.name],
      );
      const found = await client.query<{ id: string }>(
        "SELECT id FROM users WHERE email = $1",
        [u.email],
      );
      const realUid = found.rows[0]?.id ?? uid;

      await client.query(
        `INSERT INTO password_credentials (user_id, password_hash, must_change_password)
         VALUES ($1, $2, false)
         ON CONFLICT (user_id) DO NOTHING`,
        [realUid, hash],
      );
      await client.query(
        `INSERT INTO school_memberships (id, school_id, user_id, role, status)
         VALUES ($1, $2, $3, $4, 'active')
         ON CONFLICT (school_id, user_id, role) DO NOTHING`,
        [uuidv7(), sA, realUid, u.role],
      );
    }

    await client.query("COMMIT");
    console.info(
      "[seed:dev] Seeded School Connect local dev fixtures (2 schools).",
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    await client.end();
  }
}

seed().catch((err) => {
  console.error("[seed:dev] failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
