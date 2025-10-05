-- Set initial admin for patheticworlds@gmail.com
INSERT INTO user_roles (user_id, role)
SELECT id, 'admin'::app_role
FROM auth.users 
WHERE email = 'patheticworlds@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;