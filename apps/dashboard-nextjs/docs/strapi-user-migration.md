# Strapi users to Supabase Auth

This migration covers Strapi Users & Permissions users (`up_users`) only. It
does not migrate Strapi control-panel accounts from `admin_users`.

## Why the passwords can be preserved

ShipMe's Strapi 4.4.6 installation stores local passwords as bcrypt hashes.
Supabase Auth supports importing bcrypt hashes through the server-only
`auth.admin.createUser({ password_hash })` API. Users should therefore be able
to keep their existing passwords.

References:

- [Supabase Auth migration guide](https://supabase.com/docs/guides/platform/migrating-to-supabase/auth0)
- [Supabase password security](https://supabase.com/docs/guides/auth/password-security)

## ID and role strategy

- Supabase Auth creates a UUID for each user.
- `public.profiles.id` stores that UUID and references `auth.users.id`.
- `public.profiles.legacy_strapi_id` stores the old integer `up_users.id`.
- Existing `shipment_orders.user_id`, `shipment_batch_orders.user_id`, and
  `user_addresses.user_id` remain unchanged in this phase.
- Strapi role names/types map to `admin` only when their normalized value is
  exactly `admin`; every other role maps to `user`.
- Route-level Strapi permissions are not migrated. Next.js services and
  Supabase RLS replace them.

## Before migration

1. Run this inventory against a staging copy of the Strapi database:

   ```sql
   select count(*) from up_users;
   select provider, blocked, confirmed, count(*)
   from up_users
   group by provider, blocked, confirmed;
   select r.name, r.type, count(u.id)
   from up_roles r
   left join up_users_role_links l on l.role_id = r.id
   left join up_users u on u.id = l.user_id
   group by r.id, r.name, r.type;
   ```

2. Apply `supabase/migrations/202610090001_profiles.sql` to a staging Supabase
   project.
3. Copy `.env.example` to `.env.local` and populate the Supabase values. Never
   expose `SUPABASE_SERVICE_ROLE_KEY` to browser code.
4. Export users from the MySQL database:

   ```bash
   mysql --host HOST --user USER --password DATABASE \
     --batch --raw --skip-column-names \
     < scripts/export-strapi-users.sql \
     > /secure/path/strapi-users.json
   ```

   The export contains password hashes. Store it encrypted, restrict access,
   and delete it after the migration is verified.

## Dry run and import

Run validation first:

```bash
pnpm migrate:strapi-users --input /secure/path/strapi-users.json
```

The command checks required fields, duplicate IDs/emails, and bcrypt hashes
without contacting Supabase.

After reviewing the summary, import into staging:

```bash
set -a
source .env.local
set +a
pnpm migrate:strapi-users \
  --input /secure/path/strapi-users.json \
  --commit
```

The importer is restartable: rows already represented by
`profiles.legacy_strapi_id` are skipped. If profile creation fails after a new
Auth user is created, the importer attempts to delete that Auth user.

## Cases requiring separate handling

- Users whose provider is not `local` are reported but not imported. Reconnect
  or migrate each OAuth provider separately.
- Blocked users are imported with `profiles.blocked = true`; the Next.js login
  service immediately signs them out and denies access.
- Unconfirmed users remain unconfirmed in Supabase Auth.
- Username login is not retained. The new login UI uses email and password.
- `up_permissions` and Strapi plugin-store settings must be exported separately
  if they are needed as a reference when porting more APIs.

## Verification and cutover

1. Compare counts by provider, role, confirmation state, and blocked state.
2. Test a normal user, an admin, a blocked user, and an unconfirmed user.
3. Confirm `GET /api/user/me` only returns the signed-in profile.
4. Confirm `GET /api/admin/users` returns `403` for normal users.
5. Freeze Strapi user changes, take a fresh export, and rerun the importer.
6. Switch the dashboard to the Supabase-backed deployment.
7. Keep `legacy_strapi_id` until all business-table references have been
   migrated to UUIDs.
