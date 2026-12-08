// ====================================================================
// أنواع البيانات لنظام إدارة معرض السيارات (ERP Tamma)
// ====================================================================

export type VehicleStatus = 'available' | 'reserved' | 'sold' | 'under_process';

export type FuelType = 'petrol' | 'diesel' | 'hybrid' | 'electric' | 'lpg' | 'other';

export type TransmissionType = 'manual' | 'automatic';

export type IdentifierType = 'vin' | 'engine_number' | 'registration_number' | 'customs_number' | 'other';

export type PaymentMethod = 'cash' | 'bank_transfer' | 'cheque' | 'other';

export type PaymentStatus = 'unpaid' | 'partial' | 'paid';

export type UserRole = 'admin' | 'staff';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface Customer {
  id: string;
  full_name: string;
  phone: string;
  secondary_phone?: string | null;
  address?: string | null;
  identity_number?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  // Computed / Relations
  purchases_count?: number;
  total_spent?: number;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  business_registration_number?: string | null;
  contact_person?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  // Computed / Relations
  vehicles_count?: number;
}

export interface VehicleIdentifier {
  id: string;
  vehicle_id: string;
  identifier_type: IdentifierType;
  custom_type_name?: string | null;
  identifier_value: string;
  created_at: string;
}

export interface VehicleImage {
  id: string;
  vehicle_id: string;
  storage_path: string;
  is_primary: boolean;
  created_at: string;
}

export interface VehicleReservation {
  id: string;
  vehicle_id: string;
  customer_id: string;
  deposit_amount: number;
  reserved_at: string;
  expires_at?: string | null;
  notes?: string | null;
  status: 'active' | 'converted' | 'cancelled';
  customer?: Customer | null;
}

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  trim?: string | null;
  manufacture_year?: number | null;
  color?: string | null;
  fuel_type?: FuelType | null;
  transmission?: TransmissionType | null;
  mileage?: number | null;
  condition_notes?: string | null;
  status: VehicleStatus;
  supplier_id?: string | null;
  owner_phone?: string | null;
  purchase_date?: string | null;
  purchase_price?: number | null;
  selling_price?: number | null;
  extra_costs: number;
  description?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;

  // Joined Relations
  supplier?: Supplier | null;
  identifiers?: VehicleIdentifier[];
  images?: VehicleImage[];
  sale?: Sale | null;
  reservation?: VehicleReservation | null;
}

export interface Sale {
  id: string;
  reference_number: string;
  vehicle_id: string;
  customer_id: string;
  sale_date: string;
  sale_price: number;
  discount: number;
  payment_method?: PaymentMethod | null;
  payment_status: PaymentStatus;
  notes?: string | null;
  created_by?: string | null;
  created_at: string;

  // Joined Relations
  vehicle?: Vehicle | null;
  customer?: Customer | null;
  creator?: Profile | null;
}

export interface ActivityLog {
  id: string;
  actor_id?: string | null;
  entity_type: string;
  entity_id?: string | null;
  action: string;
  summary: string;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  actor?: Profile | null;
}

export interface ShowroomSettings {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  commercial_register?: string | null;
  tax_number?: string | null;
  logo_url?: string | null;
  currency: string;
  delivery_terms?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  availableVehiclesCount: number;
  reservedVehiclesCount: number;
  soldVehiclesCount: number;
  customersCount: number;
  suppliersCount: number;
  totalInventoryPurchaseValue: number;
  recentSales: Sale[];
  recentVehicles: Vehicle[];
}

// ----------------------------------------------------
// عقود كراء وتأجير السيارات
// ----------------------------------------------------
export type RentalStatus = 'active' | 'completed' | 'cancelled';

export interface RentalContract {
  id: string;
  contract_number: string;
  vehicle_id: string;
  customer_id: string;
  start_date: string;
  end_date: string;
  daily_rate: number;
  total_days: number;
  total_amount: number;
  deposit_amount: number; // مبلغ الضمان / الكفالة (Caution)
  driver_license_number?: string | null;
  driver_license_issue_date?: string | null;
  start_mileage?: number | null;
  end_mileage?: number | null;
  status: RentalStatus;
  notes?: string | null;
  created_at: string;
  updated_at: string;

  // العلاقات
  vehicle?: Vehicle | null;
  customer?: Customer | null;
}

// ----------------------------------------------------
// عمليات تبادل واستبدال السيارات (Échange)
// ----------------------------------------------------
export type TradeInPayer = 'customer' | 'showroom' | 'even';

export interface TradeIn {
  id: string;
  reference_number: string;
  customer_id: string;
  showroom_vehicle_id: string;
  incoming_brand: string;
  incoming_model: string;
  incoming_year?: number | null;
  incoming_vin?: string | null;
  incoming_registration_number?: string | null;
  incoming_mileage?: number | null;
  incoming_estimated_value: number;
  showroom_vehicle_price: number;
  difference_amount: number; // الفارق المالي (Soulte)
  payer: TradeInPayer;
  payment_status: 'paid' | 'unpaid' | 'partial';
  notes?: string | null;
  trade_date: string;
  created_at: string;

  // العلاقات
  showroom_vehicle?: Vehicle | null;
  customer?: Customer | null;
}

// ----------------------------------------------------
// دفعات التقسيط وسندات القبض (Installments & Payments)
// ----------------------------------------------------
export interface PaymentRecord {
  id: string;
  sale_id: string;
  customer_id: string;
  amount: number;
  payment_date: string;
  payment_method: PaymentMethod;
  receipt_number: string;
  notes?: string | null;
  created_at: string;

  sale?: Sale | null;
  customer?: Customer | null;
}

// ----------------------------------------------------
// مصاريف تجهيز وصيانة السيارات (Vehicle Expenses)
// ----------------------------------------------------
export type ExpenseCategory =
  | 'mechanical'
  | 'body_paint'
  | 'spare_parts'
  | 'detailing'
  | 'inspection_fees'
  | 'transport'
  | 'other';

export interface VehicleExpense {
  id: string;
  vehicle_id: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  expense_date: string;
  provider_name?: string | null;
  notes?: string | null;
  created_at: string;

  vehicle?: Vehicle | null;
}

// ----------------------------------------------------
// دفتر المديونين (لكريدي - Debtors / Credit Ledger)
// ----------------------------------------------------
export interface DebtorPaymentEntry {
  id: string;
  amount: number;
  payment_date: string;
  payment_method: PaymentMethod;
  notes?: string | null;
}

export interface DebtorRecord {
  id: string;
  reference_number: string;
  debtor_name: string;
  debtor_phone: string;
  customer_id?: string | null;
  reason: string;
  vehicle_info?: string | null;
  total_amount: number;
  paid_amount: number;
  debt_date: string;
  due_date?: string | null;
  status: 'unpaid' | 'partial' | 'paid';
  notes?: string | null;
  payment_history: DebtorPaymentEntry[];
  created_at: string;
  updated_at: string;
}

// ----------------------------------------------------
// مصاريف المعرض العامة (Showroom Operational Expenses)
// ----------------------------------------------------
export type ShowroomExpenseCategory =
  | 'electricity_gas'
  | 'water'
  | 'rent'
  | 'internet_phone'
  | 'hospitality'
  | 'cleaning_office'
  | 'taxes_fees'
  | 'marketing'
  | 'other';

export interface ShowroomExpense {
  id: string;
  reference_number: string;
  category: ShowroomExpenseCategory;
  title: string;
  amount: number;
  expense_date: string;
  payment_method: PaymentMethod;
  beneficiary?: string | null;
  notes?: string | null;
  created_at: string;
}

// ----------------------------------------------------
// العمال، السلاك، مصاريفهم، وعمولات البيع (Workers & Payroll)
// ----------------------------------------------------
export interface Worker {
  id: string;
  full_name: string;
  phone: string;
  role_title: string;
  monthly_salary: number;
  hire_date: string;
  status: 'active' | 'inactive';
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export type WorkerTransactionType = 'salary' | 'expense' | 'commission' | 'bonus';

export interface WorkerTransaction {
  id: string;
  reference_number: string;
  worker_id: string;
  transaction_type: WorkerTransactionType;
  amount: number;
  transaction_date: string;
  payment_method: PaymentMethod;
  vehicle_id?: string | null;
  vehicle_title?: string | null;
  description: string;
  notes?: string | null;
  created_at: string;

  worker?: Worker | null;
}

// ----------------------------------------------------
// الإيرادات والمداخيل المتنوعة والعشوائية (Revenues)
// ----------------------------------------------------
export type RevenueCategory =
  | 'random_misc'
  | 'brokerage_commission'
  | 'sale_extra'
  | 'documents_service'
  | 'inspection_service'
  | 'accessories_parts';

export interface RevenueRecord {
  id: string;
  reference_number: string;
  category: RevenueCategory;
  title: string;
  amount: number;
  revenue_date: string;
  payment_method: PaymentMethod;
  payer_name?: string | null;
  sale_id?: string | null;
  vehicle_id?: string | null;
  notes?: string | null;
  created_at: string;

  sale?: Sale | null;
  vehicle?: Vehicle | null;
}

// ----------------------------------------------------
// الخسائر والتكاليف الاستثنائية (Losses)
// ----------------------------------------------------
export type LossCategory =
  | 'sale_loss'
  | 'vehicle_damage'
  | 'hidden_defect'
  | 'price_drop'
  | 'penalty_fine'
  | 'unrecoverable_debt'
  | 'other_loss';

export interface LossRecord {
  id: string;
  reference_number: string;
  category: LossCategory;
  title: string;
  amount: number;
  loss_date: string;
  payment_method: PaymentMethod;
  sale_id?: string | null;
  vehicle_id?: string | null;
  notes?: string | null;
  created_at: string;

  sale?: Sale | null;
  vehicle?: Vehicle | null;
}

// ----------------------------------------------------
// المتجر الإلكتروني والتخصيص وطلبات الزبائن (Online Store)
// ----------------------------------------------------
export type StoreThemePreset =
  | 'royal_blue'
  | 'emerald_pro'
  | 'luxury_gold'
  | 'sport_red'
  | 'classic_navy';

export type StorePriceDisplayMode = 'millions' | 'dzd' | 'both' | 'hidden';

export interface OnlineStoreConfig {
  id: string;
  is_active: boolean;
  store_name: string;
  tagline: string;
  hero_title: string;
  hero_subtitle: string;
  theme_preset: StoreThemePreset;
  dark_mode: boolean;
  price_display: StorePriceDisplayMode;
  show_sold_vehicles: boolean;
  show_reserved_vehicles: boolean;
  show_trade_in_form: boolean;
  show_services_section: boolean;
  whatsapp_number: string;
  phone: string;
  address: string;
  working_hours: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  maps_url: string;
  about_text: string;
  announcement_banner: string;
  hidden_vehicle_ids: string[];
  featured_vehicle_ids: string[];
  // البطاقة الإعلانية المنبثقة للعروض (اختيارية)
  promo_popup_enabled: boolean;
  promo_popup_badge: string;
  promo_popup_title: string;
  promo_popup_description: string;
  promo_popup_image_url: string;
  promo_popup_button_text: string;
  promo_popup_button_action: 'whatsapp' | 'catalog' | 'trade_in' | 'custom_link';
  promo_popup_custom_url: string;
  promo_popup_delay_seconds: number;
  updated_at: string;
}

export type StoreInquiryType = 'vehicle_inquiry' | 'booking' | 'trade_in' | 'general';

export interface StoreInquiry {
  id: string;
  inquiry_type: StoreInquiryType;
  customer_name: string;
  customer_phone: string;
  vehicle_id?: string | null;
  vehicle_title?: string | null;
  trade_in_car_info?: string | null;
  message: string;
  status: 'new' | 'contacted' | 'closed';
  created_at: string;
}

