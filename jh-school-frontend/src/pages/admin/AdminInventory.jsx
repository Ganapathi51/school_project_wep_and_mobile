import { useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  DollarSign,
  Download,
  Edit,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Layers,
  MapPin,
  Package,
  PackageCheck,
  PackagePlus,
  Percent,
  Phone,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Send,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store as StoreIcon,
  Tag,
  Trash2,
  Truck,
  User,
  Users,
  Warehouse,
  X,
  XCircle,
} from 'lucide-react'
import { adminBranches } from '../../data/adminData'
import { cn } from '../../lib/utils'

export function AdminInventory() {
  const [searchParams, setSearchParams] = useSearchParams()
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const currentBranch =
    outletCtx.currentBranch ||
    adminBranches.find((b) => b.id === selectedBranch) ||
    adminBranches[0]

  // Tab State: 'products' | 'category' | 'store' | 'supplier' | 'unit' | 'purchase' | 'sales' | 'issue'
  const [activeTab, setActiveTab] = useState('products')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')

  // Auto-sync tab from URL query params (e.g. ?tab=products)
  useEffect(() => {
    const tabParam = searchParams.get('tab')
    if (tabParam && ['products', 'category', 'store', 'supplier', 'unit', 'purchase', 'sales', 'issue'].includes(tabParam)) {
      setActiveTab(tabParam)
    }
    const actionParam = searchParams.get('action')
    if (actionParam === 'create') {
      if (tabParam === 'category') setIsAddCategoryOpen(true)
      else if (tabParam === 'store') setIsAddStoreOpen(true)
      else if (tabParam === 'supplier') setIsAddSupplierOpen(true)
      else if (tabParam === 'unit') setIsAddUnitOpen(true)
      else if (tabParam === 'purchase') setIsAddPurchaseOpen(true)
      else if (tabParam === 'sales') setIsAddSalesOpen(true)
      else if (tabParam === 'issue') setIsAddIssueOpen(true)
      else setIsAddProductOpen(true)
    }
  }, [searchParams])

  // Modals state for all 8 modules
  const [isAddProductOpen, setIsAddProductOpen] = useState(false)
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false)
  const [isAddStoreOpen, setIsAddStoreOpen] = useState(false)
  const [isAddSupplierOpen, setIsAddSupplierOpen] = useState(false)
  const [isAddUnitOpen, setIsAddUnitOpen] = useState(false)
  const [isAddPurchaseOpen, setIsAddPurchaseOpen] = useState(false)
  const [isAddSalesOpen, setIsAddSalesOpen] = useState(false)
  const [isAddIssueOpen, setIsAddIssueOpen] = useState(false)

  // View/Details & Delete Modals
  const [viewDetails, setViewDetails] = useState(null)
  const [deleteConfirmation, setDeleteConfirmation] = useState(null)

  // Close all inventory modals & clear URL action param so re-clicking always responds
  const closeInventoryModals = () => {
    setIsAddProductOpen(false)
    setIsAddCategoryOpen(false)
    setIsAddStoreOpen(false)
    setIsAddSupplierOpen(false)
    setIsAddUnitOpen(false)
    setIsAddPurchaseOpen(false)
    setIsAddSalesOpen(false)
    setIsAddIssueOpen(false)
    setViewDetails(null)
    setDeleteConfirmation(null)
    if (searchParams.get('action')) {
      const newParams = new URLSearchParams(searchParams)
      newParams.delete('action')
      setSearchParams(newParams, { replace: true })
    }
  }

  // -------------------------------------------------------------
  // 1. PRODUCTS STATE
  // -------------------------------------------------------------
  const [products, setProducts] = useState([])

  const [newProduct, setNewProduct] = useState({
    name: '',
    code: '',
    category: 'School Uniforms',
    store: 'Central Store (JH-KUL)',
    unit: 'Pieces',
    purchasePrice: '',
    salesPrice: '',
    stock: '',
    reorderLevel: 20,
    supplier: 'Al-Madina Textiles, Erode',
  })

  // -------------------------------------------------------------
  // 2. CATEGORIES STATE
  // -------------------------------------------------------------
  const [categories, setCategories] = useState([])

  const [newCategory, setNewCategory] = useState({
    name: '',
    code: '',
    description: '',
    status: 'Active',
  })

  // -------------------------------------------------------------
  // 3. STORES / WAREHOUSES STATE
  // -------------------------------------------------------------
  const [stores, setStores] = useState([])

  const [newStore, setNewStore] = useState({
    name: '',
    code: '',
    inCharge: '',
    branch: 'JH-KUL (Main Campus)',
    phone: '+91 ',
    location: '',
    status: 'Active',
  })

  // -------------------------------------------------------------
  // 4. SUPPLIERS STATE
  // -------------------------------------------------------------
  const [suppliers, setSuppliers] = useState([])

  const [newSupplier, setNewSupplier] = useState({
    name: '',
    company: '',
    contactPerson: '',
    phone: '+91 ',
    email: '',
    city: '',
    gstin: '',
    suppliedCategories: 'School Uniforms',
  })

  // -------------------------------------------------------------
  // 5. UNITS OF MEASUREMENT STATE
  // -------------------------------------------------------------
  const [units, setUnits] = useState([])

  const [newUnit, setNewUnit] = useState({
    name: '',
    code: '',
    description: '',
  })

  // -------------------------------------------------------------
  // 6. PURCHASES (PROCUREMENT) STATE
  // -------------------------------------------------------------
  const [purchases, setPurchases] = useState([])

  const [newPurchase, setNewPurchase] = useState({
    invoiceNo: '',
    supplier: 'Al-Madina Textiles',
    store: 'Central Store (JH-KUL)',
    purchaseDate: '13 Nov 2026',
    totalItems: 25,
    grandTotal: '',
    paidAmount: '',
    paymentStatus: 'Paid',
  })

  // -------------------------------------------------------------
  // 7. SALES / POS COUNTER STATE
  // -------------------------------------------------------------
  const [sales, setSales] = useState([])

  const [newSale, setNewSale] = useState({
    studentName: '',
    classGrade: 'LKG',
    store: 'Central Store (JH-KUL)',
    saleDate: '13 Nov 2026',
    itemsSummary: '',
    totalAmount: '',
    paymentMode: 'Cash Counter',
  })

  // -------------------------------------------------------------
  // 8. ISSUES (STAFF / CLASSROOM DISTRIBUTION) STATE
  // -------------------------------------------------------------
  const [issues, setIssues] = useState([])

  const [newIssue, setNewIssue] = useState({
    issuedTo: '',
    role: 'Primary Teacher',
    department: 'Primary Academic Dept',
    issueDate: '13 Nov 2026',
    itemIssued: '',
    qty: 1,
    returnable: 'Yes',
  })

  const [inventoryError, setInventoryError] = useState('')

  const inventoryUrl = (collection, id, branchId = selectedBranch) => {
    const suffix = id ? `/${encodeURIComponent(id)}` : ''
    return `/api/inventory/${collection}${suffix}?branch=${encodeURIComponent(branchId)}`
  }

  const readInventoryResponse = async (response) => {
    if (response.status === 204) return null
    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      throw new Error('Inventory API returned a webpage instead of JSON. Restart the app with npm run dev:all, then reload the page.')
    }
    const text = await response.text()
    const result = text ? JSON.parse(text) : {}
    if (!response.ok) throw new Error(result?.message || 'Could not save inventory changes.')
    return result
  }

  const saveInventoryRecord = async (collection, record, setRecords) => {
    try {
      const response = await fetch(inventoryUrl(collection), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(record),
      })
      const result = await readInventoryResponse(response)
      setRecords((items) => [result.item, ...items])
      setInventoryError('')
      return true
    } catch (error) {
      setInventoryError(error.message)
      return false
    }
  }

  const updateInventoryRecord = async (collection, record, setRecords) => {
    try {
      const response = await fetch(inventoryUrl(collection, record.id, record.branchId || selectedBranch), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(record),
      })
      const result = await readInventoryResponse(response)
      setRecords((items) => items.map((item) => item.id === record.id ? result.item : item))
      setInventoryError('')
      return true
    } catch (error) {
      setInventoryError(error.message)
      return false
    }
  }

  const deleteInventoryRecord = async (collection, id, setRecords, branchId = selectedBranch) => {
    try {
      const response = await fetch(inventoryUrl(collection, id, branchId), {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      await readInventoryResponse(response)
      setRecords((items) => items.filter((item) => item.id !== id))
      setInventoryError('')
      return true
    } catch (error) {
      setInventoryError(error.message)
      return false
    }
  }

  useEffect(() => {
    let active = true
    const query = `/api/inventory?branch=${encodeURIComponent(selectedBranch)}`
    fetch(query, { credentials: 'same-origin' })
      .then(readInventoryResponse)
      .then(({ inventory }) => {
        if (!active) return
        setProducts(inventory.products || [])
        setCategories(inventory.categories || [])
        setStores(inventory.stores || [])
        setSuppliers(inventory.suppliers || [])
        setUnits(inventory.units || [])
        setPurchases(inventory.purchases || [])
        setSales(inventory.sales || [])
        setIssues(inventory.issues || [])
        setInventoryError('')
      })
      .catch((error) => {
        if (active) setInventoryError(error.message)
      })
    return () => { active = false }
  }, [selectedBranch])

  // -------------------------------------------------------------
  // METRICS COMPUTATIONS
  // -------------------------------------------------------------
  const totalStockValue = products.reduce((acc, p) => acc + p.salesPrice * p.stock, 0)
  const lowStockProductsCount = products.filter((p) => p.stock <= p.reorderLevel).length
  const totalPurchaseSpend = purchases.reduce((acc, p) => acc + p.grandTotal, 0)
  const totalCounterSales = sales.reduce((acc, s) => acc + s.totalAmount, 0)
  const activeIssuedCount = issues.filter((i) => i.status === 'Issued').length

  // Filtered lists based on search and category
  const filteredProducts = products.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.supplier.toLowerCase().includes(searchTerm.toLowerCase())
    const matchCat = filterCategory === 'all' || p.category === filterCategory
    return matchSearch && matchCat
  })

  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.code.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredStores = stores.filter((s) =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.inCharge.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.branch.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredSuppliers = suppliers.filter((sup) =>
    sup.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sup.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sup.city.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredUnits = units.filter((u) =>
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.code.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredPurchases = purchases.filter((pur) =>
    pur.purchaseNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    pur.supplier.toLowerCase().includes(searchTerm.toLowerCase()) ||
    pur.invoiceNo.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredSales = sales.filter((sal) =>
    sal.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sal.billNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sal.itemsSummary.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredIssues = issues.filter((iss) =>
    iss.issuedTo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    iss.issueSlipNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    iss.itemIssued.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Switch tab helper
  const handleTabChange = (tabKey) => {
    setActiveTab(tabKey)
    setSearchTerm('')
    const newParams = new URLSearchParams(searchParams)
    newParams.set('tab', tabKey)
    newParams.delete('action')
    setSearchParams(newParams)
  }

  return (
    <div className="space-y-6 pb-12 font-sans">
      {inventoryError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {inventoryError}
        </div>
      )}

      {/* Dynamic Branch Indicator Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50 via-emerald-50/50 to-white p-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-gold shadow-xs">
            <StoreIcon className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-forest uppercase tracking-wider">
                Store & Inventory Operations
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-ping" />
                Live Hub
              </span>
            </div>
            <p className="text-xs font-semibold text-slate-800 mt-0.5">
              Active Context:{' '}
              <span className="font-bold text-emerald-900">{currentBranch.name}</span>{' '}
              ({currentBranch.code}) &bull; Location: {currentBranch.location}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-medium">Session:</span>
          <span className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 shadow-2xs">
            2026â€“2027 Academic Year
          </span>
        </div>
      </div>

      {/* Main Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              School Inventory & Store Management
            </h1>
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
              8 Core Modules
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Complete inventory cycle: Products, Categories, Warehouses, Suppliers, Units, Purchases, POS Sales, and Staff Material Issue
          </p>
        </div>

        {/* Dynamic Action Button based on active tab */}
        <div className="flex items-center gap-2.5">
          {activeTab === 'products' && (
            <button
              type="button"
              onClick={() => setIsAddProductOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors"
            >
              <PackagePlus className="h-4 w-4 text-gold" />
              <span>+ Create Product</span>
            </button>
          )}

          {activeTab === 'category' && (
            <button
              type="button"
              onClick={() => setIsAddCategoryOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors"
            >
              <Tag className="h-4 w-4 text-gold" />
              <span>+ Add Category</span>
            </button>
          )}

          {activeTab === 'store' && (
            <button
              type="button"
              onClick={() => setIsAddStoreOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors"
            >
              <Building2 className="h-4 w-4 text-gold" />
              <span>+ Create Store</span>
            </button>
          )}

          {activeTab === 'supplier' && (
            <button
              type="button"
              onClick={() => setIsAddSupplierOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors"
            >
              <Truck className="h-4 w-4 text-gold" />
              <span>+ Create Supplier</span>
            </button>
          )}

          {activeTab === 'unit' && (
            <button
              type="button"
              onClick={() => setIsAddUnitOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors"
            >
              <Scale className="h-4 w-4 text-gold" />
              <span>+ Add Unit</span>
            </button>
          )}

          {activeTab === 'purchase' && (
            <button
              type="button"
              onClick={() => setIsAddPurchaseOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors"
            >
              <ShoppingCart className="h-4 w-4 text-gold" />
              <span>+ Add Purchase Order</span>
            </button>
          )}

          {activeTab === 'sales' && (
            <button
              type="button"
              onClick={() => setIsAddSalesOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors"
            >
              <ShoppingBag className="h-4 w-4 text-gold" />
              <span>+ Add Sale (POS)</span>
            </button>
          )}

          {activeTab === 'issue' && (
            <button
              type="button"
              onClick={() => setIsAddIssueOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors"
            >
              <Send className="h-4 w-4 text-gold" />
              <span>+ Add Item Issue</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI METRICS ROW */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">Catalog SKUs</span>
            <Boxes className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-xl font-extrabold text-slate-900 mt-1">{products.length}</p>
          <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">Active Products</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">Inventory Value</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-xl font-extrabold text-emerald-800 mt-1">â‚¹{totalStockValue.toLocaleString()}</p>
          <p className="text-[10px] text-slate-500 font-medium mt-0.5">Selling valuation</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">Stores / Hubs</span>
            <Warehouse className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-xl font-extrabold text-slate-900 mt-1">{stores.length}</p>
          <p className="text-[10px] text-blue-700 font-semibold mt-0.5">Across 3 Campuses</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">Procurements</span>
            <ShoppingCart className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="text-xl font-extrabold text-indigo-800 mt-1">â‚¹{totalPurchaseSpend.toLocaleString()}</p>
          <p className="text-[10px] text-slate-500 font-medium mt-0.5">{purchases.length} Purchase Orders</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">POS Counter Sales</span>
            <ShoppingBag className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-xl font-extrabold text-emerald-800 mt-1">â‚¹{totalCounterSales.toLocaleString()}</p>
          <p className="text-[10px] text-slate-500 font-medium mt-0.5">{sales.length} Bills Dispensed</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">Issued to Staff</span>
            <Send className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-xl font-extrabold text-amber-800 mt-1">{activeIssuedCount}</p>
          <p className="text-[10px] text-amber-700 font-semibold mt-0.5">Active Items Out</p>
        </div>
      </div>

      {/* 8-MODULE INTERACTIVE TAB BAR */}
      <div className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs scrollbar-none">
        {[
          { key: 'products', label: '1. Products', icon: Package, count: products.length },
          { key: 'category', label: '2. Category', icon: Tag, count: categories.length },
          { key: 'store', label: '3. Store', icon: Building2, count: stores.length },
          { key: 'supplier', label: '4. Supplier', icon: Truck, count: suppliers.length },
          { key: 'unit', label: '5. Unit', icon: Scale, count: units.length },
          { key: 'purchase', label: '6. Purchase', icon: ShoppingCart, count: purchases.length },
          { key: 'sales', label: '7. Sales', icon: ShoppingBag, count: sales.length },
          { key: 'issue', label: '8. Issue', icon: Send, count: issues.length },
        ].map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={cn(
                'flex items-center gap-2 shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-all',
                isActive
                  ? 'bg-forest text-cream shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )}
            >
              <Icon className={cn('h-3.5 w-3.5', isActive ? 'text-gold' : 'text-slate-400')} />
              <span>{tab.label}</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.2 text-[10px] font-extrabold',
                  isActive
                    ? 'bg-gold/25 text-gold border border-gold/30'
                    : 'bg-slate-100 text-slate-600',
                )}
              >
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* SEARCH AND FILTER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder={`Search in ${activeTab}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-forest focus:bg-white focus:outline-hidden"
          />
        </div>

        {activeTab === 'products' && (
          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-forest focus:bg-white focus:outline-hidden"
            >
              <option value="all">All Categories ({products.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 1. PRODUCT LIST TAB */}
      {/* ========================================================= */}
      {activeTab === 'products' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                <tr>
                  <th className="py-3 px-4">Product Code & Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Store Location</th>
                  <th className="py-3 px-4 text-right">Purchase Price</th>
                  <th className="py-3 px-4 text-right">Sales Price</th>
                  <th className="py-3 px-4 text-center">Available Stock</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{p.name}</div>
                      <span className="font-mono text-[10px] font-bold text-emerald-800">
                        {p.code}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {p.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-600">{p.store}</td>
                    <td className="py-3 px-4 text-right font-medium text-slate-500">â‚¹{p.purchasePrice}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">â‚¹{p.salesPrice}</td>
                    <td className="py-3 px-4 text-center font-bold">
                      <span
                        className={cn(
                          'rounded-md px-2 py-0.5 text-xs',
                          p.stock <= p.reorderLevel
                            ? 'bg-amber-100 text-amber-800 font-extrabold'
                            : 'bg-emerald-50 text-emerald-800',
                        )}
                      >
                        {p.stock} {p.unit}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-bold',
                          p.stock <= p.reorderLevel
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-300',
                        )}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewDetails({ type: 'Product Details', data: p })}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-emerald-700"
                          title="View Details"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirmation({
                              title: 'Delete Product',
                              message: `Are you sure you want to remove "${p.name}" (${p.code}) from inventory?`,
                              onConfirm: () => {
                                void deleteInventoryRecord('products', p.id, setProducts, p.branchId || selectedBranch)
                                setDeleteConfirmation(null)
                              },
                            })
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete Product"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. CATEGORY LIST TAB */}
      {/* ========================================================= */}
      {activeTab === 'category' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                <tr>
                  <th className="py-3 px-4">Category Name</th>
                  <th className="py-3 px-4">Code Prefix</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-center">Items Count</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCategories.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{c.name}</td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-800">{c.code}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-sm">{c.description}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                        {c.itemCount} Items
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 text-[10px] font-bold">
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteConfirmation({
                            title: 'Delete Category',
                            message: `Are you sure you want to remove "${c.name}" category?`,
                            onConfirm: () => {
                              void deleteInventoryRecord('categories', c.id, setCategories, c.branchId || selectedBranch)
                              setDeleteConfirmation(null)
                            },
                          })
                        }
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete Category"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. STORE LIST TAB */}
      {/* ========================================================= */}
      {activeTab === 'store' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                <tr>
                  <th className="py-3 px-4">Store Name & Code</th>
                  <th className="py-3 px-4">Campus / Branch</th>
                  <th className="py-3 px-4">In-Charge Person</th>
                  <th className="py-3 px-4">Contact Phone</th>
                  <th className="py-3 px-4">Physical Location</th>
                  <th className="py-3 px-4 text-center">Stock Items</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStores.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{s.name}</div>
                      <span className="font-mono text-[10px] font-bold text-emerald-800">{s.code}</span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-forest">{s.branch}</td>
                    <td className="py-3 px-4 font-medium text-slate-800">{s.inCharge}</td>
                    <td className="py-3 px-4 text-slate-600 font-mono">{s.phone}</td>
                    <td className="py-3 px-4 text-slate-500">{s.location}</td>
                    <td className="py-3 px-4 text-center font-bold text-slate-900">{s.totalItems}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 text-[10px] font-bold">
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteConfirmation({
                            title: 'Delete Store Room',
                            message: `Are you sure you want to remove store room "${s.name}"?`,
                            onConfirm: () => {
                              void deleteInventoryRecord('stores', s.id, setStores, s.branchId || selectedBranch)
                              setDeleteConfirmation(null)
                            },
                          })
                        }
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete Store"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. SUPPLIER LIST TAB */}
      {/* ========================================================= */}
      {activeTab === 'supplier' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                <tr>
                  <th className="py-3 px-4">Supplier & Company</th>
                  <th className="py-3 px-4">Contact Person</th>
                  <th className="py-3 px-4">Phone & Email</th>
                  <th className="py-3 px-4">City / Location</th>
                  <th className="py-3 px-4">GSTIN / Tax ID</th>
                  <th className="py-3 px-4">Supplied Categories</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSuppliers.map((sup) => (
                  <tr key={sup.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{sup.name}</div>
                      <span className="text-[11px] text-slate-500">{sup.company}</span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">{sup.contactPerson}</td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-slate-800">{sup.phone}</div>
                      <div className="text-[10px] text-slate-400">{sup.email}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{sup.city}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-600">{sup.gstin}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        {sup.suppliedCategories}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteConfirmation({
                            title: 'Delete Supplier',
                            message: `Are you sure you want to remove supplier "${sup.name}"?`,
                            onConfirm: () => {
                              void deleteInventoryRecord('suppliers', sup.id, setSuppliers, sup.branchId || selectedBranch)
                              setDeleteConfirmation(null)
                            },
                          })
                        }
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete Supplier"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. UNIT LIST TAB */}
      {/* ========================================================= */}
      {activeTab === 'unit' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                <tr>
                  <th className="py-3 px-4">Unit Name</th>
                  <th className="py-3 px-4">Short Code</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUnits.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{u.name}</td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-800">{u.code}</td>
                    <td className="py-3 px-4 text-slate-600">{u.description}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 text-[10px] font-bold">
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteConfirmation({
                            title: 'Delete Unit',
                            message: `Are you sure you want to remove unit "${u.name}"?`,
                            onConfirm: () => {
                              void deleteInventoryRecord('units', u.id, setUnits, u.branchId || selectedBranch)
                              setDeleteConfirmation(null)
                            },
                          })
                        }
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete Unit"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. PURCHASE LIST TAB */}
      {/* ========================================================= */}
      {activeTab === 'purchase' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                <tr>
                  <th className="py-3 px-4">Purchase Order # & Date</th>
                  <th className="py-3 px-4">Vendor Invoice #</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Store Location</th>
                  <th className="py-3 px-4 text-center">Total Items</th>
                  <th className="py-3 px-4 text-right">Grand Total</th>
                  <th className="py-3 px-4 text-center">Payment Status</th>
                  <th className="py-3 px-4 text-center">Order Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPurchases.map((pur) => (
                  <tr key={pur.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{pur.id}</div>
                      <span className="text-[10px] text-slate-400">{pur.purchaseDate}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-700">{pur.invoiceNo}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{pur.supplier}</td>
                    <td className="py-3 px-4 text-slate-600">{pur.store}</td>
                    <td className="py-3 px-4 text-center font-bold">{pur.totalItems}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">â‚¹{pur.grandTotal.toLocaleString()}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-bold',
                          pur.paymentStatus === 'Paid'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : pur.paymentStatus === 'Partial'
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300',
                        )}
                      >
                        {pur.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="rounded-full bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 text-[10px] font-bold">
                        {pur.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setViewDetails({ type: 'Purchase Order', data: pur })}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-emerald-700"
                        title="View Purchase"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 7. SALES / POS COUNTER LIST TAB */}
      {/* ========================================================= */}
      {activeTab === 'sales' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                <tr>
                  <th className="py-3 px-4">Bill No & Date</th>
                  <th className="py-3 px-4">Student & Class</th>
                  <th className="py-3 px-4">Dispensing Store</th>
                  <th className="py-3 px-4">Items Summary</th>
                  <th className="py-3 px-4 text-right">Bill Amount</th>
                  <th className="py-3 px-4 text-center">Payment Mode</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.map((sal) => (
                  <tr key={sal.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{sal.billNo}</div>
                      <span className="text-[10px] text-slate-400">{sal.saleDate}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{sal.studentName}</div>
                      <span className="text-[10px] text-slate-500">{sal.classGrade}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{sal.store}</td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs truncate">{sal.itemsSummary}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-emerald-800">â‚¹{sal.totalAmount.toLocaleString()}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {sal.paymentMode}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 text-[10px] font-bold">
                        {sal.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setViewDetails({ type: 'Store POS Receipt', data: sal })}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-emerald-700"
                        title="Print / View Receipt"
                      >
                        <FileText className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 8. ISSUE LIST TAB */}
      {/* ========================================================= */}
      {activeTab === 'issue' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                <tr>
                  <th className="py-3 px-4">Slip # & Date</th>
                  <th className="py-3 px-4">Issued To</th>
                  <th className="py-3 px-4">Department / Role</th>
                  <th className="py-3 px-4">Item Issued</th>
                  <th className="py-3 px-4 text-center">Qty</th>
                  <th className="py-3 px-4 text-center">Returnable?</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredIssues.map((iss) => (
                  <tr key={iss.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{iss.issueSlipNo}</div>
                      <span className="text-[10px] text-slate-400">{iss.issueDate}</span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">{iss.issuedTo}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{iss.role}</div>
                      <span className="text-[10px] text-slate-400">{iss.department}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-800 font-semibold">{iss.itemIssued}</td>
                    <td className="py-3 px-4 text-center font-bold">{iss.qty}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-bold',
                          iss.returnable === 'Yes'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-100 text-slate-600',
                        )}
                      >
                        {iss.returnable}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-bold',
                          iss.status === 'Issued'
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-300',
                        )}
                      >
                        {iss.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {iss.status === 'Issued' && iss.returnable === 'Yes' && (
                        <button
                          type="button"
                          onClick={() => {
                            void updateInventoryRecord('issues', { ...iss, status: 'Returned' }, setIssues)
                          }}
                          className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          Mark Returned
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 1: CREATE PRODUCT MODAL */}
      {/* ========================================================= */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                  <PackagePlus className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">Create New Store Product</h3>
                  <p className="text-xs text-slate-500">Add an inventory item to school store catalog</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddProductOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const prod = {
                  id: `PRD-${Date.now()}`,
                  code: newProduct.code || `PRD-${Date.now()}`,
                  name: newProduct.name,
                  category: newProduct.category,
                  store: newProduct.store,
                  unit: newProduct.unit,
                  purchasePrice: Number(newProduct.purchasePrice) || 0,
                  salesPrice: Number(newProduct.salesPrice) || 0,
                  stock: Number(newProduct.stock) || 0,
                  reorderLevel: Number(newProduct.reorderLevel) || 15,
                  supplier: newProduct.supplier,
                  status: Number(newProduct.stock) <= Number(newProduct.reorderLevel) ? 'Low Stock' : 'In Stock',
                }
                if (!await saveInventoryRecord('products', prod, setProducts)) return
                setIsAddProductOpen(false)
                setNewProduct({
                  name: '',
                  code: '',
                  category: 'School Uniforms',
                  store: 'Central Store (JH-KUL)',
                  unit: 'Pieces',
                  purchasePrice: '',
                  salesPrice: '',
                  stock: '',
                  reorderLevel: 20,
                  supplier: 'Al-Madina Textiles, Erode',
                })
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Standard II English Textbook Set"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Product Code / SKU</label>
                  <input
                    type="text"
                    placeholder="PRD-BOK-009"
                    value={newProduct.code}
                    onChange={(e) => setNewProduct({ ...newProduct, code: e.target.value.toUpperCase() })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-mono uppercase focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Category</label>
                  <select
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Store Location</label>
                  <select
                    value={newProduct.store}
                    onChange={(e) => setNewProduct({ ...newProduct, store: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  >
                    {stores.map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Unit of Measure</label>
                  <select
                    value={newProduct.unit}
                    onChange={(e) => setNewProduct({ ...newProduct, unit: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.name}>{u.name} ({u.code})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Purchase Price (â‚¹)</label>
                  <input
                    type="number"
                    required
                    placeholder="500"
                    value={newProduct.purchasePrice}
                    onChange={(e) => setNewProduct({ ...newProduct, purchasePrice: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Sales Price (â‚¹)</label>
                  <input
                    type="number"
                    required
                    placeholder="650"
                    value={newProduct.salesPrice}
                    onChange={(e) => setNewProduct({ ...newProduct, salesPrice: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Initial Stock Qty</label>
                  <input
                    type="number"
                    required
                    placeholder="100"
                    value={newProduct.stock}
                    onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Reorder Level Alert</label>
                  <input
                    type="number"
                    placeholder="20"
                    value={newProduct.reorderLevel}
                    onChange={(e) => setNewProduct({ ...newProduct, reorderLevel: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Supplier</label>
                <select
                  value={newProduct.supplier}
                  onChange={(e) => setNewProduct({ ...newProduct, supplier: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                >
                  {suppliers.map((sup) => (
                    <option key={sup.id} value={sup.name}>{sup.name} ({sup.city})</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddProductOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: ADD CATEGORY MODAL */}
      {/* ========================================================= */}
      {isAddCategoryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-100 text-gold-900">
                  <Tag className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">Add Inventory Category</h3>
                  <p className="text-xs text-slate-500">Create product classification group</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddCategoryOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const cat = {
                  id: `CAT-${Date.now()}`,
                  name: newCategory.name,
                  code: newCategory.code || 'GEN',
                  itemCount: 0,
                  description: newCategory.description || 'Standard category',
                  status: 'Active',
                }
                if (!await saveInventoryRecord('categories', cat, setCategories)) return
                setIsAddCategoryOpen(false)
                setNewCategory({ name: '', code: '', description: '', status: 'Active' })
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Science Lab Consumables"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Code Prefix (2-4 letters)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. LAB"
                  value={newCategory.code}
                  onChange={(e) => setNewCategory({ ...newCategory, code: e.target.value.toUpperCase() })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-mono uppercase focus:border-forest focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Items belonging to this category..."
                  value={newCategory.description}
                  onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddCategoryOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: CREATE STORE MODAL */}
      {/* ========================================================= */}
      {isAddStoreOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-800">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">Create Store / Warehouse</h3>
                  <p className="text-xs text-slate-500">Configure school inventory storage location</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddStoreOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const st = {
                  id: `STR-${Date.now()}`,
                  name: newStore.name,
                  code: newStore.code || `STR-0${stores.length + 1}`,
                  inCharge: newStore.inCharge,
                  branch: newStore.branch,
                  phone: newStore.phone,
                  location: newStore.location,
                  totalItems: 0,
                  status: 'Active',
                }
                if (!await saveInventoryRecord('stores', st, setStores)) return
                setIsAddStoreOpen(false)
                setNewStore({
                  name: '',
                  code: '',
                  inCharge: '',
                  branch: 'JH-KUL (Main Campus)',
                  phone: '+91 ',
                  location: '',
                  status: 'Active',
                })
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Store Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Primary Sports Equipment Room"
                  value={newStore.name}
                  onChange={(e) => setNewStore({ ...newStore, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Store Code</label>
                  <input
                    type="text"
                    required
                    placeholder="STR-SPT"
                    value={newStore.code}
                    onChange={(e) => setNewStore({ ...newStore, code: e.target.value.toUpperCase() })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-mono uppercase focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Campus / Branch</label>
                  <select
                    value={newStore.branch}
                    onChange={(e) => setNewStore({ ...newStore, branch: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  >
                    <option value="JH-KUL (Main Campus)">JH-KUL (Main Campus)</option>
                    <option value="IH-MAD (Madarasa Campus)">IH-MAD (Madarasa Campus)</option>
                    <option value="RAHA Foundation">RAHA Foundation</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">In-Charge Person</label>
                  <input
                    type="text"
                    required
                    placeholder="Staff name"
                    value={newStore.inCharge}
                    onChange={(e) => setNewStore({ ...newStore, inCharge: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98421..."
                    value={newStore.phone}
                    onChange={(e) => setNewStore({ ...newStore, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-mono focus:border-forest focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Physical Location</label>
                <input
                  type="text"
                  placeholder="e.g. Ground Floor, Sports Pavilion Room 3"
                  value={newStore.location}
                  onChange={(e) => setNewStore({ ...newStore, location: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddStoreOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90"
                >
                  Save Store
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: CREATE SUPPLIER MODAL */}
      {/* ========================================================= */}
      {isAddSupplierOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-800">
                  <Truck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">Create Supplier / Vendor</h3>
                  <p className="text-xs text-slate-500">Register procurement vendor and tax information</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddSupplierOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const sup = {
                  id: `SUP-${Date.now()}`,
                  name: newSupplier.name,
                  company: newSupplier.company || newSupplier.name,
                  contactPerson: newSupplier.contactPerson || newSupplier.name,
                  phone: newSupplier.phone,
                  email: newSupplier.email,
                  city: newSupplier.city || 'Tamil Nadu',
                  gstin: newSupplier.gstin || '33AABCT9988Z1',
                  suppliedCategories: newSupplier.suppliedCategories,
                  status: 'Verified',
                }
                if (!await saveInventoryRecord('suppliers', sup, setSuppliers)) return
                setIsAddSupplierOpen(false)
                setNewSupplier({
                  name: '',
                  company: '',
                  contactPerson: '',
                  phone: '+91 ',
                  email: '',
                  city: '',
                  gstin: '',
                  suppliedCategories: 'School Uniforms',
                })
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Supplier Trade Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Crescent Uniform Mart"
                    value={newSupplier.name}
                    onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Registered Company</label>
                  <input
                    type="text"
                    placeholder="e.g. Crescent Garments Pvt Ltd"
                    value={newSupplier.company}
                    onChange={(e) => setNewSupplier({ ...newSupplier, company: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Contact Person</label>
                  <input
                    type="text"
                    placeholder="Mr. Farooq"
                    value={newSupplier.contactPerson}
                    onChange={(e) => setNewSupplier({ ...newSupplier, contactPerson: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Phone Number</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 98401 22334"
                    value={newSupplier.phone}
                    onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-mono focus:border-forest focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="vendor@mail.com"
                    value={newSupplier.email}
                    onChange={(e) => setNewSupplier({ ...newSupplier, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">City / Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Erode / Chidambaram"
                    value={newSupplier.city}
                    onChange={(e) => setNewSupplier({ ...newSupplier, city: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">GSTIN Number</label>
                  <input
                    type="text"
                    placeholder="33AAAAA0000A1Z5"
                    value={newSupplier.gstin}
                    onChange={(e) => setNewSupplier({ ...newSupplier, gstin: e.target.value.toUpperCase() })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-mono uppercase focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Supplied Category</label>
                  <select
                    value={newSupplier.suppliedCategories}
                    onChange={(e) => setNewSupplier({ ...newSupplier, suppliedCategories: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddSupplierOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90"
                >
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 5: ADD UNIT MODAL */}
      {/* ========================================================= */}
      {isAddUnitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                  <Scale className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">Add Unit of Measure</h3>
                  <p className="text-xs text-slate-500">Define measurement scale for products</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddUnitOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const u = {
                  id: `UNT-${Date.now()}`,
                  name: newUnit.name,
                  code: newUnit.code.toUpperCase(),
                  description: newUnit.description || 'Measurement unit',
                  status: 'Active',
                }
                if (!await saveInventoryRecord('units', u, setUnits)) return
                setIsAddUnitOpen(false)
                setNewUnit({ name: '', code: '', description: '' })
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Unit Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dozen / Roll / Sheet"
                  value={newUnit.name}
                  onChange={(e) => setNewUnit({ ...newUnit, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Short Code (2-4 letters)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DZN / ROL"
                  value={newUnit.code}
                  onChange={(e) => setNewUnit({ ...newUnit, code: e.target.value.toUpperCase() })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-mono uppercase focus:border-forest focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Description</label>
                <input
                  type="text"
                  placeholder="e.g. 12 units counted together"
                  value={newUnit.description}
                  onChange={(e) => setNewUnit({ ...newUnit, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddUnitOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90"
                >
                  Save Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 6: ADD PURCHASE ORDER MODAL */}
      {/* ========================================================= */}
      {isAddPurchaseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-800">
                  <ShoppingCart className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">Add Purchase Order</h3>
                  <p className="text-xs text-slate-500">Log stock procurement from vendor</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddPurchaseOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const pur = {
                  id: `PUR-${Date.now()}`,
                  invoiceNo: newPurchase.invoiceNo || `INV-VND-${Date.now().toString().slice(-4)}`,
                  supplier: newPurchase.supplier,
                  store: newPurchase.store,
                  purchaseDate: newPurchase.purchaseDate,
                  totalItems: Number(newPurchase.totalItems) || 20,
                  grandTotal: Number(newPurchase.grandTotal) || 0,
                  paidAmount: Number(newPurchase.paidAmount) || 0,
                  paymentStatus: newPurchase.paymentStatus,
                  status: 'Received',
                }
                if (!await saveInventoryRecord('purchases', pur, setPurchases)) return
                setIsAddPurchaseOpen(false)
                setNewPurchase({
                  invoiceNo: '',
                  supplier: 'Al-Madina Textiles',
                  store: 'Central Store (JH-KUL)',
                  purchaseDate: '13 Nov 2026',
                  totalItems: 25,
                  grandTotal: '',
                  paidAmount: '',
                  paymentStatus: 'Paid',
                })
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Vendor Invoice #</label>
                  <input
                    type="text"
                    required
                    placeholder="INV-TEX-9921"
                    value={newPurchase.invoiceNo}
                    onChange={(e) => setNewPurchase({ ...newPurchase, invoiceNo: e.target.value.toUpperCase() })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-mono uppercase focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Purchase Date</label>
                  <input
                    type="text"
                    value={newPurchase.purchaseDate}
                    onChange={(e) => setNewPurchase({ ...newPurchase, purchaseDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Supplier</label>
                  <select
                    value={newPurchase.supplier}
                    onChange={(e) => setNewPurchase({ ...newPurchase, supplier: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  >
                    {suppliers.map((sup) => (
                      <option key={sup.id} value={sup.name}>{sup.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Destination Store</label>
                  <select
                    value={newPurchase.store}
                    onChange={(e) => setNewPurchase({ ...newPurchase, store: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  >
                    {stores.map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Total Items Qty</label>
                  <input
                    type="number"
                    required
                    placeholder="50"
                    value={newPurchase.totalItems}
                    onChange={(e) => setNewPurchase({ ...newPurchase, totalItems: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Grand Total (â‚¹)</label>
                  <input
                    type="number"
                    required
                    placeholder="25000"
                    value={newPurchase.grandTotal}
                    onChange={(e) => setNewPurchase({ ...newPurchase, grandTotal: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Payment Status</label>
                  <select
                    value={newPurchase.paymentStatus}
                    onChange={(e) => setNewPurchase({ ...newPurchase, paymentStatus: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden font-bold"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Partial">Partial</option>
                    <option value="Unpaid">Unpaid</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddPurchaseOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90"
                >
                  Save Purchase Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 7: ADD SALES / STORE POS MODAL */}
      {/* ========================================================= */}
      {isAddSalesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">Add Sale (Store POS Counter)</h3>
                  <p className="text-xs text-slate-500">Bill uniform, book bundles or stationery to student</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddSalesOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const sal = {
                  id: `SAL-${Date.now()}`,
                  billNo: `JH-POS-${1048 + sales.length}`,
                  studentName: newSale.studentName,
                  classGrade: newSale.classGrade,
                  store: newSale.store,
                  saleDate: newSale.saleDate,
                  itemsSummary: newSale.itemsSummary || 'Standard uniform / book kit',
                  totalAmount: Number(newSale.totalAmount) || 0,
                  paymentMode: newSale.paymentMode,
                  status: 'Completed',
                }
                if (!await saveInventoryRecord('sales', sal, setSales)) return
                setIsAddSalesOpen(false)
                setNewSale({
                  studentName: '',
                  classGrade: 'LKG',
                  store: 'Central Store (JH-KUL)',
                  saleDate: '13 Nov 2026',
                  itemsSummary: '',
                  totalAmount: '',
                  paymentMode: 'Cash Counter',
                })
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Student Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mohammed Rayan"
                    value={newSale.studentName}
                    onChange={(e) => setNewSale({ ...newSale, studentName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Class / Section</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Standard II - A"
                    value={newSale.classGrade}
                    onChange={(e) => setNewSale({ ...newSale, classGrade: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Store Counter</label>
                  <select
                    value={newSale.store}
                    onChange={(e) => setNewSale({ ...newSale, store: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  >
                    {stores.map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Payment Method</label>
                  <select
                    value={newSale.paymentMode}
                    onChange={(e) => setNewSale({ ...newSale, paymentMode: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden font-bold"
                  >
                    <option value="Cash Counter">Cash Counter</option>
                    <option value="UPI (GPay / PhonePe)">UPI (GPay / PhonePe)</option>
                    <option value="Debit Card / POS">Debit Card / POS</option>
                    <option value="Adjust against Student Fee">Adjust against Student Fee</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Items Summary</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Boys Uniform Set (1), Notebook Pack (1)"
                  value={newSale.itemsSummary}
                  onChange={(e) => setNewSale({ ...newSale, itemsSummary: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Total Bill Amount (â‚¹)</label>
                <input
                  type="number"
                  required
                  placeholder="1150"
                  value={newSale.totalAmount}
                  onChange={(e) => setNewSale({ ...newSale, totalAmount: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-extrabold text-forest text-sm focus:border-forest focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddSalesOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90"
                >
                  Generate POS Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 8: ADD ITEM ISSUE MODAL */}
      {/* ========================================================= */}
      {isAddIssueOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                  <Send className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">Add Item Issue</h3>
                  <p className="text-xs text-slate-500">Distribute materials to teacher, department or staff</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddIssueOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const iss = {
                  id: `ISS-${Date.now()}`,
                  issueSlipNo: `SLIP-${885 + issues.length}`,
                  issuedTo: newIssue.issuedTo,
                  role: newIssue.role,
                  department: newIssue.department,
                  issueDate: newIssue.issueDate,
                  itemIssued: newIssue.itemIssued,
                  qty: Number(newIssue.qty) || 1,
                  returnable: newIssue.returnable,
                  status: 'Issued',
                }
                if (!await saveInventoryRecord('issues', iss, setIssues)) return
                setIsAddIssueOpen(false)
                setNewIssue({
                  issuedTo: '',
                  role: 'Primary Teacher',
                  department: 'Primary Academic Dept',
                  issueDate: '13 Nov 2026',
                  itemIssued: '',
                  qty: 1,
                  returnable: 'Yes',
                })
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Issued To (Person Name)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mrs. Shabana Begum"
                    value={newIssue.issuedTo}
                    onChange={(e) => setNewIssue({ ...newIssue, issuedTo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Staff Designation / Role</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Class Teacher (LKG)"
                    value={newIssue.role}
                    onChange={(e) => setNewIssue({ ...newIssue, role: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Department</label>
                  <select
                    value={newIssue.department}
                    onChange={(e) => setNewIssue({ ...newIssue, department: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  >
                    <option value="Primary Academic Dept">Primary Academic Dept</option>
                    <option value="Kindergarten / Nursery">Kindergarten / Nursery</option>
                    <option value="Tahfiz Ul Quran Wing">Tahfiz Ul Quran Wing</option>
                    <option value="Sports & Athletics">Sports & Athletics</option>
                    <option value="Science & Computer Lab">Science & Computer Lab</option>
                    <option value="Admin & Office Staff">Admin & Office Staff</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Issue Date</label>
                  <input
                    type="text"
                    value={newIssue.issueDate}
                    onChange={(e) => setNewIssue({ ...newIssue, issueDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Item Description to Issue</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Science Laboratory Charts & Test Tube Stand"
                  value={newIssue.itemIssued}
                  onChange={(e) => setNewIssue({ ...newIssue, itemIssued: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Quantity</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newIssue.qty}
                    onChange={(e) => setNewIssue({ ...newIssue, qty: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Returnable Item?</label>
                  <select
                    value={newIssue.returnable}
                    onChange={(e) => setNewIssue({ ...newIssue, returnable: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-forest focus:outline-hidden font-bold"
                  >
                    <option value="Yes">Yes (Must be returned)</option>
                    <option value="No">No (Consumable / Kept)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddIssueOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90"
                >
                  Issue Material
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* VIEW DETAILS MODAL */}
      {/* ========================================================= */}
      {viewDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-base font-bold text-slate-900">{viewDetails.type}</h3>
              <button
                type="button"
                onClick={() => setViewDetails(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs divide-y divide-slate-100">
              {Object.entries(viewDetails.data).map(([key, val]) => (
                <div key={key} className="flex justify-between py-1.5">
                  <span className="font-semibold text-slate-500 capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>
                  <span className="font-bold text-slate-900 text-right">{String(val)}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setViewDetails(null)}
                className="rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream hover:bg-forest/90"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* DELETE CONFIRMATION DIALOG */}
      {/* ========================================================= */}
      {deleteConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">{deleteConfirmation.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{deleteConfirmation.message}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteConfirmation(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={deleteConfirmation.onConfirm}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 shadow-2xs"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
