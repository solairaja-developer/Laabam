import { pool } from './db.js'

const CREATE_PAYROLL_TABLES = `
  IF OBJECT_ID('dbo.PayrollDocuments', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.PayrollDocuments (
      id           INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PayrollDocuments PRIMARY KEY,
      user_id      INT               NOT NULL,
      company_id   INT               NULL,
      doc_type     NVARCHAR(60)      NOT NULL,
      doc_number   NVARCHAR(80)      NOT NULL,
      status       NVARCHAR(60)      NOT NULL CONSTRAINT DF_PayrollDocs_Status DEFAULT N'Active',
      payload_json NVARCHAR(MAX)     NOT NULL CONSTRAINT DF_PayrollDocs_Payload DEFAULT N'{}',
      created_at   DATETIME2(0)      NOT NULL CONSTRAINT DF_PayrollDocs_CreatedAt DEFAULT SYSUTCDATETIME(),
      updated_at   DATETIME2(0)      NOT NULL CONSTRAINT DF_PayrollDocs_UpdatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = 'IX_PayrollDocuments_Scope'
      AND object_id = OBJECT_ID('dbo.PayrollDocuments')
  )
  BEGIN
    CREATE INDEX IX_PayrollDocuments_Scope
      ON dbo.PayrollDocuments (user_id, company_id, doc_type, updated_at DESC);
  END;
`

export async function ensurePayrollSchema() {
  await pool.request().query(CREATE_PAYROLL_TABLES)
}
