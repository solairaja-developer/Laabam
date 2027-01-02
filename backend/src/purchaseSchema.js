import { pool } from './db.js'

const CREATE_PURCHASE_TABLES = `
  IF OBJECT_ID('dbo.PurchaseDocuments', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.PurchaseDocuments (
      id           INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PurchaseDocuments PRIMARY KEY,
      user_id      INT               NOT NULL,
      company_id   INT               NULL,
      doc_type     NVARCHAR(40)      NOT NULL,
      doc_number   NVARCHAR(60)      NOT NULL,
      status       NVARCHAR(40)      NOT NULL CONSTRAINT DF_PurchaseDocs_Status DEFAULT N'Draft',
      payload_json NVARCHAR(MAX)     NOT NULL CONSTRAINT DF_PurchaseDocs_Payload DEFAULT N'{}',
      created_at   DATETIME2(0)      NOT NULL CONSTRAINT DF_PurchaseDocs_CreatedAt DEFAULT SYSUTCDATETIME(),
      updated_at   DATETIME2(0)      NOT NULL CONSTRAINT DF_PurchaseDocs_UpdatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = 'IX_PurchaseDocuments_Scope'
      AND object_id = OBJECT_ID('dbo.PurchaseDocuments')
  )
  BEGIN
    CREATE INDEX IX_PurchaseDocuments_Scope
      ON dbo.PurchaseDocuments (user_id, company_id, doc_type, updated_at DESC);
  END;
`

export async function ensurePurchaseSchema() {
  await pool.request().query(CREATE_PURCHASE_TABLES)
}
