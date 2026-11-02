import { readFile } from "node:fs/promises";
import process from "node:process";
import { createClient } from "@supabase/supabase-js";

const args = new Set(process.argv.slice(2));
const inputFlagIndex = process.argv.indexOf("--input");
const inputPath = inputFlagIndex >= 0 ? process.argv[inputFlagIndex + 1] : null;
const commit = args.has("--commit");

if (!inputPath) {
  console.error(
    "Usage: pnpm migrate:strapi-users --input ./strapi-users.json [--commit]",
  );
  process.exit(1);
}

const users = JSON.parse(await readFile(inputPath, "utf8"));

if (!Array.isArray(users)) {
  throw new Error("The input file must contain a JSON array.");
}

const validationErrors = validateUsers(users);
if (validationErrors.length > 0) {
  console.error(validationErrors.join("\n"));
  process.exit(1);
}

const summary = {
  total: users.length,
  local: users.filter((user) => normalizeProvider(user.provider) === "local")
    .length,
  external: users.filter((user) => normalizeProvider(user.provider) !== "local")
    .length,
  blocked: users.filter((user) => Boolean(user.blocked)).length,
  admins: users.filter((user) => roleFor(user) === "admin").length,
};

console.log(commit ? "COMMIT MODE" : "DRY RUN");
console.table(summary);

if (!commit) {
  console.log("Validation passed. Re-run with --commit to create users.");
  process.exit(0);
}

const supabaseUrl = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
const serviceRoleKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

let created = 0;
let skipped = 0;
const failures = [];

for (const legacyUser of users) {
  const provider = normalizeProvider(legacyUser.provider);

  if (provider !== "local") {
    failures.push({
      legacyId: legacyUser.legacy_strapi_id,
      email: legacyUser.email,
      reason: `External provider '${provider}' requires a provider-specific migration.`,
    });
    continue;
  }

  const { data: existingProfile, error: lookupError } = await supabase
    .from("profiles")
    .select("id")
    .eq("legacy_strapi_id", legacyUser.legacy_strapi_id)
    .maybeSingle();

  if (lookupError) {
    failures.push({
      legacyId: legacyUser.legacy_strapi_id,
      email: legacyUser.email,
      reason: lookupError.message,
    });
    continue;
  }

  if (existingProfile) {
    skipped += 1;
    continue;
  }

  const role = roleFor(legacyUser);
  const { data: authData, error: createError } =
    await supabase.auth.admin.createUser({
      email: legacyUser.email.trim().toLowerCase(),
      password_hash: legacyUser.password_hash,
      email_confirm: Boolean(legacyUser.confirmed),
      app_metadata: { role, provider: "email" },
      user_metadata: {
        username: legacyUser.username,
        display_name: legacyUser.display_name ?? null,
      },
    });

  if (createError || !authData.user) {
    failures.push({
      legacyId: legacyUser.legacy_strapi_id,
      email: legacyUser.email,
      reason: createError?.message ?? "Supabase did not return a user.",
    });
    continue;
  }

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: authData.user.id,
    legacy_strapi_id: legacyUser.legacy_strapi_id,
    username: legacyUser.username,
    email: legacyUser.email.trim().toLowerCase(),
    display_name: legacyUser.display_name ?? null,
    provider,
    role,
    user_type: legacyUser.user_type ?? null,
    acct_no: legacyUser.acct_no ?? null,
    order_auto_approve: Boolean(legacyUser.order_auto_approve),
    config: parseConfig(legacyUser.config),
    export_to_address_id: legacyUser.export_to_address_id ?? null,
    export_from_address_id: legacyUser.export_from_address_id ?? null,
    blocked: Boolean(legacyUser.blocked),
    created_at: legacyUser.created_at ?? new Date().toISOString(),
    updated_at: legacyUser.updated_at ?? new Date().toISOString(),
  });

  if (profileError) {
    await supabase.auth.admin.deleteUser(authData.user.id);
    failures.push({
      legacyId: legacyUser.legacy_strapi_id,
      email: legacyUser.email,
      reason: profileError.message,
    });
    continue;
  }

  created += 1;
}

console.table({ created, skipped, failed: failures.length });

if (failures.length > 0) {
  console.table(failures);
  process.exitCode = 1;
}

function validateUsers(input) {
  const errors = [];
  const emails = new Set();
  const legacyIds = new Set();

  input.forEach((user, index) => {
    const label = `Row ${index + 1}`;

    if (!Number.isInteger(Number(user.legacy_strapi_id))) {
      errors.push(`${label}: legacy_strapi_id must be an integer.`);
    } else if (legacyIds.has(Number(user.legacy_strapi_id))) {
      errors.push(`${label}: duplicate legacy_strapi_id.`);
    } else {
      legacyIds.add(Number(user.legacy_strapi_id));
    }

    if (typeof user.email !== "string" || !user.email.includes("@")) {
      errors.push(`${label}: a valid email is required.`);
    } else {
      const email = user.email.trim().toLowerCase();
      if (emails.has(email)) {
        errors.push(`${label}: duplicate email '${email}'.`);
      }
      emails.add(email);
    }

    if (typeof user.username !== "string" || user.username.length < 3) {
      errors.push(`${label}: username must contain at least 3 characters.`);
    }

    if (
      normalizeProvider(user.provider) === "local" &&
      (typeof user.password_hash !== "string" ||
        !user.password_hash.startsWith("$2"))
    ) {
      errors.push(`${label}: local user requires a bcrypt password_hash.`);
    }

    if (typeof user.config === "string") {
      try {
        JSON.parse(user.config);
      } catch {
        errors.push(`${label}: config must contain valid JSON.`);
      }
    }
  });

  return errors;
}

function roleFor(user) {
  const roles = [user.role_type, user.role_name].map((role) =>
    String(role ?? "").toLowerCase(),
  );
  return roles.includes("admin") ? "admin" : "user";
}

function normalizeProvider(provider) {
  return String(provider ?? "local").toLowerCase();
}

function parseConfig(config) {
  if (!config) {
    return {};
  }
  if (typeof config === "string") {
    return JSON.parse(config);
  }
  return config;
}

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
