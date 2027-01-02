import pg from "pg";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { Pool } = pg;
let pool;
let initialized = false;

function createPool() {
  if (pool) return pool;

  const rawConnectionString =
    process.env.DATABASE_URL || process.env.AIVEN_POSTGRES_URL;
  if (!rawConnectionString) {
    throw new Error("DATABASE_URL/AIVEN_POSTGRES_URL is not configured.");
  }

  // pg v8 gives SSL query-string options (such as sslmode=require) precedence
  // over the `ssl` object. Remove those options so our explicit TLS settings
  // below are actually used.
  const connectionUrl = new URL(rawConnectionString);
  for (const key of [
    "sslmode",
    "sslcert",
    "sslkey",
    "sslrootcert",
    "uselibpqcompat",
  ]) {
    connectionUrl.searchParams.delete(key);
  }

  const caPath = process.env.AIVEN_POSTGRES_CA_PATH?.trim();
  const caText = process.env.AIVEN_POSTGRES_CA?.trim();
  let ssl;

  if (caText) {
    ssl = { rejectUnauthorized: true, ca: caText };
  } else if (caPath) {
    // Vercel deployments may not contain a locally referenced certificate file.
    // Never crash the API just because that optional file is unavailable.
    const candidatePaths = [
      path.resolve(caPath),
      path.join(process.cwd(), caPath),
      path.join(
        path.dirname(fileURLToPath(import.meta.url)),
        "..",
        "..",
        caPath,
      ),
    ];
    const resolvedCaPath = candidatePaths.find((candidate) =>
      fs.existsSync(candidate),
    );

    if (resolvedCaPath) {
      ssl = {
        rejectUnauthorized: true,
        ca: fs.readFileSync(resolvedCaPath, "utf8"),
      };
    } else {
      console.warn(
        `Aiven CA file not found at ${caPath}; falling back to TLS without certificate verification. For Vercel, set AIVEN_POSTGRES_CA to the certificate contents for full verification.`,
      );
      ssl = { rejectUnauthorized: false };
    }
  } else {
    // Aiven accepts TLS with sslmode=require. This fallback keeps serverless
    // deployments working even when the optional CA file is not packaged.
    ssl = { rejectUnauthorized: false };
  }

  pool = new Pool({
    connectionString: connectionUrl.toString(),
    ssl,
    max: Number(process.env.PG_POOL_MAX || 5),
    idleTimeoutMillis: 30000,
  });

  return pool;
}

export async function dbQuery(text, params = []) {
  return createPool().query(text, params);
}

export async function connectDatabase() {
  const client = await createPool().connect();
  client.release();
  return pool;
}

export async function initializeDatabase() {
  if (initialized) return;
  await connectDatabase();
  await dbQuery(`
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
    -- Dedicated publishing tables are created below; existing content_items remain untouched.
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
    -- One-time, idempotent migration for any older blog/featured records that
    -- may already have been saved in content_items by an earlier admin version.
    INSERT INTO blog_posts (id, position, title, slug, description, markdown_content, cover_image, category, tags, github_url, github_repo, github_file_path, published, published_at, created_at, updated_at)
      SELECT id, position, COALESCE(NULLIF(data->>'title',''), 'Untitled post'), COALESCE(NULLIF(data->>'slug',''), 'legacy-' || id::text), COALESCE(data->>'description',''), COALESCE(data->>'markdownContent',''), COALESCE(data->>'coverImage',''), COALESCE(data->>'category','Development'), COALESCE(data->'tags','[]'::jsonb), COALESCE(data->>'githubUrl',''), COALESCE(data->>'githubRepo',''), COALESCE(data->>'githubFilePath',''), COALESCE(data->>'published','false') = 'true', COALESCE(data->>'publishedAt',''), created_at, updated_at
      FROM content_items WHERE section = 'blogPosts' ON CONFLICT DO NOTHING;
    INSERT INTO featured_posts (id, position, title, description, image_url, platform, external_url, is_featured, created_at, updated_at)
      SELECT id, position, COALESCE(NULLIF(data->>'title',''), 'Untitled post'), COALESCE(data->>'description',''), COALESCE(data->>'imageUrl',''), COALESCE(data->>'platform','LinkedIn'), COALESCE(data->>'externalUrl', data->>'url',''), COALESCE(data->>'isFeatured','true') = 'true', created_at, updated_at
      FROM content_items WHERE section = 'featuredPosts' ON CONFLICT DO NOTHING;
    SELECT setval(pg_get_serial_sequence('blog_posts','id'), COALESCE((SELECT MAX(id) FROM blog_posts),1), EXISTS(SELECT 1 FROM blog_posts));
    SELECT setval(pg_get_serial_sequence('featured_posts','id'), COALESCE((SELECT MAX(id) FROM featured_posts),1), EXISTS(SELECT 1 FROM featured_posts));
    CREATE TABLE IF NOT EXISTS contact_messages (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(200) NOT NULL,
      subject VARCHAR(200) NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      email_sent BOOLEAN NOT NULL DEFAULT FALSE
    );
    CREATE INDEX IF NOT EXISTS contact_messages_created_idx ON contact_messages(created_at DESC);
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
  `);
  initialized = true;
}
