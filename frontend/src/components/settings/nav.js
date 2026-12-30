// Shared Settings navigation — rendered in the dashboard sidebar fly-out
// (Settings icon) so the module never shows a second sidebar of its own.
// Every section carries its own fitting icon instead of a letter badge.

import {
  BanknoteIcon,
  BellIcon,
  BellRingIcon,
  BotIcon,
  BoxIcon,
  BuildingIcon,
  CoinsIcon,
  CreditCardIcon,
  FileTextIcon,
  GridIcon,
  HandCoinsIcon,
  HistoryIcon,
  IdCardIcon,
  KeyIcon,
  LanguagesIcon,
  LayersIcon,
  LayoutTemplateIcon,
  MailIcon,
  MapPinIcon,
  PackageIcon,
  PercentIcon,
  PlugIcon,
  PrinterIcon,
  ReceiptIcon,
  ShieldIcon,
  SmartphoneIcon,
  SparklesIcon,
  TagIcon,
  TagsIcon,
  UsersIcon,
  WalletIcon,
  WorkflowIcon,
  WrenchIcon,
} from '../icons.jsx'

export const SETTINGS_NAV_GROUPS = [
  {
    id: 'company',
    title: 'I. Company',
    items: [
      { id: 'company-profile', icon: BuildingIcon, label: 'Company Profile' },
      { id: 'currency-settings', icon: CoinsIcon, label: 'Currency Settings' },
      { id: 'payroll', icon: HandCoinsIcon, label: 'Payroll – PF & ESI' },
      { id: 'payment-terms', icon: FileTextIcon, label: 'Payment and Delivery Terms' },
      { id: 'troubleshoot', icon: WrenchIcon, label: 'Troubleshoot' },
      { id: 'users-roles', icon: UsersIcon, label: 'Users & Roles' },
      { id: 'roles-permissions', icon: ShieldIcon, label: 'Roles and Permissions' },
      { id: 'modules', icon: GridIcon, label: 'Modules' },
      { id: 'terminology', icon: LanguagesIcon, label: 'Terminology' },
      { id: 'service-locations', icon: MapPinIcon, label: 'Service Locations' },
      { id: 'change-history', icon: HistoryIcon, label: 'Change History' },
      { id: 'ai-drafts', icon: SparklesIcon, label: 'AI Drafts' },
    ],
  },
  {
    id: 'customization',
    title: 'II. Customization',
    items: [
      { id: 'tags', icon: TagIcon, label: 'Tags' },
      { id: 'custom-tags', icon: TagsIcon, label: 'Custom Tags' },
      { id: 'employee-settings', icon: IdCardIcon, label: 'Employee Settings' },
      { id: 'tax-settings', icon: PercentIcon, label: 'Tax Settings' },
      { id: 'payment-modes', icon: WalletIcon, label: 'Payment Modes' },
      { id: 'charge-types', icon: BanknoteIcon, label: 'Charge Types' },
      { id: 'payment-reminders', icon: BellRingIcon, label: 'Payment Reminders' },
      { id: 'reminders', icon: BellIcon, label: 'Reminders' },
      { id: 'tracking-category', icon: LayersIcon, label: 'Tracking Category' },
      { id: 'invoice-settings', icon: ReceiptIcon, label: 'Invoice Settings' },
      { id: 'inventory-settings', icon: BoxIcon, label: 'Inventory Settings' },
      { id: 'product-settings', icon: PackageIcon, label: 'Product Settings' },
      { id: 'email-config', icon: MailIcon, label: 'Email Configuration' },
      { id: 'workflow-rules', icon: WorkflowIcon, label: 'Workflow Rules' },
    ],
  },
  {
    id: 'print',
    title: 'III. Print',
    items: [
      { id: 'print-configurations', icon: PrinterIcon, label: 'Print Configurations' },
      { id: 'print-templates', icon: LayoutTemplateIcon, label: 'Print Templates' },
    ],
  },
  {
    id: 'integrations',
    title: 'Integrations',
    items: [
      { id: 'integrations', icon: PlugIcon, label: 'Third Party Integrations' },
      { id: 'api-keys', icon: KeyIcon, label: 'API Keys' },
      { id: 'laabam-agent', icon: BotIcon, label: 'Laabam Agent' },
      { id: 'connected-devices', icon: SmartphoneIcon, label: 'Connected Devices' },
      { id: 'payment-gateways', icon: CreditCardIcon, label: 'Payment Gateways' },
    ],
  },
]

export const SETTINGS_ITEMS = SETTINGS_NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ ...item, group: group.id })),
)
