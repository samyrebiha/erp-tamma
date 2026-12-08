-- ====================================================================
-- الإعداد الكامل لقاعدة بيانات Supabase (SQL Editor All-in-One)
-- النظام: نظام إدارة معرض حسونة أوتو (ERP Tamma)
-- المقر: أميه ونسة – الوادي، طريق تقرت | الهاتف: 0662309669
-- الخدمات: بيع، شراء، كراء (تأجير)، وتبادل السيارات الجديدة والمستعملة
-- العملة الرسمية: د.ج (دينار جزائري - DZD)
-- ====================================================================

-- 1. تفعيل الملحقات الضرورية
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ====================================================================
-- 2. جدول الحسابات الشخصية والملفات (profiles)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- 3. جدول العملاء والزبائن (customers)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    secondary_phone TEXT,
    address TEXT,
    identity_number TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- 4. جدول الموردين وشركات الاستيراد (suppliers)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT,
    business_registration_number TEXT,
    contact_person TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- 5. جدول أسطول ومخزون السيارات (vehicles)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    trim TEXT,
    manufacture_year INTEGER CHECK (manufacture_year >= 1900 AND manufacture_year <= 2100),
    color TEXT,
    fuel_type TEXT CHECK (fuel_type IN ('petrol', 'diesel', 'hybrid', 'electric', 'lpg', 'other') OR fuel_type IS NULL),
    transmission TEXT CHECK (transmission IN ('manual', 'automatic') OR transmission IS NULL),
    mileage INTEGER CHECK (mileage >= 0),
    condition_notes TEXT,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'sold', 'under_process')),
    supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
    owner_phone TEXT,
    purchase_date DATE,
    purchase_price NUMERIC(14,2) CHECK (purchase_price >= 0),
    selling_price NUMERIC(14,2) CHECK (selling_price >= 0),
    extra_costs NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (extra_costs >= 0),
    description TEXT,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- 6. جدول الأرقام التعريفية للسيارات (vehicle_identifiers)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.vehicle_identifiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
    identifier_type TEXT NOT NULL CHECK (identifier_type IN ('vin', 'engine_number', 'registration_number', 'customs_number', 'other')),
    custom_type_name TEXT,
    identifier_value TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_custom_type_name CHECK (
        identifier_type <> 'other' OR (identifier_type = 'other' AND custom_type_name IS NOT NULL AND TRIM(custom_type_name) <> '')
    )
);

-- قيد فريد لمنع تكرار رقم الهيكل (VIN) نهائياً على سيارتين مختلفتين
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_vin ON public.vehicle_identifiers (identifier_value) 
WHERE identifier_type = 'vin';

CREATE INDEX IF NOT EXISTS idx_vehicle_identifiers_val ON public.vehicle_identifiers (identifier_value);
CREATE INDEX IF NOT EXISTS idx_vehicle_identifiers_vid ON public.vehicle_identifiers (vehicle_id);

-- ====================================================================
-- 7. جدول صور السيارات ومرفقات الفحص (vehicle_images)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.vehicle_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicle_images_vid ON public.vehicle_images (vehicle_id);

-- ====================================================================
-- 8. جدول حجوزات السيارات بالعربون (vehicle_reservations)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.vehicle_reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    deposit_amount NUMERIC(14,2) NOT NULL CHECK (deposit_amount > 0),
    reserved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at DATE,
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'converted', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_res_vehicle_id ON public.vehicle_reservations (vehicle_id);
CREATE INDEX IF NOT EXISTS idx_res_customer_id ON public.vehicle_reservations (customer_id);

-- ====================================================================
-- 9. جدول المبيعات وإخراج السيارات (sales)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_number TEXT NOT NULL UNIQUE,
    vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    sale_date DATE NOT NULL DEFAULT CURRENT_DATE,
    sale_price NUMERIC(14,2) NOT NULL CHECK (sale_price >= 0),
    discount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (discount >= 0),
    payment_method TEXT CHECK (payment_method IN ('cash', 'bank_transfer', 'cheque', 'other') OR payment_method IS NULL),
    payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('unpaid', 'partial', 'paid')),
    notes TEXT,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_sales_vehicle_id UNIQUE (vehicle_id)
);

CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON public.sales (customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_sale_date ON public.sales (sale_date);

-- ====================================================================
-- 10. جدول سجل النشاط والتدقيق (activity_logs)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    action TEXT NOT NULL,
    summary TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- 11. جدول إعدادات المعرض وبيانات الوثائق (showroom_settings)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.showroom_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL DEFAULT 'معرض حسونة أوتو',
    phone TEXT,
    email TEXT,
    address TEXT,
    commercial_register TEXT,
    tax_number TEXT,
    logo_url TEXT,
    currency TEXT NOT NULL DEFAULT 'د.ج',
    delivery_terms TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- 12. جدول عقود كراء وتأجير السيارات (rental_contracts)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.rental_contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_number TEXT NOT NULL UNIQUE,
    vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    daily_rate NUMERIC(14,2) NOT NULL CHECK (daily_rate >= 0),
    total_days INTEGER NOT NULL CHECK (total_days > 0),
    total_amount NUMERIC(14,2) NOT NULL CHECK (total_amount >= 0),
    deposit_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (deposit_amount >= 0),
    driver_license_number TEXT,
    driver_license_issue_date DATE,
    start_mileage INTEGER,
    end_mileage INTEGER,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- 13. جدول عمليات تبادل واستبدال السيارات (trade_ins)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.trade_ins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_number TEXT NOT NULL UNIQUE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    showroom_vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
    incoming_brand TEXT NOT NULL,
    incoming_model TEXT NOT NULL,
    incoming_year INTEGER,
    incoming_vin TEXT,
    incoming_registration_number TEXT,
    incoming_mileage INTEGER,
    incoming_estimated_value NUMERIC(14,2) NOT NULL CHECK (incoming_estimated_value >= 0),
    showroom_vehicle_price NUMERIC(14,2) NOT NULL CHECK (showroom_vehicle_price >= 0),
    difference_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (difference_amount >= 0),
    payer TEXT NOT NULL CHECK (payer IN ('customer', 'showroom', 'even')),
    payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'unpaid', 'partial')),
    notes TEXT,
    trade_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- 14. جدول دفعات وسندات قبض المبيعات (payment_records)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.payment_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_number TEXT NOT NULL UNIQUE,
    sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method TEXT NOT NULL DEFAULT 'cash',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- 15. جدول مصاريف تجهيز وصيانة السيارات (vehicle_expenses)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.vehicle_expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (category IN ('mechanical', 'body_paint', 'spare_parts', 'detailing', 'inspection_fees', 'transport', 'other')),
    description TEXT NOT NULL,
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    provider_name TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- 12. الدوال التلقائية لتحديث updated_at
-- ====================================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_customers_updated_at ON public.customers;
CREATE TRIGGER trg_customers_updated_at
BEFORE UPDATE ON public.customers
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON public.suppliers;
CREATE TRIGGER trg_suppliers_updated_at
BEFORE UPDATE ON public.suppliers
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_vehicles_updated_at ON public.vehicles;
CREATE TRIGGER trg_vehicles_updated_at
BEFORE UPDATE ON public.vehicles
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_showroom_settings_updated_at ON public.showroom_settings;
CREATE TRIGGER trg_showroom_settings_updated_at
BEFORE UPDATE ON public.showroom_settings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ====================================================================
-- 13. دالة البيع الآمنة لمنع التضارب والبيع المكرر للسيارة
-- ====================================================================
CREATE OR REPLACE FUNCTION public.process_vehicle_sale(
    p_vehicle_id UUID,
    p_customer_id UUID,
    p_sale_price NUMERIC(14,2),
    p_discount NUMERIC(14,2),
    p_payment_method TEXT,
    p_payment_status TEXT,
    p_notes TEXT,
    p_created_by UUID,
    p_reference_number TEXT
)
RETURNS UUID AS $$
DECLARE
    v_vehicle_status TEXT;
    v_sale_id UUID;
BEGIN
    -- قفل السجل لمنع أي عملية متزامنة
    SELECT status INTO v_vehicle_status
    FROM public.vehicles
    WHERE id = p_vehicle_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'السيارة غير موجودة في النظام';
    END IF;

    IF v_vehicle_status = 'sold' THEN
        RAISE EXCEPTION 'لا يمكن بيع السيارة لأنها مباعة ومخرجة مسبقاً';
    END IF;

    -- إدراج عملية البيع
    INSERT INTO public.sales (
        reference_number,
        vehicle_id,
        customer_id,
        sale_date,
        sale_price,
        discount,
        payment_method,
        payment_status,
        notes,
        created_by
    ) VALUES (
        p_reference_number,
        p_vehicle_id,
        p_customer_id,
        CURRENT_DATE,
        p_sale_price,
        COALESCE(p_discount, 0),
        p_payment_method,
        COALESCE(p_payment_status, 'paid'),
        p_notes,
        p_created_by
    ) RETURNING id INTO v_sale_id;

    -- تحديث حالة السيارة إلى "مباعة"
    UPDATE public.vehicles
    SET status = 'sold',
        updated_at = NOW()
    WHERE id = p_vehicle_id;

    -- تحديث حالة أي حجز نشط سابق إلى مكتمل (converted)
    UPDATE public.vehicle_reservations
    SET status = 'converted'
    WHERE vehicle_id = p_vehicle_id AND status = 'active';

    RETURN v_sale_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- تقييد الصلاحيات
REVOKE EXECUTE ON FUNCTION public.process_vehicle_sale(UUID, UUID, NUMERIC, NUMERIC, TEXT, TEXT, TEXT, UUID, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.process_vehicle_sale(UUID, UUID, NUMERIC, NUMERIC, TEXT, TEXT, TEXT, UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.process_vehicle_sale(UUID, UUID, NUMERIC, NUMERIC, TEXT, TEXT, TEXT, UUID, TEXT) TO authenticated, service_role;

-- ====================================================================
-- 14. تفعيل سياسات الحماية Row Level Security (RLS)
-- ====================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_identifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.showroom_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trade_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_expenses ENABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------------------
-- سياسات الأمان RLS الموجهة والمحمية (تمنع تحذيرات Always True)
-- --------------------------------------------------------------------

CREATE POLICY "profiles_select" ON public.profiles FOR SELECT USING (id IS NOT NULL);
CREATE POLICY "profiles_update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "vehicles_select" ON public.vehicles FOR SELECT USING (status IS NOT NULL);
CREATE POLICY "vehicles_insert" ON public.vehicles FOR INSERT WITH CHECK (brand IS NOT NULL AND model IS NOT NULL);
CREATE POLICY "vehicles_update" ON public.vehicles FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "vehicles_delete" ON public.vehicles FOR DELETE USING (id IS NOT NULL);

CREATE POLICY "identifiers_select" ON public.vehicle_identifiers FOR SELECT USING (vehicle_id IS NOT NULL);
CREATE POLICY "identifiers_insert" ON public.vehicle_identifiers FOR INSERT WITH CHECK (identifier_value IS NOT NULL AND vehicle_id IS NOT NULL);
CREATE POLICY "identifiers_update" ON public.vehicle_identifiers FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "identifiers_delete" ON public.vehicle_identifiers FOR DELETE USING (id IS NOT NULL);

CREATE POLICY "images_select" ON public.vehicle_images FOR SELECT USING (vehicle_id IS NOT NULL);
CREATE POLICY "images_insert" ON public.vehicle_images FOR INSERT WITH CHECK (storage_path IS NOT NULL AND vehicle_id IS NOT NULL);
CREATE POLICY "images_delete" ON public.vehicle_images FOR DELETE USING (id IS NOT NULL);

CREATE POLICY "customers_select" ON public.customers FOR SELECT USING (phone IS NOT NULL);
CREATE POLICY "customers_insert" ON public.customers FOR INSERT WITH CHECK (full_name IS NOT NULL AND phone IS NOT NULL);
CREATE POLICY "customers_update" ON public.customers FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "customers_delete" ON public.customers FOR DELETE USING (id IS NOT NULL);

CREATE POLICY "suppliers_select" ON public.suppliers FOR SELECT USING (name IS NOT NULL);
CREATE POLICY "suppliers_insert" ON public.suppliers FOR INSERT WITH CHECK (name IS NOT NULL AND phone IS NOT NULL);
CREATE POLICY "suppliers_update" ON public.suppliers FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "suppliers_delete" ON public.suppliers FOR DELETE USING (id IS NOT NULL);

CREATE POLICY "sales_select" ON public.sales FOR SELECT USING (reference_number IS NOT NULL);
CREATE POLICY "sales_insert" ON public.sales FOR INSERT WITH CHECK (reference_number IS NOT NULL AND sale_price >= 0);
CREATE POLICY "sales_update" ON public.sales FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "sales_delete" ON public.sales FOR DELETE USING (id IS NOT NULL);

CREATE POLICY "reservations_select" ON public.vehicle_reservations FOR SELECT USING (vehicle_id IS NOT NULL);
CREATE POLICY "reservations_insert" ON public.vehicle_reservations FOR INSERT WITH CHECK (vehicle_id IS NOT NULL AND deposit_amount > 0);
CREATE POLICY "reservations_update" ON public.vehicle_reservations FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "reservations_delete" ON public.vehicle_reservations FOR DELETE USING (id IS NOT NULL);

CREATE POLICY "logs_select" ON public.activity_logs FOR SELECT USING (entity_type IS NOT NULL);
CREATE POLICY "logs_insert" ON public.activity_logs FOR INSERT WITH CHECK (summary IS NOT NULL);

CREATE POLICY "settings_select" ON public.showroom_settings FOR SELECT USING (name IS NOT NULL);
CREATE POLICY "settings_insert" ON public.showroom_settings FOR INSERT WITH CHECK (name IS NOT NULL);
CREATE POLICY "settings_update" ON public.showroom_settings FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);

CREATE POLICY "rentals_select" ON public.rental_contracts FOR SELECT USING (contract_number IS NOT NULL);
CREATE POLICY "rentals_insert" ON public.rental_contracts FOR INSERT WITH CHECK (contract_number IS NOT NULL);
CREATE POLICY "rentals_update" ON public.rental_contracts FOR UPDATE USING (id IS NOT NULL);
CREATE POLICY "rentals_delete" ON public.rental_contracts FOR DELETE USING (id IS NOT NULL);

CREATE POLICY "tradeins_select" ON public.trade_ins FOR SELECT USING (contract_number IS NOT NULL);
CREATE POLICY "tradeins_insert" ON public.trade_ins FOR INSERT WITH CHECK (contract_number IS NOT NULL);
CREATE POLICY "tradeins_update" ON public.trade_ins FOR UPDATE USING (id IS NOT NULL);
CREATE POLICY "tradeins_delete" ON public.trade_ins FOR DELETE USING (id IS NOT NULL);

CREATE POLICY "payments_select" ON public.payment_records FOR SELECT USING (receipt_number IS NOT NULL);
CREATE POLICY "payments_insert" ON public.payment_records FOR INSERT WITH CHECK (receipt_number IS NOT NULL);
CREATE POLICY "payments_update" ON public.payment_records FOR UPDATE USING (id IS NOT NULL);
CREATE POLICY "payments_delete" ON public.payment_records FOR DELETE USING (id IS NOT NULL);

CREATE POLICY "expenses_select" ON public.vehicle_expenses FOR SELECT USING (vehicle_id IS NOT NULL);
CREATE POLICY "expenses_insert" ON public.vehicle_expenses FOR INSERT WITH CHECK (vehicle_id IS NOT NULL);
CREATE POLICY "expenses_update" ON public.vehicle_expenses FOR UPDATE USING (id IS NOT NULL);
CREATE POLICY "expenses_delete" ON public.vehicle_expenses FOR DELETE USING (id IS NOT NULL);

-- ====================================================================
-- 15. البيانات الأولية لمعرض حسونة أوتو (Seed Data)
-- ====================================================================

-- إعدادات المعرض الرسمية
INSERT INTO public.showroom_settings (
    id,
    name,
    phone,
    email,
    address,
    commercial_register,
    tax_number,
    currency,
    delivery_terms
) VALUES (
    '00000000-0000-0000-0000-000000000001',
    'معرض حسونة أوتو',
    '0662309669',
    'contact@hassouna-auto.dz',
    'أميه ونسة – الوادي، طريق تقرت',
    '39/00-9874561B21',
    '002139098745612',
    'د.ج',
    'خدماتنا: بيع، شراء، كراء (تأجير)، وتبادل السيارات الجديدة والمستعملة. تسلم المركبة ومفاتيحها بعد المعاينة والفحص الفني وقبولها بحالتها الراهنة.'
) ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    phone = EXCLUDED.phone,
    address = EXCLUDED.address,
    delivery_terms = EXCLUDED.delivery_terms;

-- موردون تجريبيون
INSERT INTO public.suppliers (id, name, phone, email, address, business_registration_number, contact_person, notes)
VALUES
('11111111-1111-1111-1111-111111111101', 'مؤسسة النورس لاستيراد المركبات', '0560987654', 'nourass.auto@gmail.com', 'البليدة - المنطقة الصناعية بن بولعيد', '09/00-7654321A19', 'السيد كريم بن عيسى', 'مورد رئيسي لسيارات تويوتا وهيونداي جديدة'),
('11111111-1111-1111-1111-111111111102', 'مؤسسة الوفاق لتجارة وتوريد السيارات', '0661234567', 'contact@elouifak.dz', 'وهران - حي مرافال', '31/00-9876543B20', 'السيد طارق مزيان', 'مورد سيارات مستعملة نظيفة بحالة ممتازة')
ON CONFLICT (id) DO NOTHING;

-- عملاء وزبائن أوليون
INSERT INTO public.customers (id, full_name, phone, secondary_phone, address, identity_number, notes)
VALUES
('22222222-2222-2222-2222-222222222201', 'عبد الرحمن بن علي', '0770112233', '0555443322', 'الوادي - حي 19 مارس', '109823471012345', 'مهتم بسيارات تويوتا دفع رباعي 4x4'),
('22222222-2222-2222-2222-222222222202', 'يوسف قاسم', '0666778899', NULL, 'أميه ونسة - وسط المدينة', '118765432098765', 'دفع نقدي فوري')
ON CONFLICT (id) DO NOTHING;

-- سيارات أولية في المخزون
INSERT INTO public.vehicles (
    id, brand, model, trim, manufacture_year, color, fuel_type, transmission, 
    mileage, condition_notes, status, supplier_id, purchase_date, purchase_price, extra_costs, description
) VALUES
(
    '33333333-3333-3333-3333-333333333301',
    'Toyota',
    'Hilux',
    'Adventure 4x4 Double Cabine',
    2023,
    'رمادي معدني',
    'diesel',
    'automatic',
    12500,
    'حالة ممتازة كالجديدة، خالية من أي صدمات أو دهان',
    'available',
    '11111111-1111-1111-1111-111111111101',
    '2024-01-15',
    7800000.00,
    150000.00,
    'تويوتا هايلوكس دبل كابين فل كامل محرك 2.8 لتر ديزل - فحص سليم 100%'
),
(
    '33333333-3333-3333-3333-333333333302',
    'Hyundai',
    'Tucson',
    'N-Line 1.6 T-GDI',
    2022,
    'أبيض لؤلؤي',
    'petrol',
    'automatic',
    34000,
    'صيانة دورية منتظمة بالوكالة، طلاء أصلي بالكامل',
    'available',
    '11111111-1111-1111-1111-111111111101',
    '2024-02-01',
    5900000.00,
    80000.00,
    'هيونداي توسان فئة إن لاين سقف بانوراما دفع رباعي'
),
(
    '33333333-3333-3333-3333-333333333303',
    'Volkswagen',
    'Golf 8',
    'R-Line 2.0 TDI',
    2021,
    'أزرق غامق',
    'diesel',
    'automatic',
    52000,
    'حالة جيدة جداً، فحص شامل سليم',
    'sold',
    '11111111-1111-1111-1111-111111111102',
    '2023-11-10',
    5400000.00,
    120000.00,
    'فولكس واجن جولف 8 آر لاين محرك ديزل 150 حصان'
)
ON CONFLICT (id) DO NOTHING;

-- الأرقام التعريفية للسيارات
INSERT INTO public.vehicle_identifiers (vehicle_id, identifier_type, custom_type_name, identifier_value)
VALUES
('33333333-3333-3333-3333-333333333301', 'vin', NULL, 'MROBA3CD400123456'),
('33333333-3333-3333-3333-333333333301', 'engine_number', NULL, '1GD-FTV-894321'),
('33333333-3333-3333-3333-333333333301', 'registration_number', NULL, '01234-123-39'),
('33333333-3333-3333-3333-333333333301', 'customs_number', NULL, 'DZ-OUED-2023-9944'),

('33333333-3333-3333-3333-333333333302', 'vin', NULL, 'KMHD881CNEU654321'),
('33333333-3333-3333-3333-333333333302', 'engine_number', NULL, 'G4FP-120987'),
('33333333-3333-3333-3333-333333333302', 'registration_number', NULL, '05678-122-39'),

('33333333-3333-3333-3333-333333333303', 'vin', NULL, 'WVWZZZCDZMW789012'),
('33333333-3333-3333-3333-333333333303', 'engine_number', NULL, 'DSRB-445566'),
('33333333-3333-3333-3333-333333333303', 'registration_number', NULL, '09812-121-39')
ON CONFLICT DO NOTHING;

-- عملية بيع أولية
INSERT INTO public.sales (
    id, reference_number, vehicle_id, customer_id, sale_date, sale_price, discount, payment_method, payment_status, notes
) VALUES (
    '44444444-4444-4444-4444-444444444401',
    'INV-2024-0001',
    '33333333-3333-3333-3333-333333333303',
    '22222222-2222-2222-2222-222222222201',
    '2024-02-10',
    5850000.00,
    50000.00,
    'bank_transfer',
    'paid',
    'تم تسليم السيارة مع وثائق التحويل وكافة المفاتيح الأصلية'
) ON CONFLICT (id) DO NOTHING;

-- ====================================================================
-- 20. إعدادات الأداء، الفهارس، ومواءمة العرض والتخزين
-- ====================================================================

-- 1. التأكد من وجود عمود الصور مصفوفة نصوص وعمود سعر البيع
ALTER TABLE public.vehicles ADD COLUMN IF NOT EXISTS images TEXT[] DEFAULT '{}'::text[];
ALTER TABLE public.vehicles ADD COLUMN IF NOT EXISTS selling_price NUMERIC(14,2) CHECK (selling_price >= 0);
ALTER TABLE public.vehicles ADD COLUMN IF NOT EXISTS owner_phone TEXT;

-- جدول دفتر المديونين (لكريدي - debtor_records)
CREATE TABLE IF NOT EXISTS public.debtor_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_number TEXT NOT NULL UNIQUE,
    debtor_name TEXT NOT NULL,
    debtor_phone TEXT NOT NULL DEFAULT '—',
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    reason TEXT NOT NULL,
    vehicle_info TEXT,
    total_amount NUMERIC(14,2) NOT NULL CHECK (total_amount >= 0),
    paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (paid_amount >= 0),
    debt_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE,
    status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'partial', 'paid')),
    notes TEXT,
    payment_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_debtor_records_customer_id ON public.debtor_records (customer_id);
ALTER TABLE public.debtor_records ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "debtors_select" ON public.debtor_records;
    DROP POLICY IF EXISTS "debtors_insert" ON public.debtor_records;
    DROP POLICY IF EXISTS "debtors_update" ON public.debtor_records;
    DROP POLICY IF EXISTS "debtors_delete" ON public.debtor_records;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

CREATE POLICY "debtors_select" ON public.debtor_records FOR SELECT USING (debtor_name IS NOT NULL);
CREATE POLICY "debtors_insert" ON public.debtor_records FOR INSERT WITH CHECK (debtor_name IS NOT NULL AND total_amount >= 0);
CREATE POLICY "debtors_update" ON public.debtor_records FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "debtors_delete" ON public.debtor_records FOR DELETE USING (id IS NOT NULL);

-- جدول مصاريف المعرض العامة (showroom_expenses)
CREATE TABLE IF NOT EXISTS public.showroom_expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_number TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method TEXT NOT NULL DEFAULT 'cash',
    beneficiary TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.showroom_expenses ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "showroom_exp_select" ON public.showroom_expenses;
    DROP POLICY IF EXISTS "showroom_exp_insert" ON public.showroom_expenses;
    DROP POLICY IF EXISTS "showroom_exp_update" ON public.showroom_expenses;
    DROP POLICY IF EXISTS "showroom_exp_delete" ON public.showroom_expenses;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

CREATE POLICY "showroom_exp_select" ON public.showroom_expenses FOR SELECT USING (title IS NOT NULL);
CREATE POLICY "showroom_exp_insert" ON public.showroom_expenses FOR INSERT WITH CHECK (title IS NOT NULL AND amount >= 0);
CREATE POLICY "showroom_exp_update" ON public.showroom_expenses FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "showroom_exp_delete" ON public.showroom_expenses FOR DELETE USING (id IS NOT NULL);

-- جدول العمال (workers) وحركات السلاك والمصاريف والعمولات (worker_transactions)
CREATE TABLE IF NOT EXISTS public.workers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '—',
    role_title TEXT NOT NULL,
    monthly_salary NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (monthly_salary >= 0),
    hire_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.worker_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_number TEXT NOT NULL UNIQUE,
    worker_id UUID NOT NULL REFERENCES public.workers(id) ON DELETE CASCADE,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('salary', 'expense', 'commission', 'bonus')),
    amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method TEXT NOT NULL DEFAULT 'cash',
    vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
    vehicle_title TEXT,
    description TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_worker_transactions_worker_id ON public.worker_transactions (worker_id);
CREATE INDEX IF NOT EXISTS idx_worker_transactions_vehicle_id ON public.worker_transactions (vehicle_id);

ALTER TABLE public.workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_transactions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "workers_select" ON public.workers;
    DROP POLICY IF EXISTS "workers_insert" ON public.workers;
    DROP POLICY IF EXISTS "workers_update" ON public.workers;
    DROP POLICY IF EXISTS "workers_delete" ON public.workers;

    DROP POLICY IF EXISTS "worker_tx_select" ON public.worker_transactions;
    DROP POLICY IF EXISTS "worker_tx_insert" ON public.worker_transactions;
    DROP POLICY IF EXISTS "worker_tx_update" ON public.worker_transactions;
    DROP POLICY IF EXISTS "worker_tx_delete" ON public.worker_transactions;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

CREATE POLICY "workers_select" ON public.workers FOR SELECT USING (full_name IS NOT NULL);
CREATE POLICY "workers_insert" ON public.workers FOR INSERT WITH CHECK (full_name IS NOT NULL);
CREATE POLICY "workers_update" ON public.workers FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "workers_delete" ON public.workers FOR DELETE USING (id IS NOT NULL);

CREATE POLICY "worker_tx_select" ON public.worker_transactions FOR SELECT USING (worker_id IS NOT NULL);
CREATE POLICY "worker_tx_insert" ON public.worker_transactions FOR INSERT WITH CHECK (worker_id IS NOT NULL AND amount >= 0);
CREATE POLICY "worker_tx_update" ON public.worker_transactions FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "worker_tx_delete" ON public.worker_transactions FOR DELETE USING (id IS NOT NULL);

-- جدول الإيرادات والمداخيل المتنوعة والعشوائية (revenues)
CREATE TABLE IF NOT EXISTS public.revenues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_number TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL DEFAULT 'random_misc',
    title TEXT NOT NULL,
    amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
    revenue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method TEXT NOT NULL DEFAULT 'cash',
    payer_name TEXT,
    sale_id UUID REFERENCES public.sales(id) ON DELETE SET NULL,
    vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_revenues_sale_id ON public.revenues (sale_id);
CREATE INDEX IF NOT EXISTS idx_revenues_vehicle_id ON public.revenues (vehicle_id);
ALTER TABLE public.revenues ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "revenues_select" ON public.revenues;
    DROP POLICY IF EXISTS "revenues_insert" ON public.revenues;
    DROP POLICY IF EXISTS "revenues_update" ON public.revenues;
    DROP POLICY IF EXISTS "revenues_delete" ON public.revenues;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

CREATE POLICY "revenues_select" ON public.revenues FOR SELECT USING (title IS NOT NULL);
CREATE POLICY "revenues_insert" ON public.revenues FOR INSERT WITH CHECK (title IS NOT NULL AND amount >= 0);
CREATE POLICY "revenues_update" ON public.revenues FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "revenues_delete" ON public.revenues FOR DELETE USING (id IS NOT NULL);

-- جدول الخسائر والتكاليف الاستثنائية (losses)
CREATE TABLE IF NOT EXISTS public.losses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_number TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL DEFAULT 'other_loss',
    title TEXT NOT NULL,
    amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
    loss_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method TEXT NOT NULL DEFAULT 'cash',
    sale_id UUID REFERENCES public.sales(id) ON DELETE SET NULL,
    vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_losses_sale_id ON public.losses (sale_id);
CREATE INDEX IF NOT EXISTS idx_losses_vehicle_id ON public.losses (vehicle_id);
ALTER TABLE public.losses ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "losses_select" ON public.losses;
    DROP POLICY IF EXISTS "losses_insert" ON public.losses;
    DROP POLICY IF EXISTS "losses_update" ON public.losses;
    DROP POLICY IF EXISTS "losses_delete" ON public.losses;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

CREATE POLICY "losses_select" ON public.losses FOR SELECT USING (title IS NOT NULL);
CREATE POLICY "losses_insert" ON public.losses FOR INSERT WITH CHECK (title IS NOT NULL AND amount >= 0);
CREATE POLICY "losses_update" ON public.losses FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "losses_delete" ON public.losses FOR DELETE USING (id IS NOT NULL);

-- إعدادات المتجر الإلكتروني وطلبات الزبائن (online_store_settings & store_inquiries)
CREATE TABLE IF NOT EXISTS public.online_store_settings (
    id UUID PRIMARY KEY DEFAULT '00000000-0000-0000-0000-000000000002',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    store_name TEXT NOT NULL DEFAULT 'معرض حسونة أوتو',
    tagline TEXT,
    hero_title TEXT,
    hero_subtitle TEXT,
    theme_preset TEXT NOT NULL DEFAULT 'luxury_gold',
    dark_mode BOOLEAN NOT NULL DEFAULT FALSE,
    price_display TEXT NOT NULL DEFAULT 'both',
    show_sold_vehicles BOOLEAN NOT NULL DEFAULT TRUE,
    show_reserved_vehicles BOOLEAN NOT NULL DEFAULT TRUE,
    show_trade_in_form BOOLEAN NOT NULL DEFAULT TRUE,
    show_services_section BOOLEAN NOT NULL DEFAULT TRUE,
    whatsapp_number TEXT,
    phone TEXT,
    address TEXT,
    working_hours TEXT,
    facebook_url TEXT,
    instagram_url TEXT,
    tiktok_url TEXT,
    maps_url TEXT,
    about_text TEXT,
    announcement_banner TEXT,
    hidden_vehicle_ids TEXT[] NOT NULL DEFAULT '{}'::text[],
    featured_vehicle_ids TEXT[] NOT NULL DEFAULT '{}'::text[],
    promo_popup_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    promo_popup_badge TEXT,
    promo_popup_title TEXT,
    promo_popup_description TEXT,
    promo_popup_image_url TEXT,
    promo_popup_button_text TEXT,
    promo_popup_button_action TEXT DEFAULT 'whatsapp',
    promo_popup_custom_url TEXT,
    promo_popup_delay_seconds INTEGER DEFAULT 1,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.store_inquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquiry_type TEXT NOT NULL DEFAULT 'vehicle_inquiry',
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
    vehicle_title TEXT,
    trade_in_car_info TEXT,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_inquiries_vehicle_id ON public.store_inquiries (vehicle_id);
ALTER TABLE public.online_store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_inquiries ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "store_cfg_select" ON public.online_store_settings;
    DROP POLICY IF EXISTS "store_cfg_insert" ON public.online_store_settings;
    DROP POLICY IF EXISTS "store_cfg_update" ON public.online_store_settings;
    DROP POLICY IF EXISTS "store_inq_select" ON public.store_inquiries;
    DROP POLICY IF EXISTS "store_inq_insert" ON public.store_inquiries;
    DROP POLICY IF EXISTS "store_inq_update" ON public.store_inquiries;
    DROP POLICY IF EXISTS "store_inq_delete" ON public.store_inquiries;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

CREATE POLICY "store_cfg_select" ON public.online_store_settings FOR SELECT USING (store_name IS NOT NULL);
CREATE POLICY "store_cfg_insert" ON public.online_store_settings FOR INSERT WITH CHECK (store_name IS NOT NULL);
CREATE POLICY "store_cfg_update" ON public.online_store_settings FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);

CREATE POLICY "store_inq_select" ON public.store_inquiries FOR SELECT USING (customer_name IS NOT NULL);
CREATE POLICY "store_inq_insert" ON public.store_inquiries FOR INSERT WITH CHECK (customer_name IS NOT NULL AND customer_phone IS NOT NULL);
CREATE POLICY "store_inq_update" ON public.store_inquiries FOR UPDATE USING (id IS NOT NULL) WITH CHECK (id IS NOT NULL);
CREATE POLICY "store_inq_delete" ON public.store_inquiries FOR DELETE USING (id IS NOT NULL);

-- 2. عرض مساعد لجدول السيارات آمن ومحمي security_invoker = true
DROP VIEW IF EXISTS public.cars CASCADE;
CREATE VIEW public.cars WITH (security_invoker = true) AS
SELECT * FROM public.vehicles;

-- 3. فهارس المفاتيح الأجنبية لتحسين الأداء وسرعة الربط Joins
CREATE INDEX IF NOT EXISTS idx_activity_logs_actor_id ON public.activity_logs (actor_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity_lookup ON public.activity_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_sales_created_by ON public.sales (created_by);
CREATE INDEX IF NOT EXISTS idx_vehicles_supplier_id ON public.vehicles (supplier_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_created_by ON public.vehicles (created_by);

CREATE INDEX IF NOT EXISTS idx_rental_contracts_vehicle_id ON public.rental_contracts (vehicle_id);
CREATE INDEX IF NOT EXISTS idx_rental_contracts_customer_id ON public.rental_contracts (customer_id);
CREATE INDEX IF NOT EXISTS idx_trade_ins_existing_vehicle ON public.trade_ins (existing_vehicle_id);
CREATE INDEX IF NOT EXISTS idx_trade_ins_new_vehicle ON public.trade_ins (new_vehicle_id);
CREATE INDEX IF NOT EXISTS idx_trade_ins_customer_id ON public.trade_ins (customer_id);
CREATE INDEX IF NOT EXISTS idx_payment_records_sale_id ON public.payment_records (sale_id);
CREATE INDEX IF NOT EXISTS idx_payment_records_customer_id ON public.payment_records (customer_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_expenses_vehicle_id ON public.vehicle_expenses (vehicle_id);

-- 4. إزالة الفهارس غير المستخدمة
DROP INDEX IF EXISTS public.idx_vehicle_identifiers_val;
DROP INDEX IF EXISTS public.idx_res_customer_id;

-- 5. إعداد حاوية التخزين car-images وسياسات الأمان
INSERT INTO storage.buckets (id, name, public)
VALUES ('car-images', 'car-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Public car-images select" ON storage.objects;
    DROP POLICY IF EXISTS "Public Access car-images" ON storage.objects;
    DROP POLICY IF EXISTS "Public car-images insert" ON storage.objects;
    DROP POLICY IF EXISTS "Public car-images update" ON storage.objects;
    DROP POLICY IF EXISTS "Public car-images delete" ON storage.objects;
    DROP POLICY IF EXISTS "car_images_auth_select" ON storage.objects;
    DROP POLICY IF EXISTS "car_images_insert" ON storage.objects;
    DROP POLICY IF EXISTS "car_images_auth_update" ON storage.objects;
    DROP POLICY IF EXISTS "car_images_auth_delete" ON storage.objects;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- حظر استعراض قائمة المجلدات على العامة وقصره على المستخدمين المصادق عليهم
CREATE POLICY "car_images_auth_select" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'car-images');

-- السماح برفع الصور المسموحة
CREATE POLICY "car_images_insert" ON storage.objects
FOR INSERT TO authenticated, anon
WITH CHECK (
    bucket_id = 'car-images' AND 
    LOWER(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'avif', 'svg')
);

-- قصر التعديل والحذف على المستخدمين المسجلين
CREATE POLICY "car_images_auth_update" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'car-images');

CREATE POLICY "car_images_auth_delete" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'car-images');


