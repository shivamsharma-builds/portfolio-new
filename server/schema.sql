CREATE TABLE IF NOT EXISTS site_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS content_items (
  id BIGSERIAL PRIMARY KEY,
  section TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS content_items_section_position_idx ON content_items(section, position, id);
CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(200) NOT NULL,
  subject VARCHAR(200) NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  email_sent BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE TABLE IF NOT EXISTS subscribers (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(200) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  confirmation_sent BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE TABLE IF NOT EXISTS admin_users (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(200) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blog_posts (
  id BIGSERIAL PRIMARY KEY,
  position INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  markdown_content TEXT NOT NULL DEFAULT '',
  cover_image TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Development',
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  github_url TEXT NOT NULL DEFAULT '',
  github_repo TEXT NOT NULL DEFAULT '',
  github_file_path TEXT NOT NULL DEFAULT '',
  published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS blog_posts_published_position_idx ON blog_posts(published, position, id);
CREATE TABLE IF NOT EXISTS featured_posts (
  id BIGSERIAL PRIMARY KEY,
  position INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  platform TEXT NOT NULL DEFAULT 'LinkedIn',
  external_url TEXT NOT NULL DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS featured_posts_position_idx ON featured_posts(position, id);

-- Preserve and migrate any older publishing entries that were stored in content_items.
INSERT INTO blog_posts (id, position, title, slug, description, markdown_content, cover_image, category, tags, github_url, github_repo, github_file_path, published, published_at, created_at, updated_at)
SELECT id, position, COALESCE(NULLIF(data->>'title',''), 'Untitled post'), COALESCE(NULLIF(data->>'slug',''), 'legacy-' || id::text), COALESCE(data->>'description',''), COALESCE(data->>'markdownContent',''), COALESCE(data->>'coverImage',''), COALESCE(data->>'category','Development'), COALESCE(data->'tags','[]'::jsonb), COALESCE(data->>'githubUrl',''), COALESCE(data->>'githubRepo',''), COALESCE(data->>'githubFilePath',''), COALESCE(data->>'published','false') = 'true', COALESCE(data->>'publishedAt',''), created_at, updated_at
FROM content_items WHERE section = 'blogPosts' ON CONFLICT DO NOTHING;
INSERT INTO featured_posts (id, position, title, description, image_url, platform, external_url, is_featured, created_at, updated_at)
SELECT id, position, COALESCE(NULLIF(data->>'title',''), 'Untitled post'), COALESCE(data->>'description',''), COALESCE(data->>'imageUrl',''), COALESCE(data->>'platform','LinkedIn'), COALESCE(data->>'externalUrl', data->>'url',''), COALESCE(data->>'isFeatured','true') = 'true', created_at, updated_at
FROM content_items WHERE section = 'featuredPosts' ON CONFLICT DO NOTHING;
