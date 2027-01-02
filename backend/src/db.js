import sql from 'mssql'
import { config } from './config.js'
import { slugify } from './slug.js'
import { ensureProductsSchema } from './productsSchema.js'
import { ensurePurchaseSchema } from './purchaseSchema.js'
import { ensurePayrollSchema } from './payrollSchema.js'

const { server, database, user, password, odbcDriver, connectionString } = config.db

// ODBC treats "}" as an escape character inside braced values, so double it before wrapping.
function braced(value) {
  return `{${String(value).replace(/}/g, '}}')}}`
}

function unbrace(value) {
  if (value.startsWith('{') && value.endsWith('}')) {
    return value.slice(1, -1).replace(/}}/g, '}')
  }
  return value
}

function parseOdbcConnectionString(connStr) {
  const parts = {}
  const regex = /([^=;]+)=({(?:[^}]|}})*\}|[^;]*)/g
  let match
  while ((match = regex.exec(connStr)) !== null) {
    parts[match[1].trim().toLowerCase()] = unbrace(match[2].trim())
  }
  return parts
}

function splitServerAndPort(rawServer) {
  const commaIdx = rawServer.indexOf(',')
  if (commaIdx === -1) return { host: rawServer, port: undefined }
  const host = rawServer.slice(0, commaIdx).trim()
  const port = Number(rawServer.slice(commaIdx + 1).trim())
  return { host, port: Number.isFinite(port) && port > 0 ? port : undefined }
}

const parsedOdbc = connectionString ? parseOdbcConnectionString(connectionString) : null
const useWindowsAuth = parsedOdbc
  ? /^yes|true|1$/i.test(parsedOdbc.trusted_connection || '')
  : !user

async function createPool() {
  if (useWindowsAuth) {
    const { default: msnodesql } = await import('mssql/msnodesqlv8.js')
    const resolvedConnectionString =
      connectionString ||
      `Driver={${odbcDriver}};Server=${server};Database=${database};Trusted_Connection=Yes;TrustServerCertificate=Yes;Encrypt=Yes;`
    return new msnodesql.ConnectionPool({
      connectionString: resolvedConnectionString,
      connectionTimeout: 15000,
      requestTimeout: 15000,
      pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
    })
  }

  const rawServer = parsedOdbc?.server || server
  const { host, port } = splitServerAndPort(rawServer)
  const resolvedDatabase = parsedOdbc?.database || database
  const resolvedUser = parsedOdbc?.uid || parsedOdbc?.['user id'] || user
  const resolvedPassword = parsedOdbc?.pwd || parsedOdbc?.password || password
  const encrypt = parsedOdbc?.encrypt ? !/^no|false|0$/i.test(parsedOdbc.encrypt) : true
  const trustServerCertificate = parsedOdbc?.trustservercertificate
    ? /^yes|true|1$/i.test(parsedOdbc.trustservercertificate)
    : true

  return new sql.ConnectionPool({
    server: host,
    ...(port ? { port } : {}),
    database: resolvedDatabase,
    user: resolvedUser,
    password: resolvedPassword,
    options: { encrypt, trustServerCertificate },
    connectionTimeout: 15000,
    requestTimeout: 15000,
    pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
  })
}

export const pool = await createPool()

pool.on('error', (err) => {
  console.error('[db] pool error:', err.message)
})

const CREATE_TABLES = `
  IF OBJECT_ID('dbo.Users', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.Users (
      id            INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Users PRIMARY KEY,
      full_name     NVARCHAR(100)     NOT NULL CONSTRAINT DF_Users_FullName DEFAULT N'',
      email         NVARCHAR(255)     NOT NULL CONSTRAINT UQ_Users_Email UNIQUE,
      password_hash NVARCHAR(255)     NOT NULL,
      created_at    DATETIME2(0)      NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT SYSUTCDATETIME()
    );
  END
  ELSE IF COL_LENGTH('dbo.Users', 'full_name') IS NULL
  BEGIN
    ALTER TABLE dbo.Users ADD full_name NVARCHAR(100) NOT NULL CONSTRAINT DF_Users_FullName DEFAULT N'';
  END;

  IF OBJECT_ID('dbo.Companies', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.Companies (
      id                  INT IDENTITY(1,1) NOT NULL,
      user_id             INT               NOT NULL,
      company_name        NVARCHAR(150)     NOT NULL,
      slug                NVARCHAR(80)      NULL,
      mobile_country_code NVARCHAR(8)       NOT NULL,
      mobile_number       NVARCHAR(20)      NOT NULL,
      has_gstin           BIT               NOT NULL CONSTRAINT DF_Companies_HasGstin DEFAULT 0,
      gstin               NVARCHAR(15)      NULL,
      created_at          DATETIME2(0)      NOT NULL CONSTRAINT DF_Companies_CreatedAt DEFAULT SYSUTCDATETIME(),
      CONSTRAINT PK_Companies PRIMARY KEY (id),
      CONSTRAINT FK_Companies_Users FOREIGN KEY (user_id) REFERENCES dbo.Users(id) ON DELETE CASCADE
    );
  END
  ELSE
  BEGIN
    -- A user can own several companies (Switch Company / Create New Company), so the
    -- one-company-per-user constraint from earlier versions is removed.
    IF EXISTS (
      SELECT 1 FROM sys.key_constraints
      WHERE name = 'UQ_Companies_User' AND parent_object_id = OBJECT_ID('dbo.Companies')
    )
      ALTER TABLE dbo.Companies DROP CONSTRAINT UQ_Companies_User;

    IF COL_LENGTH('dbo.Companies', 'slug') IS NULL
      ALTER TABLE dbo.Companies ADD slug NVARCHAR(80) NULL;
  END;

  -- Per-company Settings module data (one JSON document per company, keyed by section).
  IF OBJECT_ID('dbo.CompanySettings', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.CompanySettings (
      company_id INT           NOT NULL,
      settings   NVARCHAR(MAX) NOT NULL CONSTRAINT DF_CompanySettings_Settings DEFAULT N'{}',
      updated_at DATETIME2(0)  NOT NULL CONSTRAINT DF_CompanySettings_UpdatedAt DEFAULT SYSUTCDATETIME(),
      CONSTRAINT PK_CompanySettings PRIMARY KEY (company_id),
      CONSTRAINT FK_CompanySettings_Companies FOREIGN KEY (company_id) REFERENCES dbo.Companies(id) ON DELETE CASCADE
    );
  END;
`

// Runs as its own batch so SQL Server can resolve the `slug` column added above.
const CREATE_INDEXES = `
  IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = 'UX_Companies_Slug' AND object_id = OBJECT_ID('dbo.Companies')
  )
    CREATE UNIQUE INDEX UX_Companies_Slug ON dbo.Companies(slug) WHERE slug IS NOT NULL;
`

async function uniqueSlugFor(name) {
  const base = slugify(name)
  let candidate = base
  let suffix = 1
  for (;;) {
    const existing = await pool
      .request()
      .input('slug', sql.NVarChar(80), candidate)
      .query('SELECT id FROM dbo.Companies WHERE slug = @slug')
    if (existing.recordset.length === 0) return candidate
    suffix += 1
    candidate = `${base}-${suffix}`.slice(0, 80)
  }
}

// Older companies were saved before slugs existed — give them one now.
async function backfillCompanySlugs() {
  const missing = await pool
    .request()
    .query('SELECT id, company_name FROM dbo.Companies WHERE slug IS NULL ORDER BY id')

  for (const row of missing.recordset) {
    const slug = await uniqueSlugFor(row.company_name)
    await pool
      .request()
      .input('id', sql.Int, row.id)
      .input('slug', sql.NVarChar(80), slug)
      .query('UPDATE dbo.Companies SET slug = @slug WHERE id = @id')
  }

  return missing.recordset.length
}

export async function connectDb() {
  await pool.connect()
  await pool.request().query(CREATE_TABLES)
  await pool.request().query(CREATE_INDEXES)
  await ensureProductsSchema()
  await ensurePurchaseSchema()
  await ensurePayrollSchema()
  const updated = await backfillCompanySlugs()
  console.log(
    `[db] connected to "${database}" on "${server}" (dbo.Users, dbo.Companies, dbo.CompanySettings ready${
      updated ? `, ${updated} company slug(s) added` : ''
    })`,
  )
}

export async function closeDb() {
  await pool.close()
}
