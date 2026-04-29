import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, Save, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import { storeConfigAPI } from '@/lib/storeAdminService';

const AdminSettingsPage = () => {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    store_open: true,
    open_time: '08:00',
    close_time: '22:00',
    max_per_cake: 6,
    global_max_reservations: 0,
  });
  const [unsavedChanges, setUnsavedChanges] = useState(false);

  // Fetch current configuration
  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const data = await storeConfigAPI.getConfig();
      setConfig(data);
      setFormData({
        store_open: data.store_open ?? true,
        open_time: data.open_time || '08:00',
        close_time: data.close_time || '22:00',
        max_per_cake: data.max_per_cake || 6,
        global_max_reservations: data.global_max_reservations || 0,
      });
    } catch (error) {
      console.error('Error fetching config:', error);
      toast({
        title: 'خطأ',
        description: 'فشل تحميل الإعدادات',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    setUnsavedChanges(true);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await storeConfigAPI.updateConfig(formData);
      setConfig(formData);
      setUnsavedChanges(false);
      toast({
        title: 'نجح',
        description: 'تم حفظ الإعدادات بنجاح',
      });
    } catch (error) {
      console.error('Error saving config:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'فشل حفظ الإعدادات',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (config) {
      setFormData({
        store_open: config.store_open ?? true,
        open_time: config.open_time || '08:00',
        close_time: config.close_time || '22:00',
        max_per_cake: config.max_per_cake || 6,
        global_max_reservations: config.global_max_reservations || 0,
      });
      setUnsavedChanges(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-rose-50 flex items-center justify-center px-4">
        <div className="text-center">
          <Loader className="w-12 h-12 text-[#FF2F92] animate-spin mx-auto mb-4" />
          <p className="text-[#5A3E55] font-medium">جاري تحميل الإعدادات...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-rose-50">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <Settings className="w-8 h-8 text-[#FF2F92]" />
            <h1 className="text-3xl font-bold text-[#1A1A1A]">إعدادات المتجر</h1>
          </div>
          <p className="text-[#5A3E55] text-lg">إدارة إعدادات المتجر والحجوزات</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-6"
        >
          {/* Global Max Reservations Section */}
          <Card className="p-6 border border-pink-200">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-[#FF2F92] flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                الحد الأقصى للحجوزات اليومية
              </h2>
              <p className="text-sm text-[#5A3E55] mt-1">
                تحديد إجمالي عدد الحجوزات المسموحة يومياً للمتجر
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-blue-800">
                <strong>ملاحظة:</strong> عندما يتم الوصول إلى هذا الحد، سيتم تعطيل جميع أزرار الحجز في المتجر بغض النظر عن حالة الكيكات الفردية.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#5A3E55] mb-2">
                  الحد الأقصى للحجوزات
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    value={formData.global_max_reservations}
                    onChange={(e) => handleInputChange('global_max_reservations', parseInt(e.target.value) || 0)}
                    className="flex-1 px-4 py-2 rounded-lg border border-[#FF2F92]/30 focus:outline-none focus:ring-2 focus:ring-[#FF2F92]"
                  />
                  <span className="text-[#5A3E55] font-semibold">حجز/يوم</span>
                </div>
                {formData.global_max_reservations === 0 && (
                  <p className="text-xs text-orange-600 mt-2">
                    ⚠️ القيمة 0 = النظام معطل (لا توجد حدود)
                  </p>
                )}
              </div>

              {/* Status preview */}
              <div className="bg-gradient-to-r from-pink-50 to-rose-50 rounded-lg p-4 border border-pink-200">
                <p className="text-sm font-semibold text-[#5A3E55] mb-3">معاينة الحالة:</p>
                <div className="space-y-2 text-sm">
                  {formData.global_max_reservations === 0 ? (
                    <p className="text-gray-600">النظام معطل - لا يوجد حد أقصى للحجوزات</p>
                  ) : (
                    <>
                      <p className="text-gray-700">
                        <strong>الحد الأقصى:</strong> {formData.global_max_reservations} حجز/يوم
                      </p>
                      <p className="text-gray-600 text-xs">
                        سيتم عرض شريط تقدم أعلى صفحة المنتجات عند تفعيل هذا الحد
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* Max Per Cake Section */}
          <Card className="p-6 border border-pink-200">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-[#FF2F92] flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                الحد الأقصى للحجوزات لكل كيكة
              </h2>
              <p className="text-sm text-[#5A3E55] mt-1">
                الحد الأقصى الافتراضي لحجوزات كل كيكة
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#5A3E55] mb-2">
                  الحد الأقصى
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    value={formData.max_per_cake}
                    onChange={(e) => handleInputChange('max_per_cake', parseInt(e.target.value) || 1)}
                    className="flex-1 px-4 py-2 rounded-lg border border-[#FF2F92]/30 focus:outline-none focus:ring-2 focus:ring-[#FF2F92]"
                  />
                  <span className="text-[#5A3E55] font-semibold">حجز/كيكة</span>
                </div>
                <p className="text-xs text-gray-600 mt-2">
                  يمكن تجاوز هذا القيمة لكل كيكة بشكل منفصل
                </p>
              </div>
            </div>
          </Card>

          {/* Store Hours Section */}
          <Card className="p-6 border border-pink-200">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-[#FF2F92] flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                ساعات العمل
              </h2>
              <p className="text-sm text-[#5A3E55] mt-1">
                وقت فتح وإغلاق المتجر للحجوزات
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#5A3E55] mb-2">
                    وقت الفتح
                  </label>
                  <input
                    type="time"
                    value={formData.open_time}
                    onChange={(e) => handleInputChange('open_time', e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-[#FF2F92]/30 focus:outline-none focus:ring-2 focus:ring-[#FF2F92]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#5A3E55] mb-2">
                    وقت الإغلاق
                  </label>
                  <input
                    type="time"
                    value={formData.close_time}
                    onChange={(e) => handleInputChange('close_time', e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-[#FF2F92]/30 focus:outline-none focus:ring-2 focus:ring-[#FF2F92]"
                  />
                </div>
              </div>
            </div>
          </Card>

          {/* Store Status Section */}
          <Card className="p-6 border border-pink-200">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-[#FF2F92] flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                حالة المتجر
              </h2>
              <p className="text-sm text-[#5A3E55] mt-1">
                تفعيل أو تعطيل الحجوزات في المتجر
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => handleInputChange('store_open', true)}
                  className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-all ${
                    formData.store_open
                      ? 'bg-green-100 text-green-700 border-2 border-green-500'
                      : 'bg-gray-100 text-gray-700 border-2 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  🟢 مفتوح
                </button>
                <button
                  onClick={() => handleInputChange('store_open', false)}
                  className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-all ${
                    !formData.store_open
                      ? 'bg-red-100 text-red-700 border-2 border-red-500'
                      : 'bg-gray-100 text-gray-700 border-2 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  🔴 مغلق
                </button>
              </div>
            </div>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-6 border-t border-gray-200">
            <Button
              onClick={handleSave}
              disabled={!unsavedChanges || saving}
              className={`flex-1 py-3 font-bold rounded-lg flex items-center justify-center gap-2 transition-all ${
                unsavedChanges && !saving
                  ? 'gradient-bg text-white hover:opacity-90'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {saving ? (
                <>
                  <Loader className="w-4 h-4 animate-spin" />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  حفظ التغييرات
                </>
              )}
            </Button>
            <Button
              onClick={handleCancel}
              disabled={!unsavedChanges || saving}
              variant="outline"
              className={`flex-1 py-3 font-bold rounded-lg transition-all ${
                unsavedChanges && !saving
                  ? 'border-[#FF2F92]/30 text-[#FF2F92] hover:bg-[#FF2F92]/10'
                  : 'border-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              إلغاء
            </Button>
          </div>

          {unsavedChanges && (
            <div className="flex items-center gap-2 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <AlertCircle className="w-5 h-5 text-yellow-600" />
              <p className="text-sm text-yellow-800">
                لديك تغييرات لم يتم حفظها. اضغط على حفظ التغييرات لتطبيقها.
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default AdminSettingsPage;
