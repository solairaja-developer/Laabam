import { useEffect, useState } from 'react'
import './products.css'
import { productsApi } from '../../api/products.js'
import { computeGroupPrice } from './data.js'
import ProductForm from './ProductForm.jsx'
import {
  AttributesView,
  BrandsView,
  CategoriesView,
  ManufacturersView,
  ProductsListView,
  UnitsView,
} from './CatalogueViews.jsx'
import {
  BatchStockReportView,
  CreateStockAdjustmentView,
  InventoryValuationView,
  ReorderAlertsView,
  StockAdjustmentsListView,
  StockByBranchView,
  StockLocationsView,
  StockOverviewView,
  WarehousesView,
} from './StockViews.jsx'
import {
  PriceGroupsView,
  PricingMatrixView,
  RateChangeHistoryView,
} from './PricingViews.jsx'

export const PRODUCTS_VIEWS = [
  'products',
  'add-product',
  'add-bundle',
  'stock-overview',
  'stock-adjustments',
  'create-stock-adjustment',
  'warehouses',
  'stock-by-branch',
  'stock-locations',
  'inventory-valuation',
  'reorder-alerts',
  'batch-stock-report',
  'price-groups',
  'pricing-matrix',
  'rate-change-history',
  'product-categories',
  'brands',
  'units',
  'manufacturers',
  'product-attributes',
]

export default function ProductsModule({
  viewId,
  onNavigate,
  onOpenInventorySettings,
  toast,
}) {
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState([])
  const [editingProduct, setEditingProduct] = useState(null)
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [units, setUnits] = useState([])
  const [manufacturers, setManufacturers] = useState([])
  const [attributes, setAttributes] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [locations, setLocations] = useState([])
  const [adjustments, setAdjustments] = useState([])
  const [priceGroups, setPriceGroups] = useState([])
  const [matrixPrices, setMatrixPrices] = useState({})
  const [rateHistory, setRateHistory] = useState([])

  // Prevent mouse wheel from changing any number input value inside the module
  useEffect(() => {
    const preventNumberScroll = (event) => {
      const target = event.target
      if (target instanceof HTMLInputElement && target.type === 'number') {
        target.blur()
      }
    }
    document.addEventListener('wheel', preventNumberScroll, { passive: true, capture: true })
    return () => document.removeEventListener('wheel', preventNumberScroll, { capture: true })
  }, [])

  // Load all Products module data from the JWT-protected backend API
  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const data = await productsApi.bootstrap()
        if (cancelled) return
        setCategories(data.categories || [])
        setBrands(data.brands || [])
        setUnits(data.units || [])
        setManufacturers(data.manufacturers || [])
        setAttributes(data.attributes || [])
        setWarehouses(data.warehouses || [])
        setLocations(data.locations || [])
        setProducts(data.products || [])
        setAdjustments(data.adjustments || [])
        setPriceGroups(data.priceGroups || [])
        setMatrixPrices(data.matrixPrices || {})
        setRateHistory(data.rateHistory || [])
      } catch (err) {
        if (!cancelled) {
          window.alert(err?.message || 'Failed to load products data.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const handleSaveCategory = async (item, editId) => {
    if (editId) {
      const { category } = await productsApi.updateCategory(editId, item)
      setCategories((prev) => prev.map((c) => (c.id === editId ? category : c)))
      toast?.('Category updated')
      return category
    }
    const { category } = await productsApi.createCategory(item)
    setCategories((prev) => [category, ...prev])
    toast?.('Category created')
    return category
  }

  const handleSaveBrand = async (item, editId) => {
    if (editId) {
      const { brand } = await productsApi.updateBrand(editId, item)
      setBrands((prev) => prev.map((b) => (b.id === editId ? brand : b)))
      toast?.('Brand updated')
      return brand
    }
    const { brand } = await productsApi.createBrand(item)
    setBrands((prev) => [brand, ...prev])
    toast?.('Brand created')
    return brand
  }

  const handleSaveUnit = async (item, editId) => {
    if (editId) {
      const { unit } = await productsApi.updateUnit(editId, item)
      setUnits((prev) => prev.map((u) => (u.id === editId ? unit : u)))
      toast?.('Unit updated')
      return unit
    }
    const { unit } = await productsApi.createUnit(item)
    setUnits((prev) => [unit, ...prev])
    toast?.('Unit created')
    return unit
  }

  const handleSaveManufacturer = async (item, editId) => {
    if (editId) {
      const { manufacturer } = await productsApi.updateManufacturer(editId, item)
      setManufacturers((prev) => prev.map((m) => (m.id === editId ? manufacturer : m)))
      toast?.('Manufacturer updated')
      return manufacturer
    }
    const { manufacturer } = await productsApi.createManufacturer(item)
    setManufacturers((prev) => [manufacturer, ...prev])
    toast?.('Manufacturer created')
    return manufacturer
  }

  const handleSaveAttribute = async (item, editId) => {
    if (editId) {
      const { attribute } = await productsApi.updateAttribute(editId, item)
      setAttributes((prev) => prev.map((a) => (a.id === editId ? attribute : a)))
      toast?.('Attribute updated')
      return attribute
    }
    const { attribute } = await productsApi.createAttribute(item)
    setAttributes((prev) => [attribute, ...prev])
    toast?.('Attribute created')
    return attribute
  }

  const handleSaveWarehouse = async (item, editId) => {
    if (editId) {
      const { warehouse } = await productsApi.updateWarehouse(editId, item)
      setWarehouses((prev) =>
        prev.map((w) =>
          w.id === editId ? warehouse : item.isPrimary ? { ...w, isPrimary: false } : w,
        ),
      )
      toast?.('Warehouse updated')
      return warehouse
    }
    const { warehouse } = await productsApi.createWarehouse(item)
    setWarehouses((prev) => [
      warehouse,
      ...(item.isPrimary ? prev.map((w) => ({ ...w, isPrimary: false })) : prev),
    ])
    toast?.('Warehouse created')
    return warehouse
  }

  const handleSaveLocation = async (item, editId) => {
    if (editId) {
      const { location } = await productsApi.updateLocation(editId, item)
      setLocations((prev) => prev.map((l) => (l.id === editId ? location : l)))
      toast?.('Stock Location updated')
      return location
    }
    const { location } = await productsApi.createLocation(item)
    setLocations((prev) => [location, ...prev])
    toast?.('Stock Location created')
    return location
  }

  const handleSavePriceGroup = async (item, editId) => {
    if (editId) {
      const { priceGroup } = await productsApi.updatePriceGroup(editId, item)
      setPriceGroups((prev) =>
        prev.map((g) =>
          g.id === editId ? priceGroup : item.isDefault ? { ...g, isDefault: false } : g,
        ),
      )
      toast?.('Price Group updated')
      return priceGroup
    }
    const { priceGroup } = await productsApi.createPriceGroup(item)
    setPriceGroups((prev) => [
      priceGroup,
      ...(item.isDefault ? prev.map((g) => ({ ...g, isDefault: false })) : prev),
    ])
    toast?.('Price Group created')
    return priceGroup
  }

  const handleSaveProduct = async (data) => {
    if (editingProduct) {
      const { product } = await productsApi.updateProduct(editingProduct.id, data)
      setProducts((prev) => prev.map((p) => (p.id === editingProduct.id ? product : p)))
      toast?.(`${data.type} updated`)
    } else {
      const { product } = await productsApi.createProduct(data)
      setProducts((prev) => [product, ...prev])
      toast?.(`${data.type} created`)
    }
    setEditingProduct(null)
    onNavigate('products')
  }

  const handleSaveAdjustment = async (payload) => {
    const { adjustments: created } = await productsApi.createAdjustment(payload)
    setAdjustments((prev) => [...created, ...prev])
    const isInc = payload.adjustmentType === 'Stock In'
    setProducts((prev) =>
      prev.map((p) => {
        const hit = payload.items.find((it) => it.productId === p.id)
        if (!hit) return p
        const cur = Number(p.currentStock) || 0
        return {
          ...p,
          currentStock: isInc ? cur + hit.quantity : cur - hit.quantity,
          lastMovementDays: 0,
        }
      }),
    )
    toast?.(`Saved ${payload.items.length} stock adjustment(s)`)
    onNavigate('stock-adjustments')
  }

  const handleSaveMatrix = async (edits, source = 'Matrix edit') => {
    const entries = Object.entries(edits).map(([key, rawVal]) => {
      const [productId, priceGroupId] = key.split(':')
      const prod = products.find((p) => p.id === productId)
      const grp = priceGroups.find((g) => g.id === priceGroupId)
      const oldPrice =
        matrixPrices[key] !== undefined
          ? Number(matrixPrices[key])
          : computeGroupPrice(prod?.sellingPrice, grp)
      return { productId, priceGroupId, price: rawVal, oldPrice }
    })

    const { historyRows } = await productsApi.savePricingMatrix({ entries, source })
    setMatrixPrices((prev) => {
      const next = { ...prev }
      for (const [key, rawVal] of Object.entries(edits)) {
        if (rawVal === '') delete next[key]
        else next[key] = Number(rawVal)
      }
      return next
    })
    if (historyRows?.length) {
      setRateHistory((prev) => [...historyRows, ...prev])
    }
    toast?.('Pricing matrix changes saved')
  }

  const runDelete = async (fn, onDone, label) => {
    try {
      await fn()
      onDone()
      toast?.(label)
    } catch (err) {
      window.alert(err?.message || 'Delete failed.')
    }
  }

  if (loading) {
    return (
      <div className="prd-view">
        <div className="prd-card">
          <p className="prd-muted">Loading Products module...</p>
        </div>
      </div>
    )
  }

  switch (viewId) {
    case 'add-product':
    case 'add-bundle':
      return (
        <ProductForm
          key={`${viewId}-${editingProduct?.id || 'new'}`}
          initialType={viewId === 'add-bundle' ? 'Bundle' : 'Product'}
          editingItem={editingProduct}
          products={products}
          categories={categories}
          brands={brands}
          units={units}
          manufacturers={manufacturers}
          warehouses={warehouses}
          locations={locations}
          onAddCategory={(item) => handleSaveCategory(item, null)}
          onAddBrand={(item) => handleSaveBrand(item, null)}
          onAddUnit={(item) => handleSaveUnit(item, null)}
          onAddWarehouse={(item) => handleSaveWarehouse(item, null)}
          onAddLocation={(item) => handleSaveLocation(item, null)}
          onSave={handleSaveProduct}
          onCancel={() => {
            setEditingProduct(null)
            onNavigate('products')
          }}
          toast={toast}
        />
      )

    case 'stock-overview':
      return (
        <StockOverviewView
          products={products}
          brands={brands}
          units={units}
          onNavigate={onNavigate}
          toast={toast}
        />
      )

    case 'stock-adjustments':
      return (
        <StockAdjustmentsListView
          adjustments={adjustments}
          products={products}
          onNavigate={onNavigate}
          onDelete={(id) =>
            runDelete(
              () => productsApi.deleteAdjustment(id),
              () => setAdjustments((prev) => prev.filter((a) => a.id !== id)),
              'Adjustment removed',
            )
          }
          toast={toast}
        />
      )

    case 'create-stock-adjustment':
      return (
        <CreateStockAdjustmentView
          products={products}
          units={units}
          onSave={handleSaveAdjustment}
          onCancel={() => onNavigate('stock-adjustments')}
          toast={toast}
        />
      )

    case 'warehouses':
      return (
        <WarehousesView
          warehouses={warehouses}
          locations={locations}
          onSave={handleSaveWarehouse}
          onDelete={(id) =>
            runDelete(
              () => productsApi.deleteWarehouse(id),
              () => setWarehouses((prev) => prev.filter((w) => w.id !== id)),
              'Warehouse deleted',
            )
          }
          toast={toast}
        />
      )

    case 'stock-by-branch':
      return (
        <StockByBranchView
          products={products}
          warehouses={warehouses}
          categories={categories}
          toast={toast}
        />
      )

    case 'stock-locations':
      return (
        <StockLocationsView
          locations={locations}
          warehouses={warehouses}
          onSave={handleSaveLocation}
          onDelete={(id) =>
            runDelete(
              () => productsApi.deleteLocation(id),
              () => setLocations((prev) => prev.filter((l) => l.id !== id)),
              'Stock Location deleted',
            )
          }
          toast={toast}
        />
      )

    case 'inventory-valuation':
      return <InventoryValuationView products={products} categories={categories} />

    case 'reorder-alerts':
      return (
        <ReorderAlertsView
          products={products}
          units={units}
          onUpdateReorder={async (id, patch) => {
            const { product } = await productsApi.updateReorder(id, patch)
            setProducts((prev) => prev.map((p) => (p.id === id ? product : p)))
          }}
          toast={toast}
        />
      )

    case 'batch-stock-report':
      return <BatchStockReportView onOpenInventorySettings={onOpenInventorySettings} />

    case 'price-groups':
      return (
        <PriceGroupsView
          priceGroups={priceGroups}
          matrixPrices={matrixPrices}
          onSave={handleSavePriceGroup}
          onDelete={(id) =>
            runDelete(
              () => productsApi.deletePriceGroup(id),
              () => setPriceGroups((prev) => prev.filter((g) => g.id !== id)),
              'Price Group deleted',
            )
          }
          onNavigate={onNavigate}
          toast={toast}
        />
      )

    case 'pricing-matrix':
      return (
        <PricingMatrixView
          products={products}
          categories={categories}
          priceGroups={priceGroups}
          matrixPrices={matrixPrices}
          onSaveMatrix={handleSaveMatrix}
          toast={toast}
        />
      )

    case 'rate-change-history':
      return (
        <RateChangeHistoryView
          rateHistory={rateHistory}
          products={products}
          priceGroups={priceGroups}
        />
      )

    case 'product-categories':
      return (
        <CategoriesView
          categories={categories}
          onSave={handleSaveCategory}
          onDelete={(id) =>
            runDelete(
              () => productsApi.deleteCategory(id),
              () => setCategories((prev) => prev.filter((c) => c.id !== id)),
              'Category deleted',
            )
          }
          toast={toast}
        />
      )

    case 'brands':
      return (
        <BrandsView
          brands={brands}
          onSave={handleSaveBrand}
          onDelete={(id) =>
            runDelete(
              () => productsApi.deleteBrand(id),
              () => setBrands((prev) => prev.filter((b) => b.id !== id)),
              'Brand deleted',
            )
          }
          toast={toast}
        />
      )

    case 'units':
      return (
        <UnitsView
          units={units}
          onSave={handleSaveUnit}
          onDelete={(id) =>
            runDelete(
              () => productsApi.deleteUnit(id),
              () => setUnits((prev) => prev.filter((u) => u.id !== id)),
              'Unit deleted',
            )
          }
          toast={toast}
        />
      )

    case 'manufacturers':
      return (
        <ManufacturersView
          manufacturers={manufacturers}
          onSave={handleSaveManufacturer}
          onDelete={(id) =>
            runDelete(
              () => productsApi.deleteManufacturer(id),
              () => setManufacturers((prev) => prev.filter((m) => m.id !== id)),
              'Manufacturer deleted',
            )
          }
          toast={toast}
        />
      )

    case 'product-attributes':
      return (
        <AttributesView
          attributes={attributes}
          onSave={handleSaveAttribute}
          onDelete={(id) =>
            runDelete(
              () => productsApi.deleteAttribute(id),
              () => setAttributes((prev) => prev.filter((a) => a.id !== id)),
              'Attribute deleted',
            )
          }
          toast={toast}
        />
      )

    case 'products':
    default:
      return (
        <ProductsListView
          products={products}
          categories={categories}
          brands={brands}
          units={units}
          locations={locations}
          onNavigate={(nextView) => {
            setEditingProduct(null)
            onNavigate(nextView)
          }}
          onEdit={(item) => {
            setEditingProduct(item)
            onNavigate(item.type === 'Bundle' ? 'add-bundle' : 'add-product')
          }}
          onDelete={(id) =>
            runDelete(
              () => productsApi.deleteProduct(id),
              () => setProducts((prev) => prev.filter((p) => p.id !== id)),
              'Item deleted',
            )
          }
          onDeleteByCategory={async (categoryId) => {
            await productsApi.deleteByCategory(categoryId)
            setProducts((prev) => prev.filter((p) => p.categoryId !== categoryId))
            toast?.('Category products deleted')
          }}
          toast={toast}
        />
      )
  }
}
