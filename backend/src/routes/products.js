import { Router } from 'express'
import sql from 'mssql'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

function scopeOf(req) {
  const raw = req.headers['x-company-id']
  const parsed = raw ? Number(raw) : null
  return {
    userId: req.user.id,
    companyId: Number.isInteger(parsed) && parsed > 0 ? parsed : null,
  }
}

function scopedReq(req) {
  const { userId, companyId } = scopeOf(req)
  return pool
    .request()
    .input('userId', sql.Int, userId)
    .input('companyId', sql.Int, companyId)
}

function scopeWhere(alias = '') {
  const p = alias ? `${alias}.` : ''
  return `${p}user_id = @userId AND (@companyId IS NULL OR ${p}company_id = @companyId)`
}

function parseJson(raw, fallback) {
  if (!raw) return fallback
  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function toIdStr(val) {
  return val === null || val === undefined ? '' : String(val)
}

function toIntOrNull(val) {
  if (val === '' || val === null || val === undefined) return null
  const n = Number(val)
  return Number.isInteger(n) && n > 0 ? n : null
}

function toNum(val, fallback = 0) {
  if (val === '' || val === null || val === undefined) return fallback
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function mapCategory(r) {
  return {
    id: String(r.id),
    name: r.name,
    parentId: toIdStr(r.parent_id),
    description: r.description || '',
    displayOrder: r.display_order ?? 0,
    active: Boolean(r.active),
  }
}

function mapBrand(r) {
  return {
    id: String(r.id),
    name: r.name,
    description: r.description || '',
    active: Boolean(r.active),
  }
}

function mapUnit(r) {
  return {
    id: String(r.id),
    name: r.name,
    shortName: r.short_name,
    type: r.type,
    decimalPlaces: r.decimal_places ?? 0,
    active: Boolean(r.active),
  }
}

function mapManufacturer(r) {
  return {
    id: String(r.id),
    name: r.name,
    code: r.code || '',
    contactPerson: r.contact_person || '',
    email: r.email || '',
    phone: r.phone || '',
    mobile: r.mobile || '',
    address: r.address || '',
    city: r.city || '',
    state: r.state || '',
    pincode: r.pincode || '',
    gstin: r.gstin || '',
    pan: r.pan || '',
    website: r.website || '',
    notes: r.notes || '',
    active: Boolean(r.active),
  }
}

function mapAttribute(r) {
  return {
    id: String(r.id),
    name: r.name,
    slug: r.slug,
    displayType: r.display_type,
    sortOrder: r.sort_order ?? 0,
    active: Boolean(r.active),
  }
}

function mapWarehouse(r) {
  return {
    id: String(r.id),
    name: r.name,
    code: r.code || '',
    type: r.type,
    state: r.state || '',
    city: r.city || '',
    area: r.area || '',
    pincode: r.pincode || '',
    streetAddress: r.street_address || '',
    capacitySqft: r.capacity_sqft ?? '',
    managerName: r.manager_name || '',
    managerEmail: r.manager_email || '',
    managerPhone: r.manager_phone || '',
    notes: r.notes || '',
    isPrimary: Boolean(r.is_primary),
    active: Boolean(r.active),
  }
}

function mapLocation(r) {
  return {
    id: String(r.id),
    warehouseId: toIdStr(r.warehouse_id),
    name: r.name,
    code: r.code || '',
    type: r.type,
    temperatureZone: r.temperature_zone,
    aisle: r.aisle || '',
    row: r.row_num || '',
    level: r.level_num || '',
    barcode: r.barcode || '',
    capacity: r.capacity ?? '',
    description: r.description || '',
    active: Boolean(r.active),
  }
}

function mapProduct(r) {
  return {
    id: String(r.id),
    type: r.type,
    name: r.name,
    invoiceName: r.invoice_name,
    sku: r.sku || '',
    barcode: r.barcode || '',
    categoryId: toIdStr(r.category_id),
    brandId: toIdStr(r.brand_id),
    manufacturerId: toIdStr(r.manufacturer_id),
    unitId: toIdStr(r.unit_id),
    active: Boolean(r.active),
    description: r.description || '',
    images: parseJson(r.images_json, []),
    forSelling: Boolean(r.for_selling),
    forBuying: Boolean(r.for_buying),
    allowPrioritySales: Boolean(r.allow_priority_sales),
    allowSecondarySales: Boolean(r.allow_secondary_sales),
    purchasePrice: Number(r.purchase_price || 0),
    mrpEnabled: Boolean(r.mrp_enabled),
    mrp: r.mrp ?? '',
    sellingPrice: Number(r.selling_price || 0),
    discountValue: Number(r.discount_value || 0),
    discountType: r.discount_type || '%',
    vendors: parseJson(r.vendors_json, []),
    cessPercent: Number(r.cess_percent || 0),
    hsnSacCode: r.hsn_sac_code || '',
    gstRate: r.gst_rate || '18',
    taxMode: r.tax_mode || 'Exclude Tax',
    commissionType: r.commission_type || 'No commission',
    trackInventory: Boolean(r.track_inventory),
    trackImei: Boolean(r.track_imei),
    warehouseId: toIdStr(r.warehouse_id),
    locationId: toIdStr(r.location_id),
    openingStock: Number(r.opening_stock || 0),
    openingStockValue: Number(r.opening_stock_value || 0),
    currentStock: Number(r.current_stock || 0),
    minStock: Number(r.min_stock || 0),
    maxStock: Number(r.max_stock || 0),
    lowStockAlert: Number(r.low_stock_alert || 0),
    sessionsGranted: r.sessions_granted ?? '',
    minutesPerSession: r.minutes_per_session ?? '',
    validityDays: r.validity_days ?? '',
    components: parseJson(r.components_json, []),
    showInOnlineStore: Boolean(r.show_in_online_store),
    minAppQty: r.min_app_qty || '',
    stepAppQty: r.step_app_qty || '',
    lastMovementDays: r.last_movement_days ?? 0,
  }
}

function mapAdjustment(r) {
  return {
    id: String(r.id),
    date: r.date_str,
    productId: String(r.product_id),
    type: r.type,
    reason: r.reason,
    quantity: Number(r.quantity || 0),
    adjustedBy: r.adjusted_by,
    notes: r.notes || '',
  }
}

function mapPriceGroup(r) {
  return {
    id: String(r.id),
    name: r.name,
    code: r.code || '',
    sortOrder: r.sort_order ?? 0,
    basis: r.basis,
    value: Number(r.value || 0),
    isDefault: Boolean(r.is_default),
    active: Boolean(r.active),
  }
}

function mapRateHistory(r) {
  return {
    id: String(r.id),
    when: r.when_str,
    productId: String(r.product_id),
    priceGroupId: String(r.price_group_id),
    oldPrice: Number(r.old_price || 0),
    newPrice: Number(r.new_price || 0),
    source: r.source,
    by: r.changed_by,
  }
}

// GET /api/products/bootstrap — fetch all Products module collections in one call
router.get('/bootstrap', async (req, res) => {
  const w = scopeWhere()
  const [cats, brds, unts, mfgs, attrs, whs, locs, prods, adjs, pgs, matrix, hist] =
    await Promise.all([
      scopedReq(req).query(`SELECT * FROM dbo.ProductCategories WHERE ${w} ORDER BY display_order ASC, id DESC`),
      scopedReq(req).query(`SELECT * FROM dbo.Brands WHERE ${w} ORDER BY id DESC`),
      scopedReq(req).query(`SELECT * FROM dbo.Units WHERE ${w} ORDER BY id DESC`),
      scopedReq(req).query(`SELECT * FROM dbo.Manufacturers WHERE ${w} ORDER BY id DESC`),
      scopedReq(req).query(`SELECT * FROM dbo.ProductAttributes WHERE ${w} ORDER BY sort_order ASC, id DESC`),
      scopedReq(req).query(`SELECT * FROM dbo.Warehouses WHERE ${w} ORDER BY id DESC`),
      scopedReq(req).query(`SELECT * FROM dbo.StockLocations WHERE ${w} ORDER BY id DESC`),
      scopedReq(req).query(`SELECT * FROM dbo.Products WHERE ${w} ORDER BY id DESC`),
      scopedReq(req).query(`SELECT * FROM dbo.StockAdjustments WHERE ${w} ORDER BY id DESC`),
      scopedReq(req).query(`SELECT * FROM dbo.PriceGroups WHERE ${w} ORDER BY sort_order ASC, id DESC`),
      scopedReq(req).query(`SELECT * FROM dbo.PricingMatrix WHERE ${w}`),
      scopedReq(req).query(`SELECT * FROM dbo.RateChangeHistory WHERE ${w} ORDER BY id DESC`),
    ])

  const matrixPrices = {}
  for (const row of matrix.recordset) {
    matrixPrices[`${row.product_id}:${row.price_group_id}`] = Number(row.price)
  }

  return res.json({
    categories: cats.recordset.map(mapCategory),
    brands: brds.recordset.map(mapBrand),
    units: unts.recordset.map(mapUnit),
    manufacturers: mfgs.recordset.map(mapManufacturer),
    attributes: attrs.recordset.map(mapAttribute),
    warehouses: whs.recordset.map(mapWarehouse),
    locations: locs.recordset.map(mapLocation),
    products: prods.recordset.map(mapProduct),
    adjustments: adjs.recordset.map(mapAdjustment),
    priceGroups: pgs.recordset.map(mapPriceGroup),
    matrixPrices,
    rateHistory: hist.recordset.map(mapRateHistory),
  })
})

/* ============================================================
   Categories
   ============================================================ */

router.get('/categories', async (req, res) => {
  const r = await scopedReq(req).query(
    `SELECT * FROM dbo.ProductCategories WHERE ${scopeWhere()} ORDER BY display_order ASC, id DESC`,
  )
  res.json({ categories: r.recordset.map(mapCategory) })
})

router.post('/categories', async (req, res) => {
  const name = String(req.body?.name || '').trim()
  if (!name) return res.status(400).json({ message: 'Category Name is required.' })

  const r = await scopedReq(req)
    .input('name', sql.NVarChar(150), name)
    .input('parentId', sql.Int, toIntOrNull(req.body?.parentId))
    .input('description', sql.NVarChar(500), String(req.body?.description || '').trim() || null)
    .input('displayOrder', sql.Int, toNum(req.body?.displayOrder, 0))
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `INSERT INTO dbo.ProductCategories (user_id, company_id, name, parent_id, description, display_order, active)
       OUTPUT INSERTED.*
       VALUES (@userId, @companyId, @name, @parentId, @description, @displayOrder, @active)`,
    )
  res.status(201).json({ category: mapCategory(r.recordset[0]) })
})

router.put('/categories/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  const name = String(req.body?.name || '').trim()
  if (!id) return res.status(400).json({ message: 'Invalid category id.' })
  if (!name) return res.status(400).json({ message: 'Category Name is required.' })

  const r = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('name', sql.NVarChar(150), name)
    .input('parentId', sql.Int, toIntOrNull(req.body?.parentId))
    .input('description', sql.NVarChar(500), String(req.body?.description || '').trim() || null)
    .input('displayOrder', sql.Int, toNum(req.body?.displayOrder, 0))
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `UPDATE dbo.ProductCategories
       SET name = @name, parent_id = @parentId, description = @description, display_order = @displayOrder, active = @active
       OUTPUT INSERTED.*
       WHERE id = @id AND ${scopeWhere()}`,
    )
  if (!r.recordset.length) return res.status(404).json({ message: 'Category not found.' })
  res.json({ category: mapCategory(r.recordset[0]) })
})

router.delete('/categories/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid category id.' })
  await scopedReq(req).input('id', sql.Int, id).query(`DELETE FROM dbo.ProductCategories WHERE id = @id AND ${scopeWhere()}`)
  res.json({ ok: true })
})

/* ============================================================
   Brands
   ============================================================ */

router.get('/brands', async (req, res) => {
  const r = await scopedReq(req).query(`SELECT * FROM dbo.Brands WHERE ${scopeWhere()} ORDER BY id DESC`)
  res.json({ brands: r.recordset.map(mapBrand) })
})

router.post('/brands', async (req, res) => {
  const name = String(req.body?.name || '').trim()
  if (!name) return res.status(400).json({ message: 'Brand Name is required.' })

  const r = await scopedReq(req)
    .input('name', sql.NVarChar(150), name)
    .input('description', sql.NVarChar(500), String(req.body?.description || '').trim() || null)
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `INSERT INTO dbo.Brands (user_id, company_id, name, description, active)
       OUTPUT INSERTED.*
       VALUES (@userId, @companyId, @name, @description, @active)`,
    )
  res.status(201).json({ brand: mapBrand(r.recordset[0]) })
})

router.put('/brands/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  const name = String(req.body?.name || '').trim()
  if (!id) return res.status(400).json({ message: 'Invalid brand id.' })
  if (!name) return res.status(400).json({ message: 'Brand Name is required.' })

  const r = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('name', sql.NVarChar(150), name)
    .input('description', sql.NVarChar(500), String(req.body?.description || '').trim() || null)
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `UPDATE dbo.Brands SET name = @name, description = @description, active = @active
       OUTPUT INSERTED.* WHERE id = @id AND ${scopeWhere()}`,
    )
  if (!r.recordset.length) return res.status(404).json({ message: 'Brand not found.' })
  res.json({ brand: mapBrand(r.recordset[0]) })
})

router.delete('/brands/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid brand id.' })
  await scopedReq(req).input('id', sql.Int, id).query(`DELETE FROM dbo.Brands WHERE id = @id AND ${scopeWhere()}`)
  res.json({ ok: true })
})

/* ============================================================
   Units
   ============================================================ */

router.get('/units', async (req, res) => {
  const r = await scopedReq(req).query(`SELECT * FROM dbo.Units WHERE ${scopeWhere()} ORDER BY id DESC`)
  res.json({ units: r.recordset.map(mapUnit) })
})

router.post('/units', async (req, res) => {
  const name = String(req.body?.name || '').trim()
  const shortName = String(req.body?.shortName || '').trim()
  if (!name || !shortName) return res.status(400).json({ message: 'Unit Name and Short Name are required.' })

  const r = await scopedReq(req)
    .input('name', sql.NVarChar(100), name)
    .input('shortName', sql.NVarChar(30), shortName)
    .input('type', sql.NVarChar(20), String(req.body?.type || 'Product'))
    .input('decimalPlaces', sql.Int, toNum(req.body?.decimalPlaces, 0))
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `INSERT INTO dbo.Units (user_id, company_id, name, short_name, type, decimal_places, active)
       OUTPUT INSERTED.*
       VALUES (@userId, @companyId, @name, @shortName, @type, @decimalPlaces, @active)`,
    )
  res.status(201).json({ unit: mapUnit(r.recordset[0]) })
})

router.put('/units/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  const name = String(req.body?.name || '').trim()
  const shortName = String(req.body?.shortName || '').trim()
  if (!id) return res.status(400).json({ message: 'Invalid unit id.' })
  if (!name || !shortName) return res.status(400).json({ message: 'Unit Name and Short Name are required.' })

  const r = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('name', sql.NVarChar(100), name)
    .input('shortName', sql.NVarChar(30), shortName)
    .input('type', sql.NVarChar(20), String(req.body?.type || 'Product'))
    .input('decimalPlaces', sql.Int, toNum(req.body?.decimalPlaces, 0))
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `UPDATE dbo.Units SET name = @name, short_name = @shortName, type = @type, decimal_places = @decimalPlaces, active = @active
       OUTPUT INSERTED.* WHERE id = @id AND ${scopeWhere()}`,
    )
  if (!r.recordset.length) return res.status(404).json({ message: 'Unit not found.' })
  res.json({ unit: mapUnit(r.recordset[0]) })
})

router.delete('/units/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid unit id.' })
  await scopedReq(req).input('id', sql.Int, id).query(`DELETE FROM dbo.Units WHERE id = @id AND ${scopeWhere()}`)
  res.json({ ok: true })
})

/* ============================================================
   Manufacturers
   ============================================================ */

router.post('/manufacturers', async (req, res) => {
  const name = String(req.body?.name || '').trim()
  if (!name) return res.status(400).json({ message: 'Manufacturer Name is required.' })

  const r = await scopedReq(req)
    .input('name', sql.NVarChar(150), name)
    .input('code', sql.NVarChar(40), String(req.body?.code || '').trim() || null)
    .input('contactPerson', sql.NVarChar(120), String(req.body?.contactPerson || '').trim() || null)
    .input('email', sql.NVarChar(200), String(req.body?.email || '').trim() || null)
    .input('phone', sql.NVarChar(40), String(req.body?.phone || '').trim() || null)
    .input('mobile', sql.NVarChar(40), String(req.body?.mobile || '').trim() || null)
    .input('address', sql.NVarChar(300), String(req.body?.address || '').trim() || null)
    .input('city', sql.NVarChar(100), String(req.body?.city || '').trim() || null)
    .input('state', sql.NVarChar(100), String(req.body?.state || '').trim() || null)
    .input('pincode', sql.NVarChar(15), String(req.body?.pincode || '').trim() || null)
    .input('gstin', sql.NVarChar(20), String(req.body?.gstin || '').trim() || null)
    .input('pan', sql.NVarChar(20), String(req.body?.pan || '').trim() || null)
    .input('website', sql.NVarChar(250), String(req.body?.website || '').trim() || null)
    .input('notes', sql.NVarChar(500), String(req.body?.notes || '').trim() || null)
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `INSERT INTO dbo.Manufacturers (user_id, company_id, name, code, contact_person, email, phone, mobile, address, city, state, pincode, gstin, pan, website, notes, active)
       OUTPUT INSERTED.*
       VALUES (@userId, @companyId, @name, @code, @contactPerson, @email, @phone, @mobile, @address, @city, @state, @pincode, @gstin, @pan, @website, @notes, @active)`,
    )
  res.status(201).json({ manufacturer: mapManufacturer(r.recordset[0]) })
})

router.put('/manufacturers/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  const name = String(req.body?.name || '').trim()
  if (!id) return res.status(400).json({ message: 'Invalid manufacturer id.' })
  if (!name) return res.status(400).json({ message: 'Manufacturer Name is required.' })

  const r = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('name', sql.NVarChar(150), name)
    .input('code', sql.NVarChar(40), String(req.body?.code || '').trim() || null)
    .input('contactPerson', sql.NVarChar(120), String(req.body?.contactPerson || '').trim() || null)
    .input('email', sql.NVarChar(200), String(req.body?.email || '').trim() || null)
    .input('phone', sql.NVarChar(40), String(req.body?.phone || '').trim() || null)
    .input('mobile', sql.NVarChar(40), String(req.body?.mobile || '').trim() || null)
    .input('address', sql.NVarChar(300), String(req.body?.address || '').trim() || null)
    .input('city', sql.NVarChar(100), String(req.body?.city || '').trim() || null)
    .input('state', sql.NVarChar(100), String(req.body?.state || '').trim() || null)
    .input('pincode', sql.NVarChar(15), String(req.body?.pincode || '').trim() || null)
    .input('gstin', sql.NVarChar(20), String(req.body?.gstin || '').trim() || null)
    .input('pan', sql.NVarChar(20), String(req.body?.pan || '').trim() || null)
    .input('website', sql.NVarChar(250), String(req.body?.website || '').trim() || null)
    .input('notes', sql.NVarChar(500), String(req.body?.notes || '').trim() || null)
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `UPDATE dbo.Manufacturers
       SET name=@name, code=@code, contact_person=@contactPerson, email=@email, phone=@phone, mobile=@mobile,
           address=@address, city=@city, state=@state, pincode=@pincode, gstin=@gstin, pan=@pan, website=@website, notes=@notes, active=@active
       OUTPUT INSERTED.* WHERE id = @id AND ${scopeWhere()}`,
    )
  if (!r.recordset.length) return res.status(404).json({ message: 'Manufacturer not found.' })
  res.json({ manufacturer: mapManufacturer(r.recordset[0]) })
})

router.delete('/manufacturers/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid manufacturer id.' })
  await scopedReq(req).input('id', sql.Int, id).query(`DELETE FROM dbo.Manufacturers WHERE id = @id AND ${scopeWhere()}`)
  res.json({ ok: true })
})

/* ============================================================
   Product Attributes
   ============================================================ */

router.post('/attributes', async (req, res) => {
  const name = String(req.body?.name || '').trim()
  const slug = String(req.body?.slug || '').trim()
  if (!name || !slug) return res.status(400).json({ message: 'Attribute Name and Slug are required.' })

  const r = await scopedReq(req)
    .input('name', sql.NVarChar(120), name)
    .input('slug', sql.NVarChar(120), slug)
    .input('displayType', sql.NVarChar(30), String(req.body?.displayType || 'Dropdown'))
    .input('sortOrder', sql.Int, toNum(req.body?.sortOrder, 0))
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `INSERT INTO dbo.ProductAttributes (user_id, company_id, name, slug, display_type, sort_order, active)
       OUTPUT INSERTED.* VALUES (@userId, @companyId, @name, @slug, @displayType, @sortOrder, @active)`,
    )
  res.status(201).json({ attribute: mapAttribute(r.recordset[0]) })
})

router.put('/attributes/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  const name = String(req.body?.name || '').trim()
  const slug = String(req.body?.slug || '').trim()
  if (!id) return res.status(400).json({ message: 'Invalid attribute id.' })
  if (!name || !slug) return res.status(400).json({ message: 'Attribute Name and Slug are required.' })

  const r = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('name', sql.NVarChar(120), name)
    .input('slug', sql.NVarChar(120), slug)
    .input('displayType', sql.NVarChar(30), String(req.body?.displayType || 'Dropdown'))
    .input('sortOrder', sql.Int, toNum(req.body?.sortOrder, 0))
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `UPDATE dbo.ProductAttributes SET name=@name, slug=@slug, display_type=@displayType, sort_order=@sortOrder, active=@active
       OUTPUT INSERTED.* WHERE id = @id AND ${scopeWhere()}`,
    )
  if (!r.recordset.length) return res.status(404).json({ message: 'Attribute not found.' })
  res.json({ attribute: mapAttribute(r.recordset[0]) })
})

router.delete('/attributes/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid attribute id.' })
  await scopedReq(req).input('id', sql.Int, id).query(`DELETE FROM dbo.ProductAttributes WHERE id = @id AND ${scopeWhere()}`)
  res.json({ ok: true })
})

/* ============================================================
   Warehouses
   ============================================================ */

router.post('/warehouses', async (req, res) => {
  const name = String(req.body?.name || '').trim()
  if (!name) return res.status(400).json({ message: 'Warehouse Name is required.' })
  const isPrimary = req.body?.isPrimary === true

  if (isPrimary) {
    await scopedReq(req).query(`UPDATE dbo.Warehouses SET is_primary = 0 WHERE ${scopeWhere()}`)
  }

  const r = await scopedReq(req)
    .input('name', sql.NVarChar(150), name)
    .input('code', sql.NVarChar(40), String(req.body?.code || '').trim() || null)
    .input('type', sql.NVarChar(40), String(req.body?.type || 'Main Warehouse'))
    .input('state', sql.NVarChar(100), String(req.body?.state || '').trim() || null)
    .input('city', sql.NVarChar(100), String(req.body?.city || '').trim() || null)
    .input('area', sql.NVarChar(120), String(req.body?.area || '').trim() || null)
    .input('pincode', sql.NVarChar(15), String(req.body?.pincode || '').trim() || null)
    .input('streetAddress', sql.NVarChar(300), String(req.body?.streetAddress || '').trim() || null)
    .input('capacitySqft', sql.Decimal(14, 2), req.body?.capacitySqft === '' ? null : toNum(req.body?.capacitySqft, null))
    .input('managerName', sql.NVarChar(120), String(req.body?.managerName || '').trim() || null)
    .input('managerEmail', sql.NVarChar(200), String(req.body?.managerEmail || '').trim() || null)
    .input('managerPhone', sql.NVarChar(40), String(req.body?.managerPhone || '').trim() || null)
    .input('notes', sql.NVarChar(500), String(req.body?.notes || '').trim() || null)
    .input('isPrimary', sql.Bit, isPrimary ? 1 : 0)
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `INSERT INTO dbo.Warehouses (user_id, company_id, name, code, type, state, city, area, pincode, street_address, capacity_sqft, manager_name, manager_email, manager_phone, notes, is_primary, active)
       OUTPUT INSERTED.*
       VALUES (@userId, @companyId, @name, @code, @type, @state, @city, @area, @pincode, @streetAddress, @capacitySqft, @managerName, @managerEmail, @managerPhone, @notes, @isPrimary, @active)`,
    )
  res.status(201).json({ warehouse: mapWarehouse(r.recordset[0]) })
})

router.put('/warehouses/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  const name = String(req.body?.name || '').trim()
  if (!id) return res.status(400).json({ message: 'Invalid warehouse id.' })
  if (!name) return res.status(400).json({ message: 'Warehouse Name is required.' })
  const isPrimary = req.body?.isPrimary === true

  if (isPrimary) {
    await scopedReq(req).query(`UPDATE dbo.Warehouses SET is_primary = 0 WHERE ${scopeWhere()}`)
  }

  const r = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('name', sql.NVarChar(150), name)
    .input('code', sql.NVarChar(40), String(req.body?.code || '').trim() || null)
    .input('type', sql.NVarChar(40), String(req.body?.type || 'Main Warehouse'))
    .input('state', sql.NVarChar(100), String(req.body?.state || '').trim() || null)
    .input('city', sql.NVarChar(100), String(req.body?.city || '').trim() || null)
    .input('area', sql.NVarChar(120), String(req.body?.area || '').trim() || null)
    .input('pincode', sql.NVarChar(15), String(req.body?.pincode || '').trim() || null)
    .input('streetAddress', sql.NVarChar(300), String(req.body?.streetAddress || '').trim() || null)
    .input('capacitySqft', sql.Decimal(14, 2), req.body?.capacitySqft === '' ? null : toNum(req.body?.capacitySqft, null))
    .input('managerName', sql.NVarChar(120), String(req.body?.managerName || '').trim() || null)
    .input('managerEmail', sql.NVarChar(200), String(req.body?.managerEmail || '').trim() || null)
    .input('managerPhone', sql.NVarChar(40), String(req.body?.managerPhone || '').trim() || null)
    .input('notes', sql.NVarChar(500), String(req.body?.notes || '').trim() || null)
    .input('isPrimary', sql.Bit, isPrimary ? 1 : 0)
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `UPDATE dbo.Warehouses
       SET name=@name, code=@code, type=@type, state=@state, city=@city, area=@area, pincode=@pincode,
           street_address=@streetAddress, capacity_sqft=@capacitySqft, manager_name=@managerName,
           manager_email=@managerEmail, manager_phone=@managerPhone, notes=@notes, is_primary=@isPrimary, active=@active
       OUTPUT INSERTED.* WHERE id = @id AND ${scopeWhere()}`,
    )
  if (!r.recordset.length) return res.status(404).json({ message: 'Warehouse not found.' })
  res.json({ warehouse: mapWarehouse(r.recordset[0]) })
})

router.delete('/warehouses/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid warehouse id.' })
  await scopedReq(req).input('id', sql.Int, id).query(`DELETE FROM dbo.Warehouses WHERE id = @id AND ${scopeWhere()}`)
  res.json({ ok: true })
})

/* ============================================================
   Stock Locations
   ============================================================ */

router.post('/locations', async (req, res) => {
  const warehouseId = toIntOrNull(req.body?.warehouseId)
  const name = String(req.body?.name || '').trim()
  if (!warehouseId || !name) {
    return res.status(400).json({ message: 'Warehouse and Location Name are required.' })
  }

  const r = await scopedReq(req)
    .input('warehouseId', sql.Int, warehouseId)
    .input('name', sql.NVarChar(120), name)
    .input('code', sql.NVarChar(40), String(req.body?.code || '').trim() || null)
    .input('type', sql.NVarChar(40), String(req.body?.type || 'Rack'))
    .input('temperatureZone', sql.NVarChar(60), String(req.body?.temperatureZone || 'Ambient (Normal)'))
    .input('aisle', sql.NVarChar(40), String(req.body?.aisle || '').trim() || null)
    .input('rowNum', sql.NVarChar(40), String(req.body?.row || '').trim() || null)
    .input('levelNum', sql.NVarChar(40), String(req.body?.level || '').trim() || null)
    .input('barcode', sql.NVarChar(80), String(req.body?.barcode || '').trim() || null)
    .input('capacity', sql.Decimal(14, 2), req.body?.capacity === '' ? null : toNum(req.body?.capacity, null))
    .input('description', sql.NVarChar(500), String(req.body?.description || '').trim() || null)
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `INSERT INTO dbo.StockLocations (user_id, company_id, warehouse_id, name, code, type, temperature_zone, aisle, row_num, level_num, barcode, capacity, description, active)
       OUTPUT INSERTED.*
       VALUES (@userId, @companyId, @warehouseId, @name, @code, @type, @temperatureZone, @aisle, @rowNum, @levelNum, @barcode, @capacity, @description, @active)`,
    )
  res.status(201).json({ location: mapLocation(r.recordset[0]) })
})

router.put('/locations/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  const warehouseId = toIntOrNull(req.body?.warehouseId)
  const name = String(req.body?.name || '').trim()
  if (!id) return res.status(400).json({ message: 'Invalid location id.' })
  if (!warehouseId || !name) {
    return res.status(400).json({ message: 'Warehouse and Location Name are required.' })
  }

  const r = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('warehouseId', sql.Int, warehouseId)
    .input('name', sql.NVarChar(120), name)
    .input('code', sql.NVarChar(40), String(req.body?.code || '').trim() || null)
    .input('type', sql.NVarChar(40), String(req.body?.type || 'Rack'))
    .input('temperatureZone', sql.NVarChar(60), String(req.body?.temperatureZone || 'Ambient (Normal)'))
    .input('aisle', sql.NVarChar(40), String(req.body?.aisle || '').trim() || null)
    .input('rowNum', sql.NVarChar(40), String(req.body?.row || '').trim() || null)
    .input('levelNum', sql.NVarChar(40), String(req.body?.level || '').trim() || null)
    .input('barcode', sql.NVarChar(80), String(req.body?.barcode || '').trim() || null)
    .input('capacity', sql.Decimal(14, 2), req.body?.capacity === '' ? null : toNum(req.body?.capacity, null))
    .input('description', sql.NVarChar(500), String(req.body?.description || '').trim() || null)
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `UPDATE dbo.StockLocations
       SET warehouse_id=@warehouseId, name=@name, code=@code, type=@type, temperature_zone=@temperatureZone,
           aisle=@aisle, row_num=@rowNum, level_num=@levelNum, barcode=@barcode, capacity=@capacity, description=@description, active=@active
       OUTPUT INSERTED.* WHERE id = @id AND ${scopeWhere()}`,
    )
  if (!r.recordset.length) return res.status(404).json({ message: 'Stock location not found.' })
  res.json({ location: mapLocation(r.recordset[0]) })
})

router.delete('/locations/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid location id.' })
  await scopedReq(req).input('id', sql.Int, id).query(`DELETE FROM dbo.StockLocations WHERE id = @id AND ${scopeWhere()}`)
  res.json({ ok: true })
})

/* ============================================================
   Products / Services / Bundles
   ============================================================ */

function bindProductInputs(request, body) {
  return request
    .input('type', sql.NVarChar(20), String(body?.type || 'Product'))
    .input('name', sql.NVarChar(200), String(body?.name || '').trim())
    .input('invoiceName', sql.NVarChar(200), String(body?.invoiceName || body?.name || '').trim())
    .input('sku', sql.NVarChar(80), String(body?.sku || '').trim() || null)
    .input('barcode', sql.NVarChar(80), String(body?.barcode || '').trim() || null)
    .input('categoryId', sql.Int, toIntOrNull(body?.categoryId))
    .input('brandId', sql.Int, toIntOrNull(body?.brandId))
    .input('manufacturerId', sql.Int, toIntOrNull(body?.manufacturerId))
    .input('unitId', sql.Int, toIntOrNull(body?.unitId))
    .input('active', sql.Bit, body?.active === false ? 0 : 1)
    .input('description', sql.NVarChar(1000), String(body?.description || '').trim() || null)
    .input('imagesJson', sql.NVarChar(sql.MAX), JSON.stringify(Array.isArray(body?.images) ? body.images : []))
    .input('forSelling', sql.Bit, body?.forSelling === false ? 0 : 1)
    .input('forBuying', sql.Bit, body?.forBuying === false ? 0 : 1)
    .input('allowPrioritySales', sql.Bit, body?.allowPrioritySales ? 1 : 0)
    .input('allowSecondarySales', sql.Bit, body?.allowSecondarySales ? 1 : 0)
    .input('purchasePrice', sql.Decimal(14, 2), toNum(body?.purchasePrice, 0))
    .input('mrpEnabled', sql.Bit, body?.mrpEnabled ? 1 : 0)
    .input('mrp', sql.Decimal(14, 2), body?.mrp === '' || body?.mrp === null ? null : toNum(body?.mrp, null))
    .input('sellingPrice', sql.Decimal(14, 2), toNum(body?.sellingPrice, 0))
    .input('discountValue', sql.Decimal(14, 2), toNum(body?.discountValue, 0))
    .input('discountType', sql.NVarChar(10), String(body?.discountType || '%'))
    .input('vendorsJson', sql.NVarChar(sql.MAX), JSON.stringify(Array.isArray(body?.vendors) ? body.vendors : []))
    .input('cessPercent', sql.Decimal(8, 2), toNum(body?.cessPercent, 0))
    .input('hsnSacCode', sql.NVarChar(30), String(body?.hsnSacCode || '').trim() || null)
    .input('gstRate', sql.NVarChar(10), String(body?.gstRate || '18'))
    .input('taxMode', sql.NVarChar(20), String(body?.taxMode || 'Exclude Tax'))
    .input('commissionType', sql.NVarChar(80), String(body?.commissionType || 'No commission'))
    .input('trackInventory', sql.Bit, body?.trackInventory ? 1 : 0)
    .input('trackImei', sql.Bit, body?.trackImei ? 1 : 0)
    .input('warehouseId', sql.Int, toIntOrNull(body?.warehouseId))
    .input('locationId', sql.Int, toIntOrNull(body?.locationId))
    .input('openingStock', sql.Decimal(14, 3), toNum(body?.openingStock, 0))
    .input('openingStockValue', sql.Decimal(14, 2), toNum(body?.openingStockValue, 0))
    .input('currentStock', sql.Decimal(14, 3), toNum(body?.currentStock ?? body?.openingStock, 0))
    .input('minStock', sql.Decimal(14, 3), toNum(body?.minStock, 0))
    .input('maxStock', sql.Decimal(14, 3), toNum(body?.maxStock, 0))
    .input('lowStockAlert', sql.Decimal(14, 3), toNum(body?.lowStockAlert, 0))
    .input('sessionsGranted', sql.Int, toIntOrNull(body?.sessionsGranted))
    .input('minutesPerSession', sql.Int, toIntOrNull(body?.minutesPerSession))
    .input('validityDays', sql.Int, toIntOrNull(body?.validityDays))
    .input('componentsJson', sql.NVarChar(sql.MAX), JSON.stringify(Array.isArray(body?.components) ? body.components : []))
    .input('showInOnlineStore', sql.Bit, body?.showInOnlineStore === false ? 0 : 1)
    .input('minAppQty', sql.NVarChar(30), String(body?.minAppQty || '').trim() || null)
    .input('stepAppQty', sql.NVarChar(30), String(body?.stepAppQty || '').trim() || null)
}

router.get('/', async (req, res) => {
  const r = await scopedReq(req).query(`SELECT * FROM dbo.Products WHERE ${scopeWhere()} ORDER BY id DESC`)
  res.json({ products: r.recordset.map(mapProduct) })
})

router.post('/', async (req, res) => {
  const name = String(req.body?.name || '').trim()
  const invoiceName = String(req.body?.invoiceName || '').trim()
  const unitId = toIntOrNull(req.body?.unitId)
  if (!name) return res.status(400).json({ message: `${req.body?.type || 'Product'} Name is required.` })
  if (!invoiceName) return res.status(400).json({ message: 'Invoice Name is required.' })
  if (!unitId) return res.status(400).json({ message: 'Unit is required.' })

  const dup = await scopedReq(req)
    .input('name', sql.NVarChar(200), name)
    .query(`SELECT id FROM dbo.Products WHERE LOWER(LTRIM(RTRIM(name))) = LOWER(@name) AND ${scopeWhere()}`)
  if (dup.recordset.length > 0) {
    return res.status(409).json({ message: 'Product name already exists. Please choose a unique name.' })
  }

  const r = await bindProductInputs(scopedReq(req), req.body).query(
    `INSERT INTO dbo.Products (
       user_id, company_id, type, name, invoice_name, sku, barcode, category_id, brand_id, manufacturer_id, unit_id,
       active, description, images_json, for_selling, for_buying, allow_priority_sales, allow_secondary_sales,
       purchase_price, mrp_enabled, mrp, selling_price, discount_value, discount_type, vendors_json,
       cess_percent, hsn_sac_code, gst_rate, tax_mode, commission_type,
       track_inventory, track_imei, warehouse_id, location_id, opening_stock, opening_stock_value, current_stock,
       min_stock, max_stock, low_stock_alert, sessions_granted, minutes_per_session, validity_days, components_json,
       show_in_online_store, min_app_qty, step_app_qty
     )
     OUTPUT INSERTED.*
     VALUES (
       @userId, @companyId, @type, @name, @invoiceName, @sku, @barcode, @categoryId, @brandId, @manufacturerId, @unitId,
       @active, @description, @imagesJson, @forSelling, @forBuying, @allowPrioritySales, @allowSecondarySales,
       @purchasePrice, @mrpEnabled, @mrp, @sellingPrice, @discountValue, @discountType, @vendorsJson,
       @cessPercent, @hsnSacCode, @gstRate, @taxMode, @commissionType,
       @trackInventory, @trackImei, @warehouseId, @locationId, @openingStock, @openingStockValue, @currentStock,
       @minStock, @maxStock, @lowStockAlert, @sessionsGranted, @minutesPerSession, @validityDays, @componentsJson,
       @showInOnlineStore, @minAppQty, @stepAppQty
     )`,
  )
  res.status(201).json({ product: mapProduct(r.recordset[0]) })
})

router.put('/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid product id.' })
  const name = String(req.body?.name || '').trim()
  const invoiceName = String(req.body?.invoiceName || '').trim()
  const unitId = toIntOrNull(req.body?.unitId)
  if (!name) return res.status(400).json({ message: `${req.body?.type || 'Product'} Name is required.` })
  if (!invoiceName) return res.status(400).json({ message: 'Invoice Name is required.' })
  if (!unitId) return res.status(400).json({ message: 'Unit is required.' })

  const dup = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('name', sql.NVarChar(200), name)
    .query(`SELECT id FROM dbo.Products WHERE LOWER(LTRIM(RTRIM(name))) = LOWER(@name) AND id <> @id AND ${scopeWhere()}`)
  if (dup.recordset.length > 0) {
    return res.status(409).json({ message: 'Product name already exists. Please choose a unique name.' })
  }

  const r = await bindProductInputs(scopedReq(req).input('id', sql.Int, id), req.body).query(
    `UPDATE dbo.Products SET
       type=@type, name=@name, invoice_name=@invoiceName, sku=@sku, barcode=@barcode,
       category_id=@categoryId, brand_id=@brandId, manufacturer_id=@manufacturerId, unit_id=@unitId,
       active=@active, description=@description, images_json=@imagesJson,
       for_selling=@forSelling, for_buying=@forBuying, allow_priority_sales=@allowPrioritySales, allow_secondary_sales=@allowSecondarySales,
       purchase_price=@purchasePrice, mrp_enabled=@mrpEnabled, mrp=@mrp, selling_price=@sellingPrice,
       discount_value=@discountValue, discount_type=@discountType, vendors_json=@vendorsJson,
       cess_percent=@cessPercent, hsn_sac_code=@hsnSacCode, gst_rate=@gstRate, tax_mode=@taxMode, commission_type=@commissionType,
       track_inventory=@trackInventory, track_imei=@trackImei, warehouse_id=@warehouseId, location_id=@locationId,
       opening_stock=@openingStock, opening_stock_value=@openingStockValue,
       min_stock=@minStock, max_stock=@maxStock, low_stock_alert=@lowStockAlert,
       sessions_granted=@sessionsGranted, minutes_per_session=@minutesPerSession, validity_days=@validityDays, components_json=@componentsJson,
       show_in_online_store=@showInOnlineStore, min_app_qty=@minAppQty, step_app_qty=@stepAppQty
     OUTPUT INSERTED.* WHERE id = @id AND ${scopeWhere()}`,
  )
  if (!r.recordset.length) return res.status(404).json({ message: 'Product not found.' })
  res.json({ product: mapProduct(r.recordset[0]) })
})

router.patch('/:id/reorder', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid product id.' })

  const r = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('minStock', sql.Decimal(14, 3), toNum(req.body?.minStock, 0))
    .input('lowStockAlert', sql.Decimal(14, 3), toNum(req.body?.lowStockAlert, 0))
    .query(
      `UPDATE dbo.Products SET min_stock = @minStock, low_stock_alert = @lowStockAlert
       OUTPUT INSERTED.* WHERE id = @id AND ${scopeWhere()}`,
    )
  if (!r.recordset.length) return res.status(404).json({ message: 'Product not found.' })
  res.json({ product: mapProduct(r.recordset[0]) })
})

router.delete('/by-category/:categoryId', async (req, res) => {
  const categoryId = toIntOrNull(req.params.categoryId)
  if (!categoryId) return res.status(400).json({ message: 'Please choose a valid category.' })
  await scopedReq(req)
    .input('categoryId', sql.Int, categoryId)
    .query(`DELETE FROM dbo.Products WHERE category_id = @categoryId AND ${scopeWhere()}`)
  res.json({ ok: true })
})

router.delete('/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid product id.' })
  await scopedReq(req).input('id', sql.Int, id).query(`DELETE FROM dbo.Products WHERE id = @id AND ${scopeWhere()}`)
  res.json({ ok: true })
})

/* ============================================================
   Stock Adjustments
   ============================================================ */

router.post('/adjustments', async (req, res) => {
  const adjustmentType = req.body?.adjustmentType === 'Stock Out' ? 'Stock Out' : 'Stock In'
  const isInc = adjustmentType === 'Stock In'
  const reason = String(req.body?.reason || '').trim()
  const dateStr = String(req.body?.date || '').trim()
  const notes = String(req.body?.notes || '').trim() || null
  const items = Array.isArray(req.body?.items) ? req.body.items : []

  if (!reason || !dateStr) return res.status(400).json({ message: 'Reason and Date are required.' })
  if (items.length === 0) return res.status(400).json({ message: 'Add at least one product with quantity > 0.' })

  const created = []
  for (const item of items) {
    const productId = toIntOrNull(item.productId)
    const qty = toNum(item.quantity, 0)
    if (!productId || qty <= 0) {
      return res.status(400).json({ message: 'Each adjustment row requires a valid product and quantity > 0.' })
    }

    const ins = await scopedReq(req)
      .input('dateStr', sql.NVarChar(20), dateStr)
      .input('productId', sql.Int, productId)
      .input('type', sql.NVarChar(20), isInc ? 'Increase' : 'Decrease')
      .input('reason', sql.NVarChar(100), reason)
      .input('quantity', sql.Decimal(14, 3), qty)
      .input('adjustedBy', sql.NVarChar(120), 'Admin')
      .input('notes', sql.NVarChar(500), notes)
      .query(
        `INSERT INTO dbo.StockAdjustments (user_id, company_id, date_str, product_id, type, reason, quantity, adjusted_by, notes)
         OUTPUT INSERTED.*
         VALUES (@userId, @companyId, @dateStr, @productId, @type, @reason, @quantity, @adjustedBy, @notes)`,
      )
    created.push(mapAdjustment(ins.recordset[0]))

    await scopedReq(req)
      .input('productId', sql.Int, productId)
      .input('delta', sql.Decimal(14, 3), isInc ? qty : -qty)
      .query(
        `UPDATE dbo.Products SET current_stock = current_stock + @delta, last_movement_days = 0
         WHERE id = @productId AND ${scopeWhere()}`,
      )
  }

  res.status(201).json({ adjustments: created })
})

router.delete('/adjustments/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid adjustment id.' })
  await scopedReq(req).input('id', sql.Int, id).query(`DELETE FROM dbo.StockAdjustments WHERE id = @id AND ${scopeWhere()}`)
  res.json({ ok: true })
})

/* ============================================================
   Price Groups & Pricing Matrix
   ============================================================ */

router.post('/price-groups', async (req, res) => {
  const name = String(req.body?.name || '').trim()
  if (!name) return res.status(400).json({ message: 'Price Group Name is required.' })
  const isDefault = req.body?.isDefault === true

  if (isDefault) {
    await scopedReq(req).query(`UPDATE dbo.PriceGroups SET is_default = 0 WHERE ${scopeWhere()}`)
  }

  const r = await scopedReq(req)
    .input('name', sql.NVarChar(120), name)
    .input('code', sql.NVarChar(40), String(req.body?.code || '').trim() || null)
    .input('sortOrder', sql.Int, toNum(req.body?.sortOrder, 0))
    .input('basis', sql.NVarChar(30), String(req.body?.basis || '% off base'))
    .input('value', sql.Decimal(14, 2), toNum(req.body?.value, 0))
    .input('isDefault', sql.Bit, isDefault ? 1 : 0)
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `INSERT INTO dbo.PriceGroups (user_id, company_id, name, code, sort_order, basis, value, is_default, active)
       OUTPUT INSERTED.*
       VALUES (@userId, @companyId, @name, @code, @sortOrder, @basis, @value, @isDefault, @active)`,
    )
  res.status(201).json({ priceGroup: mapPriceGroup(r.recordset[0]) })
})

router.put('/price-groups/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  const name = String(req.body?.name || '').trim()
  if (!id) return res.status(400).json({ message: 'Invalid price group id.' })
  if (!name) return res.status(400).json({ message: 'Price Group Name is required.' })
  const isDefault = req.body?.isDefault === true

  if (isDefault) {
    await scopedReq(req).query(`UPDATE dbo.PriceGroups SET is_default = 0 WHERE ${scopeWhere()}`)
  }

  const r = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('name', sql.NVarChar(120), name)
    .input('code', sql.NVarChar(40), String(req.body?.code || '').trim() || null)
    .input('sortOrder', sql.Int, toNum(req.body?.sortOrder, 0))
    .input('basis', sql.NVarChar(30), String(req.body?.basis || '% off base'))
    .input('value', sql.Decimal(14, 2), toNum(req.body?.value, 0))
    .input('isDefault', sql.Bit, isDefault ? 1 : 0)
    .input('active', sql.Bit, req.body?.active === false ? 0 : 1)
    .query(
      `UPDATE dbo.PriceGroups
       SET name=@name, code=@code, sort_order=@sortOrder, basis=@basis, value=@value, is_default=@isDefault, active=@active
       OUTPUT INSERTED.* WHERE id = @id AND ${scopeWhere()}`,
    )
  if (!r.recordset.length) return res.status(404).json({ message: 'Price group not found.' })
  res.json({ priceGroup: mapPriceGroup(r.recordset[0]) })
})

router.delete('/price-groups/:id', async (req, res) => {
  const id = toIntOrNull(req.params.id)
  if (!id) return res.status(400).json({ message: 'Invalid price group id.' })
  await scopedReq(req).input('id', sql.Int, id).query(`DELETE FROM dbo.PriceGroups WHERE id = @id AND ${scopeWhere()}`)
  res.json({ ok: true })
})

router.post('/pricing-matrix', async (req, res) => {
  const entries = Array.isArray(req.body?.entries) ? req.body.entries : []
  const source = String(req.body?.source || 'Matrix edit')
  if (entries.length === 0) return res.status(400).json({ message: 'No matrix edits provided.' })

  const now = new Date()
  const whenStr = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const historyRows = []

  for (const entry of entries) {
    const productId = toIntOrNull(entry.productId)
    const priceGroupId = toIntOrNull(entry.priceGroupId)
    if (!productId || !priceGroupId) continue

    if (entry.price === '' || entry.price === null || entry.price === undefined) {
      await scopedReq(req)
        .input('productId', sql.Int, productId)
        .input('priceGroupId', sql.Int, priceGroupId)
        .query(`DELETE FROM dbo.PricingMatrix WHERE product_id = @productId AND price_group_id = @priceGroupId AND ${scopeWhere()}`)
    } else {
      const price = toNum(entry.price, 0)
      const existing = await scopedReq(req)
        .input('productId', sql.Int, productId)
        .input('priceGroupId', sql.Int, priceGroupId)
        .query(`SELECT id, price FROM dbo.PricingMatrix WHERE product_id = @productId AND price_group_id = @priceGroupId AND ${scopeWhere()}`)

      if (existing.recordset.length > 0) {
        await scopedReq(req)
          .input('id', sql.Int, existing.recordset[0].id)
          .input('price', sql.Decimal(14, 2), price)
          .query(`UPDATE dbo.PricingMatrix SET price = @price, updated_at = SYSUTCDATETIME() WHERE id = @id`)
      } else {
        await scopedReq(req)
          .input('productId', sql.Int, productId)
          .input('priceGroupId', sql.Int, priceGroupId)
          .input('price', sql.Decimal(14, 2), price)
          .query(
            `INSERT INTO dbo.PricingMatrix (user_id, company_id, product_id, price_group_id, price)
             VALUES (@userId, @companyId, @productId, @priceGroupId, @price)`,
          )
      }

      const oldPrice = toNum(entry.oldPrice, 0)
      if (oldPrice !== price) {
        const h = await scopedReq(req)
          .input('whenStr', sql.NVarChar(30), whenStr)
          .input('productId', sql.Int, productId)
          .input('priceGroupId', sql.Int, priceGroupId)
          .input('oldPrice', sql.Decimal(14, 2), oldPrice)
          .input('newPrice', sql.Decimal(14, 2), price)
          .input('source', sql.NVarChar(40), source)
          .input('changedBy', sql.NVarChar(120), 'Admin')
          .query(
            `INSERT INTO dbo.RateChangeHistory (user_id, company_id, when_str, product_id, price_group_id, old_price, new_price, source, changed_by)
             OUTPUT INSERTED.*
             VALUES (@userId, @companyId, @whenStr, @productId, @priceGroupId, @oldPrice, @newPrice, @source, @changedBy)`,
          )
        historyRows.push(mapRateHistory(h.recordset[0]))
      }
    }
  }

  res.json({ ok: true, historyRows })
})

export default router
