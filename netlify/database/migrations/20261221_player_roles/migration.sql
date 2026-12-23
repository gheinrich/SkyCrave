-- Keep dark silver reserved while allowing admins to promote other accounts.
ALTER TABLE players DROP CONSTRAINT IF EXISTS players_role_check;
ALTER TABLE players DROP CONSTRAINT IF EXISTS players_check;
ALTER TABLE players ADD CONSTRAINT players_role_check CHECK (role IN ('player', 'senior', 'subadmin', 'admin'));
ALTER TABLE players ADD CONSTRAINT players_check CHECK (name_key <> 'dark silver' OR role = 'admin');
