select json_arrayagg(
  json_object(
    'legacy_strapi_id', u.id,
    'username', u.username,
    'email', lower(u.email),
    'provider', coalesce(u.provider, 'local'),
    'password_hash', u.password,
    'confirmed', u.confirmed,
    'blocked', u.blocked,
    'role_name', r.name,
    'role_type', r.type,
    'user_type', u.user_type,
    'display_name', u.name,
    'acct_no', u.acct_no,
    'order_auto_approve', u.order_auto_approve,
    'config', u.config,
    'export_to_address_id', u.export_to_address_id,
    'export_from_address_id', u.export_from_address_id,
    'created_at', u.created_at,
    'updated_at', u.updated_at
  )
)
from up_users u
left join up_users_role_links url on url.user_id = u.id
left join up_roles r on r.id = url.role_id;
