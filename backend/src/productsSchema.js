import { pool } from './db.js'

const CREATE_PRODUCTS_TABLES = `
  IF OBJECT_ID('dbo.ProductCategories', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.ProductCategories (
      id            INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ProductCategories PRIMARY KEY,
      user_id       INT               NOT NULL,
      company_id    INT               NULL,
      name          NVARCHAR(150)     NOT NULL,
      parent_id     INT               NULL,
      description   NVARCHAR(500)     NULL,
      display_order INT               NOT NULL CONSTRAINT DF_ProdCat_Order DEFAULT 0,
      active        BIT               NOT NULL CONSTRAINT DF_ProdCat_Active DEFAULT 1,
      created_at    DATETIME2(0)      NOT NULL CONSTRAINT DF_ProdCat_CreatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF OBJECT_ID('dbo.Brands', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.Brands (
      id          INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Brands PRIMARY KEY,
      user_id     INT               NOT NULL,
      company_id  INT               NULL,
      name        NVARCHAR(150)     NOT NULL,
      description NVARCHAR(500)     NULL,
      active      BIT               NOT NULL CONSTRAINT DF_Brands_Active DEFAULT 1,
      created_at  DATETIME2(0)      NOT NULL CONSTRAINT DF_Brands_CreatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF OBJECT_ID('dbo.Units', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.Units (
      id             INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Units PRIMARY KEY,
      user_id        INT               NOT NULL,
      company_id     INT               NULL,
      name           NVARCHAR(100)     NOT NULL,
      short_name     NVARCHAR(30)      NOT NULL,
      type           NVARCHAR(20)      NOT NULL CONSTRAINT DF_Units_Type DEFAULT N'Product',
      decimal_places INT               NOT NULL CONSTRAINT DF_Units_Decimals DEFAULT 0,
      active         BIT               NOT NULL CONSTRAINT DF_Units_Active DEFAULT 1,
      created_at     DATETIME2(0)      NOT NULL CONSTRAINT DF_Units_CreatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF OBJECT_ID('dbo.Manufacturers', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.Manufacturers (
      id             INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Manufacturers PRIMARY KEY,
      user_id        INT               NOT NULL,
      company_id     INT               NULL,
      name           NVARCHAR(150)     NOT NULL,
      code           NVARCHAR(40)      NULL,
      contact_person NVARCHAR(120)     NULL,
      email          NVARCHAR(200)     NULL,
      phone          NVARCHAR(40)      NULL,
      mobile         NVARCHAR(40)      NULL,
      address        NVARCHAR(300)     NULL,
      city           NVARCHAR(100)     NULL,
      state          NVARCHAR(100)     NULL,
      pincode        NVARCHAR(15)      NULL,
      gstin          NVARCHAR(20)      NULL,
      pan            NVARCHAR(20)      NULL,
      website        NVARCHAR(250)     NULL,
      notes          NVARCHAR(500)     NULL,
      active         BIT               NOT NULL CONSTRAINT DF_Mfg_Active DEFAULT 1,
      created_at     DATETIME2(0)      NOT NULL CONSTRAINT DF_Mfg_CreatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF OBJECT_ID('dbo.ProductAttributes', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.ProductAttributes (
      id           INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ProductAttributes PRIMARY KEY,
      user_id      INT               NOT NULL,
      company_id   INT               NULL,
      name         NVARCHAR(120)     NOT NULL,
      slug         NVARCHAR(120)     NOT NULL,
      display_type NVARCHAR(30)      NOT NULL CONSTRAINT DF_Attr_Display DEFAULT N'Dropdown',
      sort_order   INT               NOT NULL CONSTRAINT DF_Attr_Order DEFAULT 0,
      active       BIT               NOT NULL CONSTRAINT DF_Attr_Active DEFAULT 1,
      created_at   DATETIME2(0)      NOT NULL CONSTRAINT DF_Attr_CreatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF OBJECT_ID('dbo.Warehouses', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.Warehouses (
      id             INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Warehouses PRIMARY KEY,
      user_id        INT               NOT NULL,
      company_id     INT               NULL,
      name           NVARCHAR(150)     NOT NULL,
      code           NVARCHAR(40)      NULL,
      type           NVARCHAR(40)      NOT NULL CONSTRAINT DF_Wh_Type DEFAULT N'Main Warehouse',
      state          NVARCHAR(100)     NULL,
      city           NVARCHAR(100)     NULL,
      area           NVARCHAR(120)     NULL,
      pincode        NVARCHAR(15)      NULL,
      street_address NVARCHAR(300)     NULL,
      capacity_sqft  DECIMAL(14,2)     NULL,
      manager_name   NVARCHAR(120)     NULL,
      manager_email  NVARCHAR(200)     NULL,
      manager_phone  NVARCHAR(40)      NULL,
      notes          NVARCHAR(500)     NULL,
      is_primary     BIT               NOT NULL CONSTRAINT DF_Wh_Primary DEFAULT 0,
      active         BIT               NOT NULL CONSTRAINT DF_Wh_Active DEFAULT 1,
      created_at     DATETIME2(0)      NOT NULL CONSTRAINT DF_Wh_CreatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF OBJECT_ID('dbo.StockLocations', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.StockLocations (
      id               INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_StockLocations PRIMARY KEY,
      user_id          INT               NOT NULL,
      company_id       INT               NULL,
      warehouse_id     INT               NOT NULL,
      name             NVARCHAR(120)     NOT NULL,
      code             NVARCHAR(40)      NULL,
      type             NVARCHAR(40)      NOT NULL CONSTRAINT DF_Loc_Type DEFAULT N'Rack',
      temperature_zone NVARCHAR(60)      NOT NULL CONSTRAINT DF_Loc_Temp DEFAULT N'Ambient (Normal)',
      aisle            NVARCHAR(40)      NULL,
      row_num          NVARCHAR(40)      NULL,
      level_num        NVARCHAR(40)      NULL,
      barcode          NVARCHAR(80)      NULL,
      capacity         DECIMAL(14,2)     NULL,
      description      NVARCHAR(500)     NULL,
      active           BIT               NOT NULL CONSTRAINT DF_Loc_Active DEFAULT 1,
      created_at       DATETIME2(0)      NOT NULL CONSTRAINT DF_Loc_CreatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF OBJECT_ID('dbo.Products', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.Products (
      id                    INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Products PRIMARY KEY,
      user_id               INT               NOT NULL,
      company_id            INT               NULL,
      type                  NVARCHAR(20)      NOT NULL CONSTRAINT DF_Prod_Type DEFAULT N'Product',
      name                  NVARCHAR(200)     NOT NULL,
      invoice_name          NVARCHAR(200)     NOT NULL,
      sku                   NVARCHAR(80)      NULL,
      barcode               NVARCHAR(80)      NULL,
      category_id           INT               NULL,
      brand_id              INT               NULL,
      manufacturer_id       INT               NULL,
      unit_id               INT               NULL,
      active                BIT               NOT NULL CONSTRAINT DF_Prod_Active DEFAULT 1,
      description           NVARCHAR(1000)    NULL,
      images_json           NVARCHAR(MAX)     NULL,
      for_selling           BIT               NOT NULL CONSTRAINT DF_Prod_ForSelling DEFAULT 1,
      for_buying            BIT               NOT NULL CONSTRAINT DF_Prod_ForBuying DEFAULT 1,
      allow_priority_sales  BIT               NOT NULL CONSTRAINT DF_Prod_Priority DEFAULT 0,
      allow_secondary_sales BIT               NOT NULL CONSTRAINT DF_Prod_Secondary DEFAULT 0,
      purchase_price        DECIMAL(14,2)     NOT NULL CONSTRAINT DF_Prod_BuyPrice DEFAULT 0,
      mrp_enabled           BIT               NOT NULL CONSTRAINT DF_Prod_MrpEn DEFAULT 0,
      mrp                   DECIMAL(14,2)     NULL,
      selling_price         DECIMAL(14,2)     NOT NULL CONSTRAINT DF_Prod_SellPrice DEFAULT 0,
      discount_value        DECIMAL(14,2)     NOT NULL CONSTRAINT DF_Prod_DiscVal DEFAULT 0,
      discount_type         NVARCHAR(10)      NOT NULL CONSTRAINT DF_Prod_DiscType DEFAULT N'%',
      vendors_json          NVARCHAR(MAX)     NULL,
      cess_percent          DECIMAL(8,2)      NOT NULL CONSTRAINT DF_Prod_Cess DEFAULT 0,
      hsn_sac_code          NVARCHAR(30)      NULL,
      gst_rate              NVARCHAR(10)      NULL,
      tax_mode              NVARCHAR(20)      NOT NULL CONSTRAINT DF_Prod_TaxMode DEFAULT N'Exclude Tax',
      commission_type       NVARCHAR(80)      NULL,
      track_inventory       BIT               NOT NULL CONSTRAINT DF_Prod_TrackInv DEFAULT 1,
      track_imei            BIT               NOT NULL CONSTRAINT DF_Prod_TrackImei DEFAULT 0,
      warehouse_id          INT               NULL,
      location_id           INT               NULL,
      opening_stock         DECIMAL(14,3)     NOT NULL CONSTRAINT DF_Prod_OpenStock DEFAULT 0,
      opening_stock_value   DECIMAL(14,2)     NOT NULL CONSTRAINT DF_Prod_OpenVal DEFAULT 0,
      current_stock         DECIMAL(14,3)     NOT NULL CONSTRAINT DF_Prod_CurStock DEFAULT 0,
      min_stock             DECIMAL(14,3)     NOT NULL CONSTRAINT DF_Prod_MinStock DEFAULT 0,
      max_stock             DECIMAL(14,3)     NOT NULL CONSTRAINT DF_Prod_MaxStock DEFAULT 0,
      low_stock_alert       DECIMAL(14,3)     NOT NULL CONSTRAINT DF_Prod_LowAlert DEFAULT 0,
      sessions_granted      INT               NULL,
      minutes_per_session   INT               NULL,
      validity_days         INT               NULL,
      components_json       NVARCHAR(MAX)     NULL,
      show_in_online_store  BIT               NOT NULL CONSTRAINT DF_Prod_Online DEFAULT 1,
      min_app_qty           NVARCHAR(30)      NULL,
      step_app_qty          NVARCHAR(30)      NULL,
      last_movement_days    INT               NOT NULL CONSTRAINT DF_Prod_LastMov DEFAULT 0,
      created_at            DATETIME2(0)      NOT NULL CONSTRAINT DF_Prod_CreatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF OBJECT_ID('dbo.StockAdjustments', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.StockAdjustments (
      id          INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_StockAdjustments PRIMARY KEY,
      user_id     INT               NOT NULL,
      company_id  INT               NULL,
      date_str    NVARCHAR(20)      NOT NULL,
      product_id  INT               NOT NULL,
      type        NVARCHAR(20)      NOT NULL,
      reason      NVARCHAR(100)     NOT NULL,
      quantity    DECIMAL(14,3)     NOT NULL,
      adjusted_by NVARCHAR(120)     NOT NULL,
      notes       NVARCHAR(500)     NULL,
      created_at  DATETIME2(0)      NOT NULL CONSTRAINT DF_Adj_CreatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF OBJECT_ID('dbo.PriceGroups', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.PriceGroups (
      id         INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PriceGroups PRIMARY KEY,
      user_id    INT               NOT NULL,
      company_id INT               NULL,
      name       NVARCHAR(120)     NOT NULL,
      code       NVARCHAR(40)      NULL,
      sort_order INT               NOT NULL CONSTRAINT DF_PG_Order DEFAULT 0,
      basis      NVARCHAR(30)      NOT NULL CONSTRAINT DF_PG_Basis DEFAULT N'% off base',
      value      DECIMAL(14,2)     NOT NULL CONSTRAINT DF_PG_Value DEFAULT 0,
      is_default BIT               NOT NULL CONSTRAINT DF_PG_Default DEFAULT 0,
      active     BIT               NOT NULL CONSTRAINT DF_PG_Active DEFAULT 1,
      created_at DATETIME2(0)      NOT NULL CONSTRAINT DF_PG_CreatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF OBJECT_ID('dbo.PricingMatrix', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.PricingMatrix (
      id             INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PricingMatrix PRIMARY KEY,
      user_id        INT               NOT NULL,
      company_id     INT               NULL,
      product_id     INT               NOT NULL,
      price_group_id INT               NOT NULL,
      price          DECIMAL(14,2)     NOT NULL,
      updated_at     DATETIME2(0)      NOT NULL CONSTRAINT DF_PM_UpdatedAt DEFAULT SYSUTCDATETIME()
    );
  END;

  IF OBJECT_ID('dbo.RateChangeHistory', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.RateChangeHistory (
      id             INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_RateChangeHistory PRIMARY KEY,
      user_id        INT               NOT NULL,
      company_id     INT               NULL,
      when_str       NVARCHAR(30)      NOT NULL,
      product_id     INT               NOT NULL,
      price_group_id INT               NOT NULL,
      old_price      DECIMAL(14,2)     NOT NULL,
      new_price      DECIMAL(14,2)     NOT NULL,
      source         NVARCHAR(40)      NOT NULL,
      changed_by     NVARCHAR(120)     NOT NULL,
      created_at     DATETIME2(0)      NOT NULL CONSTRAINT DF_RCH_CreatedAt DEFAULT SYSUTCDATETIME()
    );
  END;
`

export async function ensureProductsSchema() {
  await pool.request().query(CREATE_PRODUCTS_TABLES)
}
