import { useEffect, useRef, useState } from 'react'
import Calculator from './Calculator.jsx'
import CompanySwitcher from './CompanySwitcher.jsx'
import DashboardOverview from './DashboardOverview.jsx'
import ProductsModule, { PRODUCTS_VIEWS } from './products/ProductsModule.jsx'
import PurchaseModule, { PURCHASE_VIEWS } from './purchase/PurchaseModule.jsx'
import PayrollModule, { PAYROLL_VIEWS } from './payroll/PayrollModule.jsx'
import SettingsModule from './settings/SettingsModule.jsx'
import { SETTINGS_ITEMS, SETTINGS_NAV_GROUPS } from './settings/nav.js'
import Logo from './Logo.jsx'
import Onboarding from './Onboarding.jsx'
import {
  BanknoteIcon,
  BarChartIcon,
  BellIcon,
  BookOpenIcon,
  BoxIcon,
  BuildingIcon,
  CalculatorIcon,
  CalendarIcon,
  CartIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CreditCardIcon,
  ClockIcon,
  DatabaseIcon,
  DownloadIcon,
  EditIcon,
  ExpandIcon,
  FileTextIcon,
  GridIcon,
  HandCoinsIcon,
  HelpCircleIcon,
  HomeIcon,
  IdCardIcon,
  IndianRupeeIcon,
  LandmarkIcon,
  LayersIcon,
  LayoutTemplateIcon,
  LineChartIcon,
  LogOutIcon,
  MailIcon,
  MenuIcon,
  MonitorIcon,
  MoonIcon,
  PhoneIcon,
  PieChartIcon,
  PlayCircleIcon,
  PlusIcon,
  PowerIcon,
  ReceiptIcon,
  RefreshIcon,
  SearchIcon,
  SettingsIcon,
  ShieldIcon,
  StarIcon,
  SunIcon,
  SwitchIcon,
  TagsIcon,
  TrendingUpIcon,
  UserCircleIcon,
  UsersIcon,
  WalletIcon,
  WorkflowIcon,
  XIcon,
} from './icons.jsx'
import { applyTheme, getStoredTheme, setStoredTheme, watchSystemTheme } from '../theme.js'

const NAV_MAIN = [
  { id: 'favorites', label: 'Favourites', icon: StarIcon },
  { id: 'dashboard', label: 'Dashboard', icon: HomeIcon },
  { id: 'invoices', label: 'Sales', icon: FileTextIcon },
  { id: 'purchases', label: 'Purchases', icon: CartIcon },
  { id: 'payroll', label: 'Payroll', icon: HandCoinsIcon },
  { id: 'customers', label: 'Customers', icon: UsersIcon },
  { id: 'expenses', label: 'Expenses', icon: BanknoteIcon },
  { id: 'calculator', label: 'Calculator', icon: CalculatorIcon },
  { id: 'products', label: 'Products', icon: BoxIcon },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
]

const NAV_BOTTOM = [
  { id: 'profile', label: 'Profile', icon: UserCircleIcon },
  { id: 'help', label: 'Help', icon: HelpCircleIcon },
]

// Each icon on the rail opens its own fly-out menu (title, groups and items).
const NAV_MENUS = {
  dashboard: {
    title: 'Dashboard',
    icon: HomeIcon,
    groups: [
      {
        label: 'Overview',
        items: [{ id: 'dashboard', label: 'Dashboard', icon: HomeIcon, view: 'dashboard' }],
      },
      {
        label: 'Reports',
        items: [
          { id: 'sales-report', label: 'Sales Report', icon: BarChartIcon, view: 'sales-report' },
          {
            id: 'purchase-report',
            label: 'Purchase Report',
            icon: LineChartIcon,
            view: 'purchase-report',
          },
          { id: 'profit-loss', label: 'Profit & Loss', icon: PieChartIcon, view: 'profit-loss' },
          { id: 'cash-flow', label: 'Cash Flow', icon: TrendingUpIcon, view: 'cash-flow' },
        ],
      },
      {
        label: 'Quick actions',
        items: [
          {
            id: 'dashboard-qa-invoice',
            label: 'New Invoice',
            icon: PlusIcon,
            view: 'invoices',
            quick: true,
          },
          {
            id: 'dashboard-qa-expense',
            label: 'Record Expense',
            icon: PlusIcon,
            view: 'add-expense',
            quick: true,
          },
        ],
      },
    ],
  },
  invoices: {
    title: 'Sales',
    icon: FileTextIcon,
    groups: [
      {
        label: 'Dashboard',
        items: [{ id: 'sales-dashboard', label: 'Dashboard', icon: HomeIcon, view: 'dashboard' }],
      },
      {
        label: 'Documents',
        items: [
          {
            id: 'quotations',
            label: 'Quotations',
            icon: FileTextIcon,
            view: 'quotations',
            favorite: true,
          },
          { id: 'estimates', label: 'Estimates', icon: FileTextIcon, view: 'estimates' },
          {
            id: 'sales-orders',
            label: 'Sales Orders',
            icon: FileTextIcon,
            view: 'sales-orders',
            favorite: true,
          },
          {
            id: 'from-customers',
            label: 'From Customers',
            icon: DownloadIcon,
            view: 'from-customers',
          },
          {
            id: 'delivery-orders',
            label: 'Delivery Orders',
            icon: CartIcon,
            view: 'delivery-orders',
            favorite: true,
          },
          {
            id: 'proforma-invoice',
            label: 'Proforma Invoice',
            icon: FileTextIcon,
            view: 'proforma-invoice',
          },
          {
            id: 'invoices',
            label: 'Sales Invoices',
            icon: FileTextIcon,
            view: 'invoices',
            favorite: true,
          },
        ],
      },
      {
        label: 'Quick actions',
        items: [
          {
            id: 'sales-qa-quotation',
            label: 'New Quotation',
            icon: PlusIcon,
            view: 'quotations',
            quick: true,
          },
          {
            id: 'sales-qa-invoice',
            label: 'Create Invoice',
            icon: PlusIcon,
            view: 'invoices',
            quick: true,
          },
        ],
      },
    ],
  },
  purchases: {
    title: 'Purchases',
    icon: CartIcon,
    groups: [
      {
        label: 'Dashboard',
        items: [
          { id: 'purchases-dashboard', label: 'Dashboard', icon: HomeIcon, view: 'dashboard' },
        ],
      },
      {
        label: 'Requisitions',
        items: [
          {
            id: 'purchase-requisitions',
            label: 'Purchase Requisitions',
            icon: FileTextIcon,
            view: 'purchase-requisitions',
          },
        ],
      },
      {
        label: 'Sourcing',
        items: [
          {
            id: 'request-for-quotations',
            label: 'Requests for Quotation',
            icon: FileTextIcon,
            view: 'request-for-quotations',
          },
          {
            id: 'vendor-quotations',
            label: 'Vendor Quotations',
            icon: FileTextIcon,
            view: 'vendor-quotations',
          },
          {
            id: 'quotation-comparison',
            label: 'Quotation Comparison',
            icon: BarChartIcon,
            view: 'quotation-comparison',
          },
        ],
      },
      {
        label: 'Orders',
        items: [
          {
            id: 'purchase-orders',
            label: 'Purchase Orders',
            icon: CartIcon,
            view: 'purchase-orders',
            favorite: true,
          },
        ],
      },
      {
        label: 'Receiving',
        items: [
          {
            id: 'goods-received-notes',
            label: 'Goods Received Notes',
            icon: BoxIcon,
            view: 'goods-received-notes',
          },
          {
            id: 'purchase-returns',
            label: 'Purchase Returns',
            icon: DownloadIcon,
            view: 'purchase-returns',
          },
        ],
      },
      {
        label: 'Bills',
        items: [
          {
            id: 'bills',
            label: 'Bills',
            icon: ReceiptIcon,
            view: 'bills',
            favorite: true,
          },
          {
            id: 'recurring-bills',
            label: 'Recurring Bills',
            icon: RefreshIcon,
            view: 'recurring-bills',
          },
          {
            id: 'import-document',
            label: 'Import a Document',
            icon: DownloadIcon,
            view: 'import-document',
          },
        ],
      },
      {
        label: 'Payments',
        items: [
          {
            id: 'purchase-payments',
            label: 'Purchase Payments',
            icon: CreditCardIcon,
            view: 'purchase-payments',
          },
        ],
      },
      {
        label: 'Adjustments',
        items: [
          {
            id: 'debit-notes',
            label: 'Debit Notes',
            icon: FileTextIcon,
            view: 'debit-notes',
          },
        ],
      },
      {
        label: 'Reports',
        items: [
          {
            id: 'purchase-report',
            label: 'Purchase Report',
            icon: LineChartIcon,
            view: 'purchase-report',
          },
          {
            id: 'purchase-by-product',
            label: 'Purchase by Product',
            icon: BoxIcon,
            view: 'purchase-by-product',
          },
          {
            id: 'purchase-by-vendor',
            label: 'Purchase by Vendor',
            icon: UsersIcon,
            view: 'purchase-by-vendor',
          },
          {
            id: 'purchase-by-branch',
            label: 'Purchase By Branch',
            icon: BuildingIcon,
            view: 'purchase-by-branch',
          },
          {
            id: 'expense-by-vendor',
            label: 'Expense By Vendor',
            icon: PieChartIcon,
            view: 'expense-by-vendor',
          },
          {
            id: 'expense-by-employee',
            label: 'Expense by Employee',
            icon: UsersIcon,
            view: 'expense-by-employee',
          },
          {
            id: 'vendor-outstanding',
            label: 'Vendor Outstanding',
            icon: WalletIcon,
            view: 'vendor-outstanding',
          },
          {
            id: 'vendor-advances',
            label: 'Vendor Advances',
            icon: TrendingUpIcon,
            view: 'vendor-advances',
          },
        ],
      },
      {
        label: 'Quick actions',
        fixedBottom: true,
        items: [
          {
            id: 'purchases-qa-requisition',
            label: 'New Requisition',
            icon: PlusIcon,
            view: 'purchase-requisitions',
            quick: true,
            newDoc: true,
          },
          {
            id: 'purchases-qa-rfq',
            label: 'New RFQ',
            icon: PlusIcon,
            view: 'request-for-quotations',
            quick: true,
            newDoc: true,
          },
          {
            id: 'purchases-qa-order',
            label: 'New Purchase Order',
            icon: PlusIcon,
            view: 'purchase-orders',
            quick: true,
            newDoc: true,
          },
          {
            id: 'purchases-qa-grn',
            label: 'New GRN',
            icon: PlusIcon,
            view: 'goods-received-notes',
            quick: true,
            newDoc: true,
          },
          {
            id: 'purchases-qa-bill',
            label: 'New Bill',
            icon: PlusIcon,
            view: 'bills',
            quick: true,
            newDoc: true,
          },
        ],
      },
    ],
  },
  payroll: {
    title: 'Payroll',
    icon: HandCoinsIcon,
    groups: [
      {
        label: 'Dashboard',
        items: [
          { id: 'payroll-dashboard', label: 'Dashboard', icon: HomeIcon, view: 'dashboard' },
        ],
      },
      {
        label: 'People & Organisation',
        items: [
          { id: 'employees', label: 'Employees', icon: UsersIcon, view: 'employees', favorite: true },
          { id: 'departments', label: 'Departments', icon: BuildingIcon, view: 'departments' },
          { id: 'designations', label: 'Designations', icon: IdCardIcon, view: 'designations' },
          { id: 'work-shifts', label: 'Work Shifts', icon: ClockIcon, view: 'work-shifts' },
          { id: 'shift-requests', label: 'Shift Requests', icon: CalendarIcon, view: 'shift-requests' },
          { id: 'promotions', label: 'Promotions', icon: TrendingUpIcon, view: 'promotions' },
          { id: 'transfers', label: 'Transfers', icon: SwitchIcon, view: 'transfers' },
        ],
      },
      {
        label: 'Payroll',
        items: [
          { id: 'salary-components', label: 'Salary Components', icon: HandCoinsIcon, view: 'salary-components' },
          { id: 'salary-structures', label: 'Salary Structures', icon: LayersIcon, view: 'salary-structures' },
          { id: 'run-payroll', label: 'Run Payroll', icon: PlayCircleIcon, view: 'run-payroll' },
          { id: 'salary-payments', label: 'Salary Payments & Slips', icon: IndianRupeeIcon, view: 'salary-payments', favorite: true },
          { id: 'salary-advances', label: 'Salary Advances', icon: BanknoteIcon, view: 'salary-advances' },
          { id: 'earnings-details', label: 'Earnings Details', icon: ReceiptIcon, view: 'earnings-details' },
          { id: 'statutory-payments', label: 'Statutory Payments', icon: LandmarkIcon, view: 'statutory-payments' },
          { id: 'pf-esic-returns', label: 'PF & ESIC Returns', icon: FileTextIcon, view: 'pf-esic-returns' },
        ],
      },
      {
        label: 'Attendance',
        items: [
          { id: 'attendance-overview', label: 'Attendance Overview', icon: CheckCircleIcon, view: 'attendance-overview', favorite: true },
          { id: 'bulk-attendance', label: 'Bulk Mark Attendance', icon: GridIcon, view: 'bulk-attendance' },
          { id: 'biometric-devices', label: 'Biometric Devices', icon: DatabaseIcon, view: 'biometric-devices' },
        ],
      },
      {
        label: 'Leave & Holidays',
        items: [
          { id: 'leave-types', label: 'Leave Types', icon: TagsIcon, view: 'leave-types' },
          { id: 'leave-allocations', label: 'Leave Allocations', icon: LayersIcon, view: 'leave-allocations' },
          { id: 'leave-applications', label: 'Leave Applications', icon: FileTextIcon, view: 'leave-applications' },
          { id: 'holidays', label: 'Holidays', icon: CalendarIcon, view: 'holidays' },
        ],
      },
      {
        label: 'Compliance',
        items: [
          { id: 'principal-employers', label: 'Principal Employers', icon: BuildingIcon, view: 'principal-employers' },
          { id: 'work-orders', label: 'Work Orders', icon: FileTextIcon, view: 'work-orders' },
          { id: 'workers-comp-policies', label: 'Workers Comp Policies', icon: ShieldIcon, view: 'workers-comp-policies' },
          { id: 'tax-forms', label: 'Tax Forms', icon: ReceiptIcon, view: 'tax-forms' },
        ],
      },
      {
        label: 'Recruitment',
        items: [
          { id: 'job-openings', label: 'Job Openings', icon: FileTextIcon, view: 'job-openings' },
          { id: 'applicants', label: 'Applicants', icon: UsersIcon, view: 'applicants' },
          { id: 'applications', label: 'Applications', icon: LayoutTemplateIcon, view: 'applications' },
          { id: 'kanban-board', label: 'Kanban Board', icon: GridIcon, view: 'kanban-board', favorite: true },
          { id: 'recruitment-stages', label: 'Recruitment Stages', icon: WorkflowIcon, view: 'recruitment-stages' },
          { id: 'schedule-interview', label: 'Schedule Interview', icon: CalendarIcon, view: 'schedule-interview' },
          { id: 'interview-calendar', label: 'Interview Calendar', icon: CalendarIcon, view: 'interview-calendar' },
          { id: 'notification-preferences', label: 'Notification Preferences', icon: BellIcon, view: 'notification-preferences' },
        ],
      },
      {
        label: 'Reports',
        items: [
          { id: 'payroll-summary', label: 'Payroll Summary', icon: BarChartIcon, view: 'payroll-summary' },
          { id: 'salary-register', label: 'Salary Register', icon: FileTextIcon, view: 'salary-register' },
          { id: 'attendance-report', label: 'Attendance Report', icon: CheckCircleIcon, view: 'attendance-report' },
          { id: 'leave-report', label: 'Leave Report', icon: CalendarIcon, view: 'leave-report' },
          { id: 'statutory-report', label: 'Statutory Report', icon: LandmarkIcon, view: 'statutory-report' },
          { id: 'recruitment-report', label: 'Recruitment Report', icon: UsersIcon, view: 'recruitment-report' },
          { id: 'compliance-report', label: 'Compliance Report', icon: ShieldIcon, view: 'compliance-report' },
        ],
      },
      {
        label: 'Quick actions',
        fixedBottom: true,
        items: [
          {
            id: 'payroll-qa-employee',
            label: 'Add Employee',
            icon: PlusIcon,
            view: 'employees',
            quick: true,
            newDoc: true,
          },
          {
            id: 'payroll-qa-run',
            label: 'Run Payroll',
            icon: PlayCircleIcon,
            view: 'run-payroll',
            quick: true,
          },
          {
            id: 'payroll-qa-payment',
            label: 'Record Salary Payment',
            icon: IndianRupeeIcon,
            view: 'salary-payments',
            quick: true,
            newDoc: true,
          },
          {
            id: 'payroll-qa-leave',
            label: 'Apply Leave',
            icon: CalendarIcon,
            view: 'leave-applications',
            quick: true,
            newDoc: true,
          },
          {
            id: 'payroll-qa-interview',
            label: 'Schedule Interview',
            icon: CalendarIcon,
            view: 'schedule-interview',
            quick: true,
          },
        ],
      },
    ],
  },
  customers: {
    title: 'Customers',
    icon: UsersIcon,
    groups: [
      {
        label: 'Dashboard',
        items: [
          { id: 'customers-dashboard', label: 'Dashboard', icon: HomeIcon, view: 'dashboard' },
        ],
      },
      {
        label: 'Parties',
        items: [
          {
            id: 'customers',
            label: 'All Customers',
            icon: UsersIcon,
            view: 'customers',
            favorite: true,
          },
          { id: 'add-customer', label: 'Add Customer', icon: PlusIcon, view: 'add-customer' },
          {
            id: 'customer-ledger',
            label: 'Customer Ledger',
            icon: BookOpenIcon,
            view: 'customer-ledger',
          },
          {
            id: 'receivables',
            label: 'Receivables',
            icon: IndianRupeeIcon,
            view: 'receivables',
          },
        ],
      },
      {
        label: 'Quick actions',
        items: [
          {
            id: 'customers-qa-invoice',
            label: 'New Sales Invoice',
            icon: PlusIcon,
            view: 'invoices',
            quick: true,
          },
          {
            id: 'customers-qa-payment',
            label: 'Record Payment',
            icon: PlusIcon,
            view: 'payments',
            quick: true,
          },
        ],
      },
    ],
  },
  expenses: {
    title: 'Expenses',
    icon: BanknoteIcon,
    groups: [
      {
        label: 'Dashboard',
        items: [
          { id: 'expenses-dashboard', label: 'Dashboard', icon: HomeIcon, view: 'dashboard' },
        ],
      },
      {
        label: 'Expenses',
        items: [
          {
            id: 'expenses',
            label: 'All Expenses',
            icon: BanknoteIcon,
            view: 'expenses',
            favorite: true,
          },
          { id: 'add-expense', label: 'Add Expense', icon: ReceiptIcon, view: 'add-expense' },
          {
            id: 'expense-categories',
            label: 'Expense Categories',
            icon: GridIcon,
            view: 'expense-categories',
          },
          {
            id: 'recurring-expenses',
            label: 'Recurring Expenses',
            icon: RefreshIcon,
            view: 'recurring-expenses',
          },
        ],
      },
      {
        label: 'Quick actions',
        items: [
          {
            id: 'expenses-qa-record',
            label: 'Record Expense',
            icon: PlusIcon,
            view: 'add-expense',
            quick: true,
          },
          {
            id: 'expenses-qa-scan',
            label: 'Scan a Bill',
            icon: PlusIcon,
            view: 'add-expense',
            quick: true,
          },
        ],
      },
    ],
  },
  calculator: {
    title: 'Calculator',
    icon: CalculatorIcon,
    groups: [
      {
        label: 'Dashboard',
        items: [
          { id: 'calculator-dashboard', label: 'Dashboard', icon: HomeIcon, view: 'dashboard' },
        ],
      },
      {
        label: 'Calculators',
        items: [
          {
            id: 'basic-calculator',
            label: 'Basic Calculator',
            icon: CalculatorIcon,
            action: 'calculator',
          },
          {
            id: 'gst-calculator',
            label: 'GST Calculator',
            icon: CalculatorIcon,
            view: 'gst-calculator',
          },
          {
            id: 'tds-calculator',
            label: 'TDS Calculator',
            icon: CalculatorIcon,
            view: 'tds-calculator',
          },
        ],
      },
    ],
  },
  products: {
    title: 'Products',
    icon: BoxIcon,
    groups: [
      {
        label: 'Catalogue',
        items: [
          {
            id: 'products',
            label: 'Products',
            icon: BoxIcon,
            view: 'products',
            favorite: true,
          },
        ],
      },
      {
        label: 'Inventory & Stock',
        items: [
          { id: 'stock-overview', label: 'Stock Overview', icon: BarChartIcon, view: 'stock-overview' },
          { id: 'stock-adjustments', label: 'Stock Adjustments', icon: RefreshIcon, view: 'stock-adjustments' },
          { id: 'warehouses', label: 'Warehouses', icon: BuildingIcon, view: 'warehouses' },
          { id: 'stock-by-branch', label: 'Stock by Branch', icon: GridIcon, view: 'stock-by-branch' },
          { id: 'stock-locations', label: 'Stock Locations', icon: GridIcon, view: 'stock-locations' },
          { id: 'inventory-valuation', label: 'Inventory Valuation', icon: IndianRupeeIcon, view: 'inventory-valuation' },
          { id: 'reorder-alerts', label: 'Reorder Alerts', icon: BellIcon, view: 'reorder-alerts' },
          { id: 'batch-stock-report', label: 'Batch Stock Report', icon: FileTextIcon, view: 'batch-stock-report' },
        ],
      },
      {
        label: 'Pricing',
        items: [
          { id: 'price-groups', label: 'Price Groups', icon: IndianRupeeIcon, view: 'price-groups' },
          { id: 'pricing-matrix', label: 'Pricing Matrix', icon: GridIcon, view: 'pricing-matrix' },
          { id: 'rate-change-history', label: 'Rate Change History', icon: LineChartIcon, view: 'rate-change-history' },
        ],
      },
      {
        label: 'Masters',
        items: [
          { id: 'product-categories', label: 'Categories', icon: GridIcon, view: 'product-categories' },
          { id: 'brands', label: 'Brands', icon: StarIcon, view: 'brands' },
          { id: 'units', label: 'Units of Measurement', icon: CalculatorIcon, view: 'units' },
          { id: 'manufacturers', label: 'Manufacturers', icon: BuildingIcon, view: 'manufacturers' },
          { id: 'product-attributes', label: 'Product Attributes', icon: SettingsIcon, view: 'product-attributes' },
        ],
      },
    ],
  },
  settings: {
    title: 'Settings',
    icon: SettingsIcon,
    groups: [
      {
        label: 'Workspace',
        items: [
          {
            id: 'settings',
            label: 'Business Settings',
            icon: SettingsIcon,
            view: 'settings',
            favorite: true,
          },
          {
            id: 'settings-profile',
            label: 'Company Profile',
            icon: BuildingIcon,
            view: 'profile',
          },
          {
            id: 'settings-fy',
            label: 'Financial Year',
            icon: CalendarIcon,
            action: 'manage-years',
          },
          { id: 'settings-team', label: 'Team & Access', icon: UsersIcon, view: 'team' },
        ],
      },
      {
        label: 'Books',
        items: [
          {
            id: 'settings-bank',
            label: 'Bank Accounts',
            icon: LandmarkIcon,
            view: 'bank-accounts',
          },
          {
            id: 'settings-opening',
            label: 'Opening Balances',
            icon: WalletIcon,
            view: 'opening-balances',
          },
          {
            id: 'settings-journal',
            label: 'Journal Entries',
            icon: BookOpenIcon,
            view: 'journal',
          },
          { id: 'settings-payments', label: 'Payments', icon: CreditCardIcon, view: 'payments' },
        ],
      },
    ],
  },
  profile: {
    title: 'Profile',
    icon: UserCircleIcon,
    groups: [
      {
        label: 'Account',
        items: [
          { id: 'profile', label: 'My Profile', icon: UserCircleIcon, view: 'profile' },
          {
            id: 'profile-switch',
            label: 'Switch Company',
            icon: SwitchIcon,
            action: 'switch-company',
          },
          { id: 'profile-logout', label: 'Log out', icon: LogOutIcon, action: 'logout' },
        ],
      },
    ],
  },
  help: {
    title: 'Help',
    icon: HelpCircleIcon,
    groups: [
      {
        label: 'Support',
        items: [
          { id: 'help', label: 'Help & Support', icon: HelpCircleIcon, view: 'help' },
          {
            id: 'contact-support',
            label: 'Contact Support',
            icon: PhoneIcon,
            action: 'contact-support',
          },
        ],
      },
    ],
  },
}

const FAVOURITES_KEY = 'lb_fav_menu'
const DEFAULT_FAVOURITES = ['quotations', 'sales-orders', 'delivery-orders', 'invoices']

// Flat lookup of every menu item that can be pinned to the Favourites panel.
const FAVOURITE_ITEMS = {}
Object.values(NAV_MENUS).forEach((menu) => {
  menu.groups.forEach((group) => {
    group.items.forEach((item) => {
      if (item.favorite) FAVOURITE_ITEMS[item.id] = item
    })
  })
})

function getStoredFavourites() {
  try {
    const raw = localStorage.getItem(FAVOURITES_KEY)
    if (!raw) return DEFAULT_FAVOURITES
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      const valid = parsed.filter((id) => typeof id === 'string' && FAVOURITE_ITEMS[id])
      return valid
    }
  } catch {
    // Ignore storage errors and fall back to the defaults.
  }
  return DEFAULT_FAVOURITES
}

function storeFavourites(ids) {
  try {
    localStorage.setItem(FAVOURITES_KEY, JSON.stringify(ids))
  } catch {
    // Storage can be unavailable; favourites still work for this session.
  }
}

// Which rail icon lights up for a page when no fly-out panel is open.
const SECTION_VIEWS = {
  dashboard: ['dashboard', 'sales-report', 'profit-loss', 'cash-flow'],
  invoices: [
    'invoices',
    'quotations',
    'estimates',
    'sales-orders',
    'from-customers',
    'delivery-orders',
    'proforma-invoice',
  ],
  purchases: [
    'purchases',
    'purchase-requisitions',
    'request-for-quotations',
    'vendor-quotations',
    'quotation-comparison',
    'purchase-orders',
    'goods-received-notes',
    'purchase-returns',
    'bills',
    'debit-notes',
    'recurring-bills',
    'purchase-payments',
    'import-document',
    'purchase-invoices',
    'vendor-payments',
    'purchase-report',
    'purchase-by-product',
    'purchase-by-vendor',
    'purchase-by-branch',
    'expense-by-vendor',
    'expense-by-employee',
    'vendor-outstanding',
    'vendor-advances',
  ],
  payroll: PAYROLL_VIEWS,
  customers: ['customers', 'add-customer', 'customer-ledger', 'receivables'],
  expenses: ['expenses', 'add-expense', 'expense-categories', 'recurring-expenses'],
  calculator: ['calculator', 'gst-calculator', 'tds-calculator'],
  products: PRODUCTS_VIEWS,
  settings: ['settings', 'team', 'bank-accounts', 'opening-balances', 'journal', 'payments'],
  profile: ['profile'],
  help: ['help'],
}

const THEME_OPTIONS = [
  {
    id: 'light',
    label: 'Light',
    description: 'Bright, clean workspace',
    icon: SunIcon,
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'Slate navy, easy on the eyes',
    icon: MoonIcon,
  },
  {
    id: 'system',
    label: 'System',
    description: 'Match your device setting',
    icon: MonitorIcon,
  },
]

const VIEW_META = {
  favorites: {
    label: 'Favourites',
    icon: StarIcon,
    description: 'Pin your favourite tools and reports here for quick access.',
  },
  invoices: {
    label: 'Sales Invoices',
    icon: FileTextIcon,
    description: 'Create, send and track professional sales invoices in seconds.',
  },
  quotations: {
    label: 'Quotations',
    icon: FileTextIcon,
    description: 'Send price quotes to customers and convert them into invoices.',
  },
  estimates: {
    label: 'Estimates',
    icon: FileTextIcon,
    description: 'Share cost estimates with customers before the work begins.',
  },
  'sales-orders': {
    label: 'Sales Orders',
    icon: FileTextIcon,
    description: 'Confirm customer orders and track them until they are invoiced.',
  },
  'from-customers': {
    label: 'From Customers',
    icon: DownloadIcon,
    description: 'Orders and requests your customers send you appear here.',
  },
  'delivery-orders': {
    label: 'Delivery Orders',
    icon: CartIcon,
    description: 'Create delivery notes and record goods handed over to customers.',
  },
  'proforma-invoice': {
    label: 'Proforma Invoice',
    icon: FileTextIcon,
    description: 'Raise proforma invoices for advances and approvals.',
  },
  'purchase-requisitions': {
    label: 'Purchase Requisitions',
    icon: FileTextIcon,
    description: 'Raise internal purchase requests with items, priority and estimated totals.',
  },
  'request-for-quotations': {
    label: 'Requests for Quotation',
    icon: FileTextIcon,
    description: 'Invite selected vendors to quote on the items your team needs.',
  },
  'vendor-quotations': {
    label: 'Vendor Quotations',
    icon: FileTextIcon,
    description: 'Capture supplier quotes with pricing, discounts, tax and maritime details.',
  },
  'quotation-comparison': {
    label: 'Quotation Comparison',
    icon: BarChartIcon,
    description: 'Compare vendor quotes against RFQ target prices and identify savings.',
  },
  'purchase-orders': {
    label: 'Purchase Orders',
    icon: CartIcon,
    description: 'Send purchase orders to suppliers and track deliveries.',
  },
  'goods-received-notes': {
    label: 'Goods Received Notes',
    icon: BoxIcon,
    description: 'Record received goods with accepted, rejected, batch and fulfillment details.',
  },
  'purchase-invoices': {
    label: 'Bills',
    icon: ReceiptIcon,
    description: 'Record supplier bills with GST and track what you owe.',
  },
  bills: {
    label: 'Bills',
    icon: ReceiptIcon,
    description: 'Record supplier bills with GST, attachments and payment tracking.',
  },
  'debit-notes': {
    label: 'Debit Notes',
    icon: FileTextIcon,
    description: 'Raise debit notes for returns, price adjustments and corrections.',
  },
  'purchase-returns': {
    label: 'Purchase Returns',
    icon: DownloadIcon,
    description: 'Return goods to suppliers and adjust your purchase bills.',
  },
  'recurring-bills': {
    label: 'Recurring Bills',
    icon: RefreshIcon,
    description: 'Manage repeating supplier bills with schedules and amounts.',
  },
  'vendor-payments': {
    label: 'Purchase Payments',
    icon: CreditCardIcon,
    description: 'Record payments made to suppliers against purchase bills.',
  },
  'purchase-payments': {
    label: 'Purchase Payments',
    icon: CreditCardIcon,
    description: 'Record supplier payments and allocate them to bills or advances.',
  },
  'import-document': {
    label: 'Import a Document',
    icon: DownloadIcon,
    description: 'Import supplier bills in bulk from CSV or JSON supplier data files.',
  },
  'purchase-by-product': {
    label: 'Purchase by Product',
    icon: BoxIcon,
    description: 'Top products, monthly product purchases and category split.',
  },
  'purchase-by-vendor': {
    label: 'Purchase by Vendor',
    icon: UsersIcon,
    description: 'Vendor-wise purchase totals, payments and outstanding balances.',
  },
  'purchase-by-branch': {
    label: 'Purchase By Branch',
    icon: BuildingIcon,
    description: 'Branch-wise purchases valued from goods received notes.',
  },
  'expense-by-vendor': {
    label: 'Expense By Vendor',
    icon: PieChartIcon,
    description: 'Purchase expenses by category, monthly trend and vendor details.',
  },
  'expense-by-employee': {
    label: 'Expense by Employee',
    icon: UsersIcon,
    description: 'Purchase expenses grouped by the salesperson on purchase orders.',
  },
  'vendor-outstanding': {
    label: 'Vendor Outstanding',
    icon: WalletIcon,
    description: 'Vendor payable balances and open bills that are due or overdue.',
  },
  'vendor-advances': {
    label: 'Vendor Advances',
    icon: TrendingUpIcon,
    description: 'Vendor advances and unallocated payment amounts by movement.',
  },
  'customer-ledger': {
    label: 'Customer Ledger',
    icon: BookOpenIcon,
    description: 'See every invoice and payment for a customer in one statement.',
  },
  receivables: {
    label: 'Receivables',
    icon: IndianRupeeIcon,
    description: 'Track money your customers still owe you and follow up on dues.',
  },
  'add-customer': {
    label: 'Add Customer',
    icon: UsersIcon,
    description: 'Save a customer with GSTIN, billing address and contact details.',
  },
  'add-expense': {
    label: 'Add Expense',
    icon: ReceiptIcon,
    description: 'Record a business expense with category, GST and payment mode.',
  },
  'expense-categories': {
    label: 'Expense Categories',
    icon: GridIcon,
    description: 'Group your expenses so reports and budgets stay clear.',
  },
  'recurring-expenses': {
    label: 'Recurring Expenses',
    icon: RefreshIcon,
    description: 'Set up rent, subscriptions and other bills that repeat every month.',
  },
  'gst-calculator': {
    label: 'GST Calculator',
    icon: CalculatorIcon,
    description: 'Add or remove GST at any rate and split CGST, SGST and IGST.',
  },
  'tds-calculator': {
    label: 'TDS Calculator',
    icon: CalculatorIcon,
    description: 'Work out TDS on payments at the applicable section rates.',
  },
  'add-product': {
    label: 'Add Product',
    icon: BoxIcon,
    description: 'Add a product or service with price, GST rate and HSN/SAC code.',
  },
  'product-categories': {
    label: 'Product Categories',
    icon: GridIcon,
    description: 'Organise your products and services into clean groups.',
  },
  'price-lists': {
    label: 'Price Lists',
    icon: IndianRupeeIcon,
    description: 'Create rate lists for different customers and sale types.',
  },
  'sales-report': {
    label: 'Sales Report',
    icon: BarChartIcon,
    description: 'See sales by customer, product and period at a glance.',
  },
  'purchase-report': {
    label: 'Purchase Report',
    icon: LineChartIcon,
    description: 'Review purchases by supplier, category and period.',
  },
  'profit-loss': {
    label: 'Profit & Loss',
    icon: PieChartIcon,
    description: 'Check your income and expenses to see the profit for the period.',
  },
  'cash-flow': {
    label: 'Cash Flow',
    icon: TrendingUpIcon,
    description: 'Follow money coming in and going out of your business.',
  },
  purchases: {
    label: 'Purchases',
    icon: CartIcon,
    description: 'Record supplier bills and purchase orders in one place.',
  },
  payroll: {
    label: 'Payroll',
    icon: HandCoinsIcon,
    description: 'Manage employees, payroll runs, attendance, compliance and recruitment.',
  },
  employees: {
    label: 'Employees',
    icon: UsersIcon,
    description: 'Maintain employee master records with salary and statutory details.',
  },
  departments: {
    label: 'Departments',
    icon: BuildingIcon,
    description: 'Organise your workforce into departments.',
  },
  designations: {
    label: 'Designations',
    icon: IdCardIcon,
    description: 'Define job titles mapped to departments.',
  },
  'work-shifts': {
    label: 'Work Shifts',
    icon: ClockIcon,
    description: 'Set up shift timings, breaks and weekly offs.',
  },
  'shift-requests': {
    label: 'Shift Requests',
    icon: CalendarIcon,
    description: 'Review and approve employee shift change requests.',
  },
  promotions: {
    label: 'Promotions',
    icon: TrendingUpIcon,
    description: 'Track employee promotions and revised designations.',
  },
  transfers: {
    label: 'Transfers',
    icon: SwitchIcon,
    description: 'Record employee transfers across departments and branches.',
  },
  'salary-components': {
    label: 'Salary Components',
    icon: HandCoinsIcon,
    description: 'Define reusable earnings, deductions and employer contributions.',
  },
  'salary-structures': {
    label: 'Salary Structures',
    icon: LayersIcon,
    description: 'Build CTC structures and preview monthly salary breakdowns.',
  },
  'run-payroll': {
    label: 'Run Payroll',
    icon: PlayCircleIcon,
    description: 'Generate salary slips for selected employees and periods.',
  },
  'salary-payments': {
    label: 'Salary Payments & Slips',
    icon: IndianRupeeIcon,
    description: 'Record salary payments and manage generated salary slips.',
  },
  'salary-advances': {
    label: 'Salary Advances',
    icon: BanknoteIcon,
    description: 'Issue salary advances and track recovery.',
  },
  'earnings-details': {
    label: 'Earnings Details',
    icon: ReceiptIcon,
    description: 'Record additional earnings for employees.',
  },
  'statutory-payments': {
    label: 'Statutory Payments',
    icon: LandmarkIcon,
    description: 'Track PF, ESI, PT and TDS dues and challan payments.',
  },
  'pf-esic-returns': {
    label: 'PF & ESIC Returns',
    icon: FileTextIcon,
    description: 'Prepare PF ECR files and ESIC return summaries.',
  },
  'attendance-overview': {
    label: 'Attendance Overview',
    icon: CheckCircleIcon,
    description: 'Review and update daily attendance for every employee.',
  },
  'bulk-attendance': {
    label: 'Bulk Mark Attendance',
    icon: GridIcon,
    description: 'Mark attendance for multiple employees and dates at once.',
  },
  'biometric-devices': {
    label: 'Biometric Devices',
    icon: DatabaseIcon,
    description: 'Register devices and sync attendance logs.',
  },
  'leave-types': {
    label: 'Leave Types',
    icon: TagsIcon,
    description: 'Configure leave categories and annual entitlements.',
  },
  'leave-allocations': {
    label: 'Leave Allocations',
    icon: LayersIcon,
    description: 'Allocate leave balances to employees.',
  },
  'leave-applications': {
    label: 'Leave Applications',
    icon: FileTextIcon,
    description: 'Apply for and approve employee leave requests.',
  },
  holidays: {
    label: 'Holidays',
    icon: CalendarIcon,
    description: 'Maintain the holiday calendar for the year.',
  },
  'principal-employers': {
    label: 'Principal Employers',
    icon: BuildingIcon,
    description: 'Store principal employer details for compliance.',
  },
  'work-orders': {
    label: 'Work Orders',
    icon: FileTextIcon,
    description: 'Maintain work orders linked to principal employers.',
  },
  'workers-comp-policies': {
    label: 'Workers Comp Policies',
    icon: ShieldIcon,
    description: 'Track workers compensation policies and premiums.',
  },
  'tax-forms': {
    label: 'Tax Forms',
    icon: ReceiptIcon,
    description: 'Generate and store employee tax forms.',
  },
  'job-openings': {
    label: 'Job Openings',
    icon: FileTextIcon,
    description: 'Publish and manage open positions.',
  },
  applicants: {
    label: 'Applicants',
    icon: UsersIcon,
    description: 'Maintain candidate profiles and contact details.',
  },
  applications: {
    label: 'Applications',
    icon: LayoutTemplateIcon,
    description: 'Track candidate applications against job openings.',
  },
  'kanban-board': {
    label: 'Kanban Board',
    icon: GridIcon,
    description: 'Move candidates through recruitment stages.',
  },
  'recruitment-stages': {
    label: 'Recruitment Stages',
    icon: WorkflowIcon,
    description: 'Configure the hiring pipeline stages and colours.',
  },
  'schedule-interview': {
    label: 'Schedule Interview',
    icon: CalendarIcon,
    description: 'Schedule interviews for shortlisted candidates.',
  },
  'interview-calendar': {
    label: 'Interview Calendar',
    icon: CalendarIcon,
    description: 'View and manage scheduled interviews.',
  },
  'notification-preferences': {
    label: 'Notification Preferences',
    icon: BellIcon,
    description: 'Choose email and WhatsApp alerts for HR events.',
  },
  'payroll-summary': {
    label: 'Payroll Summary',
    icon: BarChartIcon,
    description: 'Analyse payroll cost, payments and statutory liabilities.',
  },
  'salary-register': {
    label: 'Salary Register',
    icon: FileTextIcon,
    description: 'Employee-wise earnings, deductions and net salary.',
  },
  'attendance-report': {
    label: 'Attendance Report',
    icon: CheckCircleIcon,
    description: 'Attendance status counts and percentages by employee.',
  },
  'leave-report': {
    label: 'Leave Report',
    icon: CalendarIcon,
    description: 'Leave applications, approvals and balances.',
  },
  'statutory-report': {
    label: 'Statutory Report',
    icon: LandmarkIcon,
    description: 'PF, ESI and PT dues alongside recorded payments.',
  },
  'recruitment-report': {
    label: 'Recruitment Report',
    icon: UsersIcon,
    description: 'Hiring pipeline health and interview schedules.',
  },
  'compliance-report': {
    label: 'Compliance Report',
    icon: ShieldIcon,
    description: 'Principal employers, work orders, policies and tax forms.',
  },
  customers: {
    label: 'Customers',
    icon: UsersIcon,
    description: 'Save your customers and see everything you have billed them.',
  },
  expenses: {
    label: 'Expenses',
    icon: BanknoteIcon,
    description: 'Snap a bill and record business expenses without the paperwork.',
  },
  calculator: {
    label: 'Calculator',
    icon: CalculatorIcon,
    description: 'Quick GST and tax calculations for your business.',
  },
  products: {
    label: 'Products',
    icon: BoxIcon,
    description: 'Add products and services with photos or a simple Excel upload.',
  },
  settings: {
    label: 'Settings',
    icon: SettingsIcon,
    description: 'Manage your company profile, GSTIN and workspace preferences.',
  },
  import: {
    label: 'Bring my data',
    icon: DownloadIcon,
    description: 'Import your masters and transactions from Tally or Excel.',
  },
  'bank-accounts': {
    label: 'Bank Accounts',
    icon: LandmarkIcon,
    description: 'Connect your bank accounts and UPI to track balances and payments.',
  },
  journal: {
    label: 'Journal Entries',
    icon: BookOpenIcon,
    description: 'Record manual journal entries and adjustments for your books.',
  },
  payments: {
    label: 'Payments',
    icon: CreditCardIcon,
    description: 'Payments received from customers and paid to suppliers in one place.',
  },
  'opening-balances': {
    label: 'Opening Balances',
    icon: LandmarkIcon,
    description: 'Set your opening cash, bank and party dues before you start billing.',
  },
  team: {
    label: 'Team',
    icon: UsersIcon,
    description: 'Invite your accountant or staff and manage their access.',
  },
  help: {
    label: 'Help',
    icon: HelpCircleIcon,
    description: 'Guides, tutorials and support for your LB workspace.',
  },
}

function currentFinancialYear() {
  const now = new Date()
  const start = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1
  return `${start}-${start + 1}`
}

const FINANCIAL_YEAR = currentFinancialYear()
const FY_START = Number(FINANCIAL_YEAR.slice(0, 4))
const FY_RANGE = `01 Apr ${FY_START} – 31 Mar ${FY_START + 1}`

function getInitials(fullName, email) {
  const words = (fullName || '').trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) {
    return (words[0][0] + words[words.length - 1][0]).toUpperCase()
  }
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (email || 'LB').slice(0, 2).toUpperCase()
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function formatMobile(company) {
  const digits = company.mobileNumber || ''
  if (company.mobileCountryCode === '+91' && digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`
  }
  return `${company.mobileCountryCode} ${digits}`
}

/* ------------------------------------------------------------------ */

function PlaceholderView({ viewId, onBack }) {
  const meta = VIEW_META[viewId] || VIEW_META.help
  const Icon = meta.icon

  return (
    <div className="view">
      <div className="view-head">
        <h1 className="page-title">{meta.label}</h1>
      </div>

      <div className="empty-card">
        <span className="empty-icon">
          <Icon size={30} />
        </span>
        <h2>{meta.label} is on the way</h2>
        <p>{meta.description}</p>
        <button type="button" className="btn-secondary" onClick={onBack}>
          Back to Dashboard
        </button>
      </div>
    </div>
  )
}

function ProfileView({ user, company, onLogout, onBack }) {
  return (
    <div className="view">
      <div className="view-head">
        <h1 className="page-title">Profile</h1>
        <button type="button" className="btn-secondary btn-small" onClick={onBack}>
          Back to Dashboard
        </button>
      </div>

      <div className="profile-grid">
        <section className="panel-card">
          <div className="profile-head">
            <span className="profile-avatar" aria-hidden="true">
              {getInitials(user.fullName, user.email)}
            </span>
            <div>
              <h2>{user.fullName || 'Your account'}</h2>
              <p>{user.email}</p>
            </div>
          </div>
          <ul className="info-list">
            <li>
              <span className="info-icon">
                <MailIcon size={18} />
              </span>
              <div>
                <span className="info-label">Email address</span>
                <span className="info-value">{user.email}</span>
              </div>
            </li>
            <li>
              <span className="info-icon">
                <CalendarIcon size={18} />
              </span>
              <div>
                <span className="info-label">Member since</span>
                <span className="info-value">{formatDate(user.createdAt)}</span>
              </div>
            </li>
            <li>
              <span className="info-icon">
                <CheckCircleIcon size={18} />
              </span>
              <div>
                <span className="info-label">Account status</span>
                <span className="info-value">
                  <span className="status-badge">
                    <span className="status-dot" aria-hidden="true" />
                    Active
                  </span>
                </span>
              </div>
            </li>
          </ul>
        </section>

        <section className="panel-card">
          <h2 className="panel-title">Company</h2>
          <ul className="info-list">
            <li>
              <span className="info-icon">
                <BuildingIcon size={18} />
              </span>
              <div>
                <span className="info-label">Company name</span>
                <span className="info-value">{company.name}</span>
              </div>
            </li>
            <li>
              <span className="info-icon">
                <PhoneIcon size={18} />
              </span>
              <div>
                <span className="info-label">Mobile number</span>
                <span className="info-value">{formatMobile(company)}</span>
              </div>
            </li>
            <li>
              <span className="info-icon">
                <ShieldIcon size={18} />
              </span>
              <div>
                <span className="info-label">GSTIN</span>
                <span className="info-value">{company.gstin || 'Not added'}</span>
              </div>
            </li>
            <li>
              <span className="info-icon">
                <CalendarIcon size={18} />
              </span>
              <div>
                <span className="info-label">Financial year</span>
                <span className="info-value">{FINANCIAL_YEAR}</span>
              </div>
            </li>
          </ul>
          <button type="button" className="btn-secondary btn-logout-wide" onClick={onLogout}>
            <LogOutIcon size={18} />
            Log out
          </button>
        </section>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function CompanyMenu({ onSwitch, onManage }) {
  return (
    <div className="company-menu" role="dialog" aria-label="Financial year and company">
      <p className="company-menu-title">Financial Year</p>

      <button
        type="button"
        className="fy-card"
        onClick={onManage}
        title="Manage financial years"
        aria-label={`Financial year ${FINANCIAL_YEAR}, ${FY_RANGE}, default`}
      >
        <span className="fy-icon" aria-hidden="true">
          <CalendarIcon size={20} />
        </span>
        <span className="fy-text">
          <span className="fy-title">{FINANCIAL_YEAR}</span>
          <span className="fy-range">{FY_RANGE}</span>
        </span>
        <span className="fy-badge">Default</span>
        <span className="fy-check" aria-hidden="true">
          <CheckIcon size={13} />
        </span>
      </button>

      <div className="company-menu-divider" />

      <button type="button" className="menu-item" onClick={onSwitch}>
        <span className="menu-item-icon" aria-hidden="true">
          <SwitchIcon size={20} />
        </span>
        <span className="menu-item-text">
          <span className="menu-item-title">Switch Company</span>
          <span className="menu-item-sub">Change to another company</span>
        </span>
      </button>

      <button type="button" className="menu-item" onClick={onManage}>
        <span className="menu-item-icon" aria-hidden="true">
          <SettingsIcon size={20} />
        </span>
        <span className="menu-item-text">
          <span className="menu-item-title">Manage Financial Years</span>
          <span className="menu-item-sub">Settings &amp; configuration</span>
        </span>
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ */

export default function Dashboard({
  user,
  company,
  companies,
  onSelectCompany,
  onCompanyCreated,
  onCompanyUpdated,
  onLogout,
}) {
  const [activeView, setActiveView] = useState('dashboard')
  const [settingsTarget, setSettingsTarget] = useState(null)
  const [settingsSection, setSettingsSection] = useState('company-profile')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [panelId, setPanelId] = useState(null)
  const [panelSearch, setPanelSearch] = useState('')
  const [purchaseNewSignal, setPurchaseNewSignal] = useState(null)
  const [payrollNewSignal, setPayrollNewSignal] = useState(null)
  const [favIds, setFavIds] = useState(getStoredFavourites)
  const [companyMenuOpen, setCompanyMenuOpen] = useState(false)
  const [calcOpen, setCalcOpen] = useState(false)
  const [themeMenuOpen, setThemeMenuOpen] = useState(false)
  const [theme, setTheme] = useState(getStoredTheme)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [addingCompany, setAddingCompany] = useState(false)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)
  const companyRef = useRef(null)
  const calcRef = useRef(null)
  const themeRef = useRef(null)

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  // Apply the saved preference on mount and whenever it changes.
  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  // When the user picks "System", follow OS light/dark changes live.
  useEffect(() => {
    if (theme !== 'system') return undefined
    return watchSystemTheme(() => applyTheme('system'))
  }, [theme])

  useEffect(() => {
    if (!themeMenuOpen) return undefined

    const handlePointerDown = (event) => {
      if (themeRef.current && !themeRef.current.contains(event.target)) {
        setThemeMenuOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setThemeMenuOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [themeMenuOpen])

  const chooseTheme = (preference) => {
    setStoredTheme(preference)
    setTheme(preference)
    applyTheme(preference)
    setThemeMenuOpen(false)
  }

  const ActiveThemeIcon =
    theme === 'light' ? SunIcon : theme === 'dark' ? MoonIcon : MonitorIcon

  useEffect(() => {
    if (!companyMenuOpen) return undefined

    const handlePointerDown = (event) => {
      if (companyRef.current && !companyRef.current.contains(event.target)) {
        setCompanyMenuOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setCompanyMenuOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [companyMenuOpen])

  useEffect(() => {
    if (!calcOpen) return undefined

    const handlePointerDown = (event) => {
      if (calcRef.current && !calcRef.current.contains(event.target)) {
        setCalcOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setCalcOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [calcOpen])

  // Escape closes the fly-out menu panel.
  useEffect(() => {
    if (!panelId) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setPanelId(null)
        setPanelSearch('')
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [panelId])

  const showToast = (message) => {
    clearTimeout(toastTimer.current)
    setToast(message)
    toastTimer.current = setTimeout(() => setToast(''), 2600)
  }

  const go = (view) => {
    setSettingsTarget(null)
    setActiveView(view)
    setMobileNavOpen(false)
    setCompanyMenuOpen(false)
    setCalcOpen(false)
    setThemeMenuOpen(false)
  }

  const toggleSidebar = () => {
    if (window.matchMedia('(max-width: 900px)').matches) {
      if (mobileNavOpen) {
        setMobileNavOpen(false)
        setPanelId(null)
        setPanelSearch('')
      } else {
        setMobileNavOpen(true)
      }
    } else {
      setCollapsed((value) => !value)
    }
  }

  const togglePanel = (id) => {
    setCompanyMenuOpen(false)
    setCalcOpen(false)
    setThemeMenuOpen(false)
    setPanelSearch('')
    if (window.matchMedia('(max-width: 900px)').matches) {
      setMobileNavOpen(true)
      setPanelId(id)
      return
    }
    setPanelId((current) => (current === id ? null : id))
  }

  const closePanel = () => {
    setPanelId(null)
    setPanelSearch('')
    if (window.matchMedia('(max-width: 900px)').matches) {
      setMobileNavOpen(false)
    }
  }

  const toggleFavourite = (id) => {
    setFavIds((current) => {
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
      storeFavourites(next)
      return next
    })
  }

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      showToast('Fullscreen is not available in this browser')
    }
  }

  const openSwitcher = () => {
    setCompanyMenuOpen(false)
    setMobileNavOpen(false)
    setPanelId(null)
    setPanelSearch('')
    setCalcOpen(false)
    setThemeMenuOpen(false)
    setAddingCompany(false)
    setSwitcherOpen(true)
  }

  const handleManageYears = () => {
    setCompanyMenuOpen(false)
    setSettingsSection('company-profile')
    setSettingsTarget({ section: 'company-profile', tab: 'financial-year', nonce: Date.now() })
    setActiveView('settings')
    setMobileNavOpen(false)
    setCalcOpen(false)
    setThemeMenuOpen(false)
    setPanelId(null)
    setPanelSearch('')
  }

  // Settings sections live in the sidebar fly-out (no second sidebar inside the view).
  const handleSettingsSection = (id) => {
    if (!id) return
    const narrow = window.matchMedia('(max-width: 900px)').matches
    setSettingsSection(id)
    setSettingsTarget({ section: id, nonce: Date.now() })
    setActiveView('settings')
    setCompanyMenuOpen(false)
    setCalcOpen(false)
    setThemeMenuOpen(false)
    window.scrollTo({ top: 0 })
    if (narrow) {
      setMobileNavOpen(false)
      setPanelId(null)
      setPanelSearch('')
    }
  }

  const handleAccessCompany = (nextCompany) => {
    const sameCompany = String(nextCompany.id) === String(company.id)
    onSelectCompany(nextCompany)
    setActiveView('dashboard')
    setSwitcherOpen(false)
    showToast(sameCompany ? `You are already in ${nextCompany.name}` : `Switched to ${nextCompany.name}`)
  }

  const handleCompanyCreated = (created) => {
    setAddingCompany(false)
    setSwitcherOpen(false)
    setActiveView('dashboard')
    onCompanyCreated(created)
    showToast(`${created.name} is ready`)
  }

  const handleMenuItem = (item) => {
    if (item.action === 'calculator') {
      setPanelId(null)
      setPanelSearch('')
      if (window.matchMedia('(max-width: 900px)').matches) setMobileNavOpen(false)
      setCalcOpen(true)
      return
    }
    if (item.action === 'switch-company') {
      openSwitcher()
      return
    }
    if (item.action === 'logout') {
      onLogout()
      return
    }
    if (item.action === 'manage-years') {
      if (window.matchMedia('(max-width: 900px)').matches) closePanel()
      handleManageYears()
      return
    }
    if (item.action === 'contact-support') {
      showToast('Support chat is coming soon')
      return
    }
    if (!item.view) return

    if (item.newDoc) {
      const signal = {
        view: item.view,
        type: item.id,
        nonce: Date.now(),
      }
      if (PAYROLL_VIEWS.includes(item.view)) setPayrollNewSignal(signal)
      else setPurchaseNewSignal(signal)
    }
    if (item.view === 'settings') {
      setSettingsSection('company-profile')
      setSettingsTarget(null)
    }
    go(item.view)
    if (window.matchMedia('(max-width: 900px)').matches) {
      setPanelId(null)
      setPanelSearch('')
    }
  }

  const toastNode = toast ? (
    <div className="toast" role="status">
      {toast}
    </div>
  ) : null

  if (switcherOpen) {
    return (
      <>
        {addingCompany ? (
          <Onboarding
            mode="add"
            user={user}
            onCancel={() => setAddingCompany(false)}
            onComplete={handleCompanyCreated}
            onLogout={onLogout}
          />
        ) : (
          <CompanySwitcher
            companies={companies}
            activeCompanyId={company.id}
            onAccess={handleAccessCompany}
            onCreate={() => setAddingCompany(true)}
            onSignOut={onLogout}
            onBack={() => setSwitcherOpen(false)}
            onToast={showToast}
          />
        )}
        {toastNode}
      </>
    )
  }

  const isDashboard = activeView === 'dashboard'
  const isProfile = activeView === 'profile'
  const isSettings = activeView === 'settings'
  const settingsItemMeta = isSettings
    ? SETTINGS_ITEMS.find((item) => item.id === settingsSection) || SETTINGS_ITEMS[0]
    : null
  const pageLabel = isDashboard
    ? 'Dashboard'
    : isProfile
      ? 'Profile'
      : (VIEW_META[activeView]?.label ?? 'Dashboard')

  const panelDefinition =
    panelId === 'favorites'
      ? {
          title: 'Favourites',
          icon: StarIcon,
          emptyMessage: 'No favourites yet. Tap the star beside any menu item to pin it here.',
          groups: [
            {
              label: 'Pinned items',
              items: favIds.map((id) => FAVOURITE_ITEMS[id]).filter(Boolean),
            },
          ],
        }
      : panelId
        ? NAV_MENUS[panelId] || null
        : null
  const PanelIcon = panelDefinition?.icon
  const isSettingsPanel = panelId === 'settings'
  const panelQuery = panelSearch.trim().toLowerCase()
  const visibleGroups = panelDefinition
    ? panelDefinition.groups
        .map((group) => ({
          ...group,
          items: panelQuery
            ? group.items.filter((item) => item.label.toLowerCase().includes(panelQuery))
            : group.items,
        }))
        .filter((group) => group.items.length > 0)
    : []
  const visibleSettingsGroups = panelQuery
    ? SETTINGS_NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) =>
          `${item.label} ${group.title}`.toLowerCase().includes(panelQuery),
        ),
      })).filter((group) => group.items.length > 0)
    : SETTINGS_NAV_GROUPS
  const scrollGroups = visibleGroups.filter((group) => !group.fixedBottom)
  const fixedGroups = visibleGroups.filter((group) => group.fixedBottom)

  const renderNavButton = (item) => {
    const Icon = item.icon
    const panelOpen = panelId === item.id
    const sectionCurrent =
      panelId === null && Boolean(SECTION_VIEWS[item.id]?.includes(activeView))
    return (
      <button
        key={item.id}
        type="button"
        className={`side-btn${panelOpen ? ' is-active' : ''}${sectionCurrent ? ' is-current' : ''}`}
        onClick={() => togglePanel(item.id)}
        aria-label={item.label}
        aria-expanded={panelOpen}
        aria-controls="dashboard-sub-sidebar"
        aria-current={sectionCurrent ? 'page' : undefined}
        data-tip={item.label}
      >
        <Icon size={22} />
        <span className="side-label">{item.label}</span>
      </button>
    )
  }

  return (
    <div className="dash">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="brand-btn"
            onClick={() => go('dashboard')}
            aria-label="LB — go to dashboard"
          >
            <Logo size={34} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleSidebar}
            aria-label="Toggle navigation"
            title="Toggle navigation"
          >
            <MenuIcon size={22} />
          </button>
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <span className="crumb-muted">Home</span>
            <ChevronRightIcon size={14} />
            {settingsItemMeta ? (
              <>
                <span className="crumb-muted">{pageLabel}</span>
                <ChevronRightIcon size={14} />
                <span className="crumb-current" aria-current="page">
                  {settingsItemMeta.label}
                </span>
              </>
            ) : (
              <span className="crumb-current" aria-current="page">
                {pageLabel}
              </span>
            )}
          </nav>
        </div>

        <div className="topbar-right">
          <div className="theme-wrap" ref={themeRef}>
            <button
              type="button"
              className={`icon-btn theme-trigger${themeMenuOpen ? ' is-open' : ''}`}
              onClick={() => {
                setCompanyMenuOpen(false)
                setCalcOpen(false)
                setThemeMenuOpen((open) => !open)
              }}
              aria-label={`Theme: ${theme}`}
              aria-haspopup="menu"
              aria-expanded={themeMenuOpen}
              title="Appearance: Light / Dark / System"
            >
              <ActiveThemeIcon size={20} />
            </button>

            {themeMenuOpen && (
              <div className="theme-menu" role="menu" aria-label="Theme">
                <p className="theme-menu-title">Appearance</p>
                {THEME_OPTIONS.map((option, index) => {
                  const OptionIcon = option.icon
                  const active = theme === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      className={`theme-option${active ? ' is-active' : ''}`}
                      onClick={() => chooseTheme(option.id)}
                      tabIndex={index === 0 ? 0 : -1}
                    >
                      <span className="theme-option-icon" aria-hidden="true">
                        <OptionIcon size={18} />
                      </span>
                      <span className="theme-option-text">
                        <span className="theme-option-label">{option.label}</span>
                        <span className="theme-option-sub">{option.description}</span>
                      </span>
                      {active && (
                        <span className="theme-option-check" aria-hidden="true">
                          <CheckIcon size={15} />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="company-wrap" ref={companyRef}>
            <button
              type="button"
              className={`company-pill${companyMenuOpen ? ' is-open' : ''}`}
              onClick={() => {
                setCalcOpen(false)
                setThemeMenuOpen(false)
                setCompanyMenuOpen((open) => !open)
              }}
              aria-haspopup="true"
              aria-expanded={companyMenuOpen}
              aria-label={`Company: ${company.name}, financial year ${FINANCIAL_YEAR}`}
            >
              <span className="company-pill-icon">
                <BuildingIcon size={19} />
              </span>
              <span className="company-pill-text">
                <span className="company-pill-name">{company.name}</span>
                <span className="company-pill-fy">
                  <CalendarIcon size={12} />
                  FY {FINANCIAL_YEAR}
                </span>
              </span>
              <ChevronDownIcon size={16} className="company-pill-chevron" />
            </button>

            {companyMenuOpen && <CompanyMenu onSwitch={openSwitcher} onManage={handleManageYears} />}
          </div>

          <div className="calc-wrap" ref={calcRef}>
            <button
              type="button"
              className={`icon-btn calc-trigger${calcOpen ? ' is-active' : ''}`}
              onClick={() => {
                setCompanyMenuOpen(false)
                setThemeMenuOpen(false)
                setCalcOpen((open) => !open)
              }}
              aria-label="Calculator"
              aria-haspopup="dialog"
              aria-expanded={calcOpen}
              title="Calculator"
            >
              <CalculatorIcon size={20} />
            </button>
            {calcOpen && <Calculator open onClose={() => setCalcOpen(false)} />}
          </div>

          <button
            type="button"
            className="icon-btn tb-optional"
            onClick={() => showToast('Quick edit is coming soon')}
            aria-label="Quick edit"
            title="Quick edit"
          >
            <EditIcon size={20} />
          </button>
          <button
            type="button"
            className="icon-btn tb-optional"
            onClick={() => showToast('Search is coming soon')}
            aria-label="Search"
            title="Search"
          >
            <SearchIcon size={20} />
          </button>
          <button
            type="button"
            className="icon-btn tb-optional"
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
            title="Fullscreen"
          >
            <ExpandIcon size={20} />
          </button>
          <button
            type="button"
            className="wallet-btn"
            onClick={() => showToast('Wallet balance: ₹0.00')}
            title="Wallet balance"
          >
            <WalletIcon size={20} />
            <span>₹0.00</span>
          </button>
          <button
            type="button"
            className="icon-btn tb-bell"
            onClick={() => showToast('No new notifications')}
            aria-label="Notifications"
            title="Notifications"
          >
            <BellIcon size={20} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-danger tb-power"
            onClick={onLogout}
            aria-label="Log out"
            title="Log out"
          >
            <PowerIcon size={20} />
          </button>
        </div>
      </header>

      <div className={`dash-body${collapsed ? ' is-collapsed' : ''}`}>
        <aside
          className={`sidebar${mobileNavOpen ? ' is-open' : ''}`}
          id="dashboard-sidebar"
          aria-label="Main navigation"
        >
          <div className="sidebar-top">
            <span className="sidebar-top-title">Menu</span>
            <button
              type="button"
              className="sidebar-close"
              onClick={() => {
                setMobileNavOpen(false)
                setPanelId(null)
                setPanelSearch('')
              }}
              aria-label="Close navigation"
            >
              <XIcon size={20} />
            </button>
          </div>
          <div className="sidebar-group">{NAV_MAIN.map(renderNavButton)}</div>
          <div className="sidebar-group sidebar-bottom">{NAV_BOTTOM.map(renderNavButton)}</div>
        </aside>

        {panelDefinition && (
          <aside
            className="sub-sidebar"
            id="dashboard-sub-sidebar"
            aria-label={`${panelDefinition.title} menu`}
          >
            <div className="sub-head">
              <span className="sub-head-icon" aria-hidden="true">
                <PanelIcon size={20} />
              </span>
              <div className="sub-title-wrap">
                <h2 className="sub-title">{panelDefinition.title}</h2>
                {isSettingsPanel && (
                  <span className="sub-kicker">Company Settings · {SETTINGS_ITEMS.length} sections</span>
                )}
              </div>
              <button
                type="button"
                className="sub-close"
                onClick={closePanel}
                aria-label={`Close ${panelDefinition.title} menu`}
                title="Close menu"
              >
                <XIcon size={19} />
              </button>
            </div>

            <div className="sub-search">
              <SearchIcon size={16} />
              <input
                type="text"
                value={panelSearch}
                onChange={(event) => setPanelSearch(event.target.value)}
                placeholder={isSettingsPanel ? 'Search settings...' : 'Search menu...'}
                aria-label={
                  isSettingsPanel
                    ? 'Search settings'
                    : `Search ${panelDefinition.title} menu`
                }
              />
              {panelSearch && (
                <button
                  type="button"
                  className="sub-search-clear"
                  onClick={() => setPanelSearch('')}
                  aria-label="Clear search"
                >
                  <XIcon size={14} />
                </button>
              )}
            </div>

            <div className="sub-body">
              {isSettingsPanel ? (
                visibleSettingsGroups.length === 0 ? (
                  <p className="sub-empty">No settings match “{panelSearch.trim()}”.</p>
                ) : (
                  visibleSettingsGroups.map((group) => (
                    <div className="sub-group" key={group.id}>
                      <p className="sub-group-label">{group.title}</p>
                      <ul className="sub-list">
                        {group.items.map((item) => {
                          const active = activeView === 'settings' && settingsSection === item.id
                          const SectionIcon = item.icon
                          return (
                            <li
                              key={item.id}
                              className={`sub-item-row${active ? ' is-active' : ''}`}
                            >
                              <button
                                type="button"
                                className={`sub-item is-settings${active ? ' is-active' : ''}`}
                                onClick={() => handleSettingsSection(item.id)}
                                aria-current={active ? 'page' : undefined}
                                data-section={item.id}
                                title={item.label}
                              >
                                <SectionIcon size={17} />
                                <span className="sub-item-label">{item.label}</span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  ))
                )
              ) : visibleGroups.length === 0 ? (
                <p className="sub-empty">
                  {panelDefinition.emptyMessage && !panelQuery
                    ? panelDefinition.emptyMessage
                    : `No menu items match “${panelSearch.trim()}”.`}
                </p>
              ) : (
                scrollGroups.map((group) => (
                  <div className="sub-group" key={group.label}>
                    <p className="sub-group-label">{group.label}</p>
                    <ul className="sub-list">
                      {group.items.map((item) => {
                        const ItemIcon = item.icon
                        const active =
                          !item.quick && !item.action && activeView === item.view
                        const starred = Boolean(item.favorite && favIds.includes(item.id))
                        return (
                          <li
                            key={item.id}
                            className={`sub-item-row${active ? ' is-active' : ''}`}
                          >
                            <button
                              type="button"
                              className={`sub-item${active ? ' is-active' : ''}${item.quick ? ' is-quick' : ''}`}
                              onClick={() => handleMenuItem(item)}
                              aria-current={active ? 'page' : undefined}
                            >
                              <ItemIcon size={17} />
                              <span className="sub-item-label">{item.label}</span>
                            </button>
                            {item.favorite && (
                              <button
                                type="button"
                                className={`sub-star${starred ? ' is-on' : ''}`}
                                onClick={() => toggleFavourite(item.id)}
                                aria-label={
                                  starred
                                    ? `Remove ${item.label} from favourites`
                                    : `Add ${item.label} to favourites`
                                }
                                aria-pressed={starred}
                                title={starred ? 'Remove from favourites' : 'Add to favourites'}
                              >
                                <StarIcon size={15} fill={starred ? 'currentColor' : 'none'} />
                              </button>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))
              )}
            </div>

            {!isSettingsPanel && fixedGroups.length > 0 && (
              <div className="sub-fixed">
                {fixedGroups.map((group) => (
                  <div className="sub-fixed-group" key={group.label}>
                    <p className="sub-group-label">{group.label}</p>
                    <ul className="sub-list">
                      {group.items.map((item) => {
                        const ItemIcon = item.icon
                        return (
                          <li key={item.id} className="sub-item-row">
                            <button
                              type="button"
                              className="sub-item is-quick"
                              onClick={() => handleMenuItem(item)}
                              data-quick={item.id}
                            >
                              <ItemIcon size={17} />
                              <span className="sub-item-label">{item.label}</span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}

        <button
          type="button"
          className={`sidebar-backdrop${mobileNavOpen ? ' is-visible' : ''}`}
          onClick={() => {
            setMobileNavOpen(false)
            setPanelId(null)
            setPanelSearch('')
          }}
          aria-label="Close navigation"
          tabIndex={mobileNavOpen ? 0 : -1}
        />

        <main className="dash-content">
          {isDashboard && (
            <DashboardOverview
              company={company}
              user={user}
              onNavigate={go}
              onToast={showToast}
            />
          )}
          {isProfile && (
            <ProfileView
              user={user}
              company={company}
              onLogout={onLogout}
              onBack={() => go('dashboard')}
            />
          )}
          {activeView === 'settings' && (
            <SettingsModule
              key={company.id}
              company={company}
              user={user}
              toast={showToast}
              target={settingsTarget}
              section={settingsSection}
              onSectionChange={setSettingsSection}
              onCompanyUpdated={onCompanyUpdated}
            />
          )}
          {PURCHASE_VIEWS.includes(activeView) && (
            <PurchaseModule
              key={company.id}
              viewId={activeView}
              toast={showToast}
              onNavigate={go}
              user={user}
              newSignal={purchaseNewSignal}
            />
          )}
          {PAYROLL_VIEWS.includes(activeView) && (
            <PayrollModule
              key={company.id}
              viewId={activeView}
              toast={showToast}
              onNavigate={go}
              user={user}
              newSignal={payrollNewSignal}
            />
          )}
          {PRODUCTS_VIEWS.includes(activeView) && (
            <ProductsModule
              key={company.id}
              viewId={activeView}
              onNavigate={go}
              onOpenInventorySettings={() => {
                setSettingsSection('inventory-settings')
                setSettingsTarget({ section: 'inventory-settings', nonce: Date.now() })
                go('settings')
              }}
              toast={showToast}
            />
          )}
          {!isDashboard &&
            !isProfile &&
            activeView !== 'settings' &&
            !PRODUCTS_VIEWS.includes(activeView) &&
            !PURCHASE_VIEWS.includes(activeView) &&
            !PAYROLL_VIEWS.includes(activeView) && (
              <PlaceholderView viewId={activeView} onBack={() => go('dashboard')} />
            )}
        </main>
      </div>

      {toastNode}
    </div>
  )
}
