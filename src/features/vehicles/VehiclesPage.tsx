import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Car,
  Search,
  Filter,
  Plus,
  Printer,
  Receipt,
  Eye,
  Edit,
  Trash2,
  Copy,
  Check,
  AlertCircle,
  TrendingDown,
} from 'lucide-react';
import { api } from '../../lib/api';
import { Vehicle, VehicleStatus, IdentifierType, Supplier } from '../../types';
import { formatCurrency, formatDate, formatNumber } from '../../lib/utils';
import {
  FUEL_TYPE_LABELS,
  TRANSMISSION_LABELS,
  IDENTIFIER_TYPE_LABELS,
} from '../../lib/constants';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { VehicleStatusBadge } from '../../components/ui/Badge';

export const VehiclesPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState('all');

  // نافذة إضافة سيارة جديدة
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // نافذة تأكيد حذف سيارة
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // حالة نموذج الإضافة
  const [formData, setFormData] = useState({
    brand: '',
    model: '',
    trim: '',
    manufacture_year: new Date().getFullYear(),
    color: '',
    fuel_type: 'petrol' as any,
    transmission: 'automatic' as any,
    mileage: '',
    condition_notes: '',
    status: 'available' as VehicleStatus,
    supplier_id: '',
    owner_phone: '',
    purchase_date: new Date().toISOString().split('T')[0],
    purchase_price: '',
    selling_price: '',
    extra_costs: '0',
    description: '',
  });

  // قائمة المعرفات التفاعلية (VIN، المحرك، الترقيم...)
  const [identifiers, setIdentifiers] = useState<
    { identifier_type: IdentifierType; custom_type_name: string; identifier_value: string }[]
  >([
    { identifier_type: 'vin', custom_type_name: '', identifier_value: '' },
    { identifier_type: 'registration_number', custom_type_name: '', identifier_value: '' },
  ]);

  // حالة إضافة مورد مخصص/جديد أثناء تسجيل السيارة
  const [supplierMode, setSupplierMode] = useState<'existing' | 'new'>('existing');
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierPhone, setNewSupplierPhone] = useState('');
  const [saveNewSupplierPermanently, setSaveNewSupplierPermanently] = useState(true);

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [searchQuery, statusFilter]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [vData, sData] = await Promise.all([
        api.getVehicles(searchQuery, statusFilter),
        api.getSuppliers(),
      ]);
      setVehicles(vData);
      setSuppliers(sData);
    } catch (err) {
      console.error('Error fetching vehicles:', err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAddIdentifierRow = () => {
    setIdentifiers([
      ...identifiers,
      { identifier_type: 'engine_number', custom_type_name: '', identifier_value: '' },
    ]);
  };

  const handleRemoveIdentifierRow = (index: number) => {
    setIdentifiers(identifiers.filter((_, i) => i !== index));
  };

  const handleIdentifierChange = (index: number, field: string, value: string) => {
    const updated = [...identifiers];
    updated[index] = { ...updated[index], [field]: value };
    setIdentifiers(updated);
  };

  const handleConfirmDelete = async () => {
    if (!vehicleToDelete) return;
    try {
      setIsSubmitting(true);
      setDeleteError(null);
      await api.deleteVehicle(vehicleToDelete.id);
      setIsDeleteModalOpen(false);
      setVehicleToDelete(null);
      await loadData();
    } catch (err: any) {
      setDeleteError(err.message || 'تعذر حذف السيارة');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitNewVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.brand.trim() || !formData.model.trim()) {
      setFormError('يرجى إدخال الماركة والطراز للسيارة');
      return;
    }

    // التحقق من رقم الهيكل VIN ومنع التكرار
    const vinIdentifier = identifiers.find((i) => i.identifier_type === 'vin');
    if (vinIdentifier && vinIdentifier.identifier_value.trim()) {
      const exists = await api.checkIdentifierExists(vinIdentifier.identifier_value, 'vin');
      if (exists) {
        setFormError('رقم الهيكل (VIN) هذا مسجل مسبقاً في النظام لسيارة أخرى!');
        return;
      }
    }

    try {
      setIsSubmitting(true);

      // معالجة إضافة المورد الجديد في حال تم اختياره
      let finalSupplierId = formData.supplier_id || null;
      if (supplierMode === 'new' && newSupplierName.trim()) {
        try {
          const createdSupplier = await api.createSupplier({
            name: newSupplierName.trim(),
            phone: newSupplierPhone.trim() || '—',
            notes: 'تم تسجيله أثناء إضافة سيارة جديدة للمخزون',
          });
          finalSupplierId = createdSupplier.id;
          setSuppliers((prev) => [createdSupplier, ...prev]);
        } catch (sErr) {
          console.warn('Error creating inline supplier:', sErr);
        }
      }

      const cleanIdentifiers = identifiers
        .filter((i) => i.identifier_value.trim() !== '')
        .map((i) => ({
          identifier_type: i.identifier_type,
          custom_type_name: i.identifier_type === 'other' ? i.custom_type_name : null,
          identifier_value: i.identifier_value.trim().toUpperCase(),
        }));

      await api.createVehicle(
        {
          brand: formData.brand.trim(),
          model: formData.model.trim(),
          trim: formData.trim.trim() || null,
          manufacture_year: Number(formData.manufacture_year) || null,
          color: formData.color.trim() || null,
          fuel_type: formData.fuel_type || null,
          transmission: formData.transmission || null,
          mileage: formData.mileage ? Number(formData.mileage) : null,
          condition_notes: formData.condition_notes.trim() || null,
          status: formData.status,
          supplier_id: finalSupplierId,
          owner_phone: formData.owner_phone.trim() || null,
          purchase_date: formData.purchase_date || null,
          purchase_price: formData.purchase_price ? Number(formData.purchase_price) : null,
          selling_price: formData.selling_price ? Number(formData.selling_price) : null,
          extra_costs: Number(formData.extra_costs) || 0,
          description: formData.description.trim() || null,
        },
        cleanIdentifiers
      );

      setIsAddModalOpen(false);
      setSupplierMode('existing');
      setNewSupplierName('');
      setNewSupplierPhone('');
      // إعادة تعيين النموذج
      setFormData({
        brand: '',
        model: '',
        trim: '',
        manufacture_year: new Date().getFullYear(),
        color: '',
        fuel_type: 'petrol',
        transmission: 'automatic',
        mileage: '',
        condition_notes: '',
        status: 'available',
        supplier_id: '',
        owner_phone: '',
        purchase_date: new Date().toISOString().split('T')[0],
        purchase_price: '',
        selling_price: '',
        extra_costs: '0',
        description: '',
      });
      setIdentifiers([
        { identifier_type: 'vin', custom_type_name: '', identifier_value: '' },
        { identifier_type: 'registration_number', custom_type_name: '', identifier_value: '' },
      ]);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'حدث خطأ أثناء حفظ السيارة');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* شريط الإجراءات والتصفية السريعة */}
      <div className="space-y-3">
        {/* أزرار الفلترة السريعة (Filter Chips) */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'كافة سيارات المعرض' },
            { id: 'available', label: 'متاحة في المخزون' },
            { id: 'reserved', label: 'محجوزة بالعربون' },
            { id: 'sold', label: 'مباعة / مخرجة' },
            { id: 'under_process', label: 'قيد الإجراء' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border ${
                statusFilter === tab.id
                  ? 'bg-navy text-white border-navy shadow-xs'
                  : 'bg-white text-text-secondary border-border hover:bg-page hover:text-text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="bg-surface rounded-card border border-border p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* حقل البحث الشامل */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-text-muted absolute right-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="البحث بالماركة، الطراز، VIN، رقم المحرك، اللوحة..."
                className="w-full rounded-[8px] border border-border bg-page px-3.5 pr-10 py-2 text-xs text-text-primary placeholder:text-text-muted focus:bg-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {/* زر إضافة سيارة */}
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            إضافة سيارة جديدة
          </Button>
        </div>
      </div>

      {/* جدول المخزون */}
      <div className="bg-surface rounded-card border border-border overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-xs text-text-muted">جاري تحميل السيارات...</div>
        ) : vehicles.length === 0 ? (
          <div className="p-12 text-center">
            <Car className="w-12 h-12 text-text-muted mx-auto mb-3 opacity-40" />
            <h4 className="text-sm font-bold text-text-primary">لا توجد سيارات مطابقة</h4>
            <p className="text-xs text-text-muted mt-1">
              جرب تغيير كلمات البحث أو أضف سيارة جديدة إلى المخزون.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-page border-b border-border text-text-secondary font-semibold">
                <tr>
                  <th className="px-4 py-3">السيارة / الطراز</th>
                  <th className="px-4 py-3">أبرز الأرقام التعريفية</th>
                  <th className="px-4 py-3">المواصفات</th>
                  <th className="px-4 py-3">تاريخ الدخول</th>
                  <th className="px-4 py-3">سعر الشراء (التكلفة)</th>
                  <th className="px-4 py-3">سعر البيع (المعروض)</th>
                  <th className="px-4 py-3">الحالة</th>
                  <th className="px-4 py-3 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {vehicles.map((v) => {
                  const vin = v.identifiers?.find((i) => i.identifier_type === 'vin')?.identifier_value;
                  const reg = v.identifiers?.find((i) => i.identifier_type === 'registration_number')?.identifier_value;
                  const primaryImg = v.images?.find((img) => img.is_primary) || v.images?.[0];

                  return (
                    <tr key={v.id} className="hover:bg-page/50 transition-colors">
                      {/* السيارة والطراز مع المصغرة */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {primaryImg ? (
                            <img
                              src={primaryImg.storage_path}
                              alt={v.model}
                              className="w-12 h-9 rounded object-cover border border-border shrink-0 shadow-2xs"
                            />
                          ) : (
                            <div className="w-12 h-9 rounded bg-slate-100 border border-border flex items-center justify-center text-slate-400 shrink-0">
                              <Car className="w-5 h-5 opacity-40" />
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-text-primary text-sm">
                              {v.brand} {v.model}
                            </div>
                            <div className="text-text-muted text-[11px]">
                              {v.trim || 'فئة قياسية'} • {v.manufacture_year || '—'} • {v.color || '—'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* الأرقام التعريفية */}
                      <td className="px-4 py-3">
                        {vin && (
                          <div className="flex items-center gap-1.5 font-latin text-[11px] text-text-primary">
                            <span className="text-text-muted">VIN:</span>
                            <span className="font-mono font-semibold">{vin}</span>
                            <button
                              onClick={() => copyToClipboard(vin, `vin-${v.id}`)}
                              className="text-text-muted hover:text-primary transition-colors p-0.5"
                              title="نسخ رقم الهيكل"
                            >
                              {copiedId === `vin-${v.id}` ? (
                                <Check className="w-3 h-3 text-status-available" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        )}
                        {reg && (
                          <div className="font-latin text-[11px] text-text-muted mt-0.5">
                            اللوحة: <span className="font-mono">{reg}</span>
                          </div>
                        )}
                        {!vin && !reg && <span className="text-text-muted">—</span>}
                      </td>

                      {/* المواصفات */}
                      <td className="px-4 py-3">
                        <div className="text-text-secondary">
                          {v.fuel_type ? FUEL_TYPE_LABELS[v.fuel_type] : '—'}
                        </div>
                        <div className="text-text-muted text-[11px]">
                          {formatNumber(v.mileage, 'كم')}
                        </div>
                      </td>

                      {/* تاريخ الدخول */}
                      <td className="px-4 py-3 text-text-secondary">
                        {formatDate(v.purchase_date)}
                        {v.supplier && (
                          <div className="text-[11px] text-text-muted truncate max-w-[120px]" title={v.supplier.name}>
                            {v.supplier.name}
                          </div>
                        )}
                      </td>

                      {/* سعر الشراء والتكلفة بالدينار الجزائري */}
                      <td className="px-4 py-3">
                        <div className="font-latin font-bold text-text-primary">
                          {formatCurrency(v.purchase_price)}
                        </div>
                        {v.extra_costs > 0 && (
                          <div className="text-[10px] text-text-muted mt-0.5">
                            + {formatCurrency(v.extra_costs)} مصاريف
                          </div>
                        )}
                        {v.purchase_price && (
                          <div className="text-[10px] text-slate-500 font-latin font-medium mt-0.5">
                            التكلفة: {formatCurrency((v.purchase_price || 0) + (v.extra_costs || 0))}
                          </div>
                        )}
                      </td>

                      {/* سعر البيع المعروض والهامش التقديري */}
                      <td className="px-4 py-3">
                        {v.selling_price ? (
                          <div>
                            <div className="font-latin font-extrabold text-emerald-700 text-[13px]">
                              {formatCurrency(v.selling_price)}
                            </div>
                            {v.purchase_price && (
                              <div
                                className={`text-[10px] font-latin font-bold mt-0.5 ${
                                  v.selling_price - ((v.purchase_price || 0) + (v.extra_costs || 0)) >= 0
                                    ? 'text-emerald-600'
                                    : 'text-rose-600'
                                }`}
                              >
                                هامش:{' '}
                                {formatCurrency(
                                  v.selling_price - ((v.purchase_price || 0) + (v.extra_costs || 0))
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-text-muted text-[11px]">— غير محدد —</span>
                        )}
                      </td>

                      {/* الحالة */}
                      <td className="px-4 py-3">
                        <VehicleStatusBadge status={v.status} />
                        {v.status === 'reserved' && v.reservation && (
                          <div className="text-[10px] text-amber-700 font-latin font-bold mt-0.5">
                            عربون: {formatCurrency(v.reservation.deposit_amount)}
                          </div>
                        )}
                      </td>

                      {/* الإجراءات */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <Link to={`/vehicles/${v.id}`}>
                            <button
                              className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-primary hover:bg-white hover:border-primary transition-colors"
                              title="عرض التفاصيل الكاملة"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </Link>

                          <Link to={`/vehicles/${v.id}?edit=true`}>
                            <button
                              className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-amber-600 hover:bg-white hover:border-amber-400 transition-colors"
                              title="تعديل بيانات السيارة"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </Link>

                          <Link to={`/vehicles/${v.id}/print`}>
                            <button
                              className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-text-primary hover:bg-white transition-colors"
                              title="طباعة بطاقة معلومات السيارة A4"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          </Link>

                          <Link to={`/revenues?lossVehicleId=${v.id}`}>
                            <button
                              className="p-1.5 rounded-[6px] border border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-600 hover:text-white transition-colors"
                              title="تسجيل خسارة لهذه السيارة"
                            >
                              <TrendingDown className="w-4 h-4" />
                            </button>
                          </Link>

                          {v.status === 'available' && (
                            <Link to={`/sales?vehicleId=${v.id}`}>
                              <button
                                className="p-1.5 rounded-[6px] bg-primary-soft text-primary hover:bg-primary hover:text-white transition-colors"
                                title="تسجيل بيع وإخراج هذه السيارة"
                              >
                                <Receipt className="w-4 h-4" />
                              </button>
                            </Link>
                          )}

                          {v.status !== 'sold' && (
                            <button
                              onClick={() => {
                                setVehicleToDelete(v);
                                setDeleteError(null);
                                setIsDeleteModalOpen(true);
                              }}
                              className="p-1.5 rounded-[6px] border border-border text-text-secondary hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors"
                              title="حذف السيارة من المخزون"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* نافذة إضافة سيارة جديدة */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="إضافة سيارة جديدة إلى المخزون"
        description="تسجيل كافة تفاصيل السيارة والأرقام التعريفية المرتبطة بها بالدينار الجزائري (د.ج)"
        maxWidth="4xl"
      >
        <form onSubmit={handleSubmitNewVehicle} className="space-y-6">
          {formError && (
            <div className="p-3 rounded-[8px] bg-status-dangerBg border border-red-200 text-status-danger text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* القسم 1: المعلومات الأساسية */}
          <div>
            <h4 className="text-xs font-bold text-navy uppercase tracking-wider mb-3 pb-1 border-b border-divider">
              1. المعلومات الأساسية والمواصفات
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <Input
                label="الماركة (العلامة التجارية)"
                isRequired
                placeholder="مثال: Toyota, Hyundai, Volkswagen"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
              />
              <Input
                label="الطراز"
                isRequired
                placeholder="مثال: Hilux, Tucson, Golf"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
              />
              <Input
                label="الفئة / المواصفة (Trim)"
                placeholder="مثال: Adventure 4x4, R-Line"
                value={formData.trim}
                onChange={(e) => setFormData({ ...formData, trim: e.target.value })}
              />
              <Input
                label="سنة الصنع"
                type="number"
                placeholder="2024"
                value={formData.manufacture_year}
                onChange={(e) => setFormData({ ...formData, manufacture_year: Number(e.target.value) })}
              />
              <Input
                label="اللون الخارجي"
                placeholder="مثال: أبيض لؤلؤي، رمادي، أسود"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              />
              <Select
                label="نوع الوقود"
                value={formData.fuel_type}
                onChange={(e) => setFormData({ ...formData, fuel_type: e.target.value as any })}
                options={[
                  { value: 'petrol', label: 'بنزين (Essence)' },
                  { value: 'diesel', label: 'ديزل / مازوت (Diesel)' },
                  { value: 'hybrid', label: 'هجين (Hybride)' },
                  { value: 'electric', label: 'كهرباء (Électrique)' },
                  { value: 'lpg', label: 'غاز مسال (GPL)' },
                  { value: 'other', label: 'نوع آخر' },
                ]}
              />
              <Select
                label="ناقل الحركة"
                value={formData.transmission}
                onChange={(e) => setFormData({ ...formData, transmission: e.target.value as any })}
                options={[
                  { value: 'automatic', label: 'أوتوماتيك (Automatique)' },
                  { value: 'manual', label: 'يدوي (Manuel)' },
                ]}
              />
              <Input
                label="العداد (الكيلومترات)"
                type="number"
                placeholder="مثال: 25000"
                suffixElement="كم"
                value={formData.mileage}
                onChange={(e) => setFormData({ ...formData, mileage: e.target.value })}
              />
              <Select
                label="حالة السيارة في المخزون"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                options={[
                  { value: 'available', label: 'متاحة في المخزون' },
                  { value: 'reserved', label: 'محجوزة' },
                  { value: 'under_process', label: 'قيد الإجراء والتجهيز' },
                ]}
              />
            </div>
          </div>

          {/* القسم 2: الأرقام التعريفية المتعددة */}
          <div>
            <div className="flex items-center justify-between mb-3 pb-1 border-b border-divider">
              <h4 className="text-xs font-bold text-navy uppercase tracking-wider">
                2. الأرقام التعريفية (رقم الهيكل، المحرك، اللوحة، الجمارك...)
              </h4>
              <button
                type="button"
                onClick={handleAddIdentifierRow}
                className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                إضافة رقم تعريفي آخر
              </button>
            </div>

            <div className="space-y-2.5">
              {identifiers.map((item, index) => (
                <div key={index} className="flex items-center gap-2 bg-page p-2.5 rounded-[8px] border border-border">
                  <div className="w-48">
                    <select
                      value={item.identifier_type}
                      onChange={(e) => handleIdentifierChange(index, 'identifier_type', e.target.value)}
                      aria-label="نوع الرقم التعريفي"
                      className="w-full rounded-[6px] border border-border bg-white px-2 py-1.5 text-xs text-text-primary"
                    >
                      <option value="vin">رقم الهيكل (VIN)</option>
                      <option value="registration_number">رقم اللوحة / التسجيل</option>
                      <option value="engine_number">رقم المحرك</option>
                      <option value="customs_number">الرقم الجمركي</option>
                      <option value="other">رقم آخر (مخصص)</option>
                    </select>
                  </div>

                  {item.identifier_type === 'other' && (
                    <div className="w-36">
                      <input
                        type="text"
                        placeholder="اسم الرقم"
                        value={item.custom_type_name}
                        onChange={(e) => handleIdentifierChange(index, 'custom_type_name', e.target.value)}
                        className="w-full rounded-[6px] border border-border bg-white px-2 py-1.5 text-xs"
                      />
                    </div>
                  )}

                  <div className="flex-1">
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="أدخل قيمة الرقم هنا..."
                      value={item.identifier_value}
                      onChange={(e) => handleIdentifierChange(index, 'identifier_value', e.target.value)}
                      className="w-full rounded-[6px] border border-border bg-white px-3 py-1.5 text-xs font-latin font-semibold tracking-wide uppercase"
                    />
                  </div>

                  {identifiers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveIdentifierRow(index)}
                      className="p-1 text-text-muted hover:text-status-danger transition-colors"
                      title="حذف هذا الرقم"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* القسم 3: الشراء والمورد والبيانات المالية */}
          <div>
            <h4 className="text-xs font-bold text-navy uppercase tracking-wider mb-3 pb-1 border-b border-divider">
              3. بيانات دخول المخزون والتكلفة بالدينار الجزائري (د.ج)
            </h4>

            {/* محدد نوع المورد: مسجل مسبقاً أو كتابة مورد جديد */}
            <div className="mb-3 p-3 bg-page rounded-[8px] border border-border">
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-text-secondary mb-2.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="supplier_selection_mode"
                    checked={supplierMode === 'existing'}
                    onChange={() => setSupplierMode('existing')}
                    className="text-primary focus:ring-primary"
                  />
                  <span>اختيار من الموردين المسجلين</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-primary font-bold">
                  <input
                    type="radio"
                    name="supplier_selection_mode"
                    checked={supplierMode === 'new'}
                    onChange={() => setSupplierMode('new')}
                    className="text-primary focus:ring-primary"
                  />
                  <span>+ كتابة مورد آخر / جديد مباشرة</span>
                </label>
              </div>

              {supplierMode === 'existing' ? (
                <div>
                  <Select
                    label="المورد المسجل"
                    value={formData.supplier_id}
                    onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                    options={suppliers.map((s) => ({ value: s.id, label: `${s.name} (${s.phone})` }))}
                    placeholder="— بدون مورد / شراء من فرد أو جهة خاصة —"
                  />
                </div>
              ) : (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="اسم المورد أو المؤسسة الجديد"
                      isRequired={supplierMode === 'new'}
                      placeholder="مثال: معرض الأمل أو بن عيسى عمار"
                      value={newSupplierName}
                      onChange={(e) => setNewSupplierName(e.target.value)}
                    />
                    <Input
                      label="رقم هاتف المورد"
                      dir="ltr"
                      placeholder="مثال: 0661234567"
                      value={newSupplierPhone}
                      onChange={(e) => setNewSupplierPhone(e.target.value)}
                    />
                  </div>

                  <div className="flex items-start gap-2 pt-1 text-xs text-text-secondary bg-white p-2.5 rounded border border-border">
                    <input
                      type="checkbox"
                      id="save_perm_check"
                      checked={saveNewSupplierPermanently}
                      onChange={(e) => setSaveNewSupplierPermanently(e.target.checked)}
                      className="mt-0.5 rounded text-primary focus:ring-primary"
                    />
                    <label htmlFor="save_perm_check" className="cursor-pointer leading-relaxed">
                      حفظ هذا المورد في قائمة الموردين تلقائياً{' '}
                      <span className="text-text-muted text-[11px] block">
                        (ملاحظة: يمكنك في أي وقت تعديله أو حذفه من صفحة «الموردين» إذا أردت ذلك، أو إبقاؤه).
                      </span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* رقم هاتف صاحب السيارة */}
            <div className="mb-3">
              <Input
                label="رقم هاتف صاحب السيارة (اختياري)"
                type="tel"
                dir="ltr"
                placeholder="مثال: 0661234567"
                value={formData.owner_phone}
                onChange={(e) => setFormData({ ...formData, owner_phone: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Input
                label="تاريخ الدخول / الشراء"
                type="date"
                value={formData.purchase_date}
                onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
              />
              <Input
                label="سعر الشراء (التكلفة)"
                type="number"
                placeholder="مثال: 5500000"
                suffixElement="د.ج"
                dir="ltr"
                value={formData.purchase_price}
                onChange={(e) => setFormData({ ...formData, purchase_price: e.target.value })}
              />
              <Input
                label="مصاريف إضافية (تجهيز، صيانة، رسوم)"
                type="number"
                placeholder="0"
                suffixElement="د.ج"
                dir="ltr"
                value={formData.extra_costs}
                onChange={(e) => setFormData({ ...formData, extra_costs: e.target.value })}
              />
              <Input
                label="سعر البيع المعروض / المقترح"
                type="number"
                placeholder="مثال: 6100000"
                suffixElement="د.ج"
                dir="ltr"
                value={formData.selling_price}
                onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
              />
            </div>

            {/* بطاقة الحسابات المالية اللحظية */}
            {(formData.purchase_price || formData.selling_price) && (
              <div className="mt-3 p-2.5 bg-page rounded-[8px] border border-border flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-4">
                  <div>
                    <span className="text-text-muted">التكلفة الصافية: </span>
                    <span className="font-latin font-bold text-text-primary">
                      {formatCurrency(
                        (Number(formData.purchase_price) || 0) + (Number(formData.extra_costs) || 0)
                      )}
                    </span>
                  </div>
                  {formData.selling_price && (
                    <div>
                      <span className="text-text-muted">سعر البيع: </span>
                      <span className="font-latin font-extrabold text-emerald-700">
                        {formatCurrency(Number(formData.selling_price) || 0)}
                      </span>
                    </div>
                  )}
                </div>

                {formData.purchase_price && formData.selling_price && (
                  <div>
                    <span className="text-text-muted">هامش الربح المتوقع: </span>
                    <span
                      className={`font-latin font-bold px-2 py-0.5 rounded ${
                        Number(formData.selling_price) -
                          ((Number(formData.purchase_price) || 0) + (Number(formData.extra_costs) || 0)) >=
                        0
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {formatCurrency(
                        Number(formData.selling_price) -
                          ((Number(formData.purchase_price) || 0) + (Number(formData.extra_costs) || 0))
                      )}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* القسم 4: الملاحظات والفحص */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">
              ملاحظات الفحص والوصف الداخلي
            </label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="سجل أي ملاحظات خاصة بالسيارة، حالة الهيكل، الفحص التقني..."
              className="w-full rounded-[8px] border border-border bg-white p-2.5 text-xs text-text-primary focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-divider">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsAddModalOpen(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              حفظ السيارة في المخزون
            </Button>
          </div>
        </form>
      </Modal>

      {/* نافذة تأكيد حذف السيارة نهائياً من المخزون */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setVehicleToDelete(null);
        }}
        title="تأكيد حذف السيارة من المخزون"
        maxWidth="md"
      >
        <div className="space-y-4">
          {deleteError && (
            <div className="p-3 rounded-[8px] bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{deleteError}</span>
            </div>
          )}

          <p className="text-xs lg:text-sm text-text-secondary leading-relaxed">
            هل أنت متأكد من رغبتك في حذف السيارة{' '}
            <strong className="text-text-primary">
              {vehicleToDelete?.brand} {vehicleToDelete?.model} ({vehicleToDelete?.manufacture_year || '—'})
            </strong>{' '}
            نهائياً من المخزون وكافة الأرقام التعريفية والصور التابعة لها؟
          </p>

          <div className="p-3 rounded-[8px] bg-amber-50 border border-amber-200 text-[11px] text-amber-800 leading-normal">
            تنبيه: لا يمكن التراجع عن هذه العملية بعد التأكيد. إذا كانت السيارة مباعة فلن يسمح النظام بحذفها حفاظاً على السجلات المالية والقانونية.
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-divider">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIsDeleteModalOpen(false);
                setVehicleToDelete(null);
              }}
            >
              إلغاء
            </Button>
            <Button
              type="button"
              variant="danger"
              isLoading={isSubmitting}
              onClick={handleConfirmDelete}
            >
              تأكيد الحذف النهائي
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

