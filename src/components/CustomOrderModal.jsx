import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Upload, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSupabase } from '@/contexts/SupabaseContext';
import { toast } from '@/components/ui/use-toast';
import CakeDepositConfirmationModal from '@/components/CakeDepositConfirmationModal';

const CustomOrderModal = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    description: '',
    image: null,
  });

  const [imagePreview, setImagePreview] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [customOrder, setCustomOrder] = useState(null);

  const { supabase } = useSupabase();

  const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/jpg'];
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  const validateImage = (file) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return 'صيغة الصورة غير مدعومة. استخدم JPG أو PNG';
    }
    if (file.size > MAX_FILE_SIZE) {
      return 'حجم الصورة يجب أن يكون أقل من 5MB';
    }
    return null;
  };

  const handleImageChange = (file) => {
    const error = validateImage(file);
    if (error) {
      setErrors(prev => ({ ...prev, image: error }));
      return;
    }

    setFormData(prev => ({ ...prev, image: file }));
    setErrors(prev => ({ ...prev, image: '' }));

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleImageChange(files[0]);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'الاسم مطلوب';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'رقم الهاتف مطلوب';
    } else if (!/^[0-9+\-\s()]*$/.test(formData.phone)) {
      newErrors.phone = 'رقم الهاتف غير صحيح';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'وصف الكيك مطلوب';
    } else if (formData.description.trim().length < 10) {
      newErrors.description = 'الوصف يجب أن يكون على الأقل 10 أحرف';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast({
        title: 'خطأ في البيانات',
        description: 'يرجى التحقق من البيانات المدخلة',
        variant: 'destructive',
      });
      return;
    }

    try {
      setLoading(true);

      let imagePath = null;

      // Upload image if provided
      if (formData.image) {
        const fileName = `${Date.now()}_${formData.image.name}`;
        const { data, error: uploadError } = await supabase.storage
          .from('custom-orders')
          .upload(`images/${fileName}`, formData.image);

        if (uploadError) {
          throw new Error('فشل رفع الصورة: ' + uploadError.message);
        }

        imagePath = data.path;
      }

      // Create custom order record ONLY
      const { data: orderData, error: insertError } = await supabase
        .from('custom_orders')
        .insert([
          {
            customer_name: formData.name,
            customer_phone: formData.phone,
            customer_address: formData.address || null,
            description: formData.description,
            image_path: imagePath,
            status: 'Pending',
          },
        ])
        .select();

      if (insertError) {
        throw new Error(insertError.message);
      }

      setSuccess(true);
      setCustomOrder({
        id: orderData[0].id,
        ...formData,
      });

      toast({
        title: 'تم إرسال طلبك بنجاح ✅',
        description: 'سيتم التواصل معك قريباً لتأكيد الطلب',
      });

      // Move to deposit confirmation after 1.5 seconds
      setTimeout(() => {
        setShowDepositModal(true);
      }, 1500);
    } catch (error) {
      console.error('Error submitting custom order:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'حدث خطأ أثناء إرسال الطلب',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleModalClose = () => {
    if (showDepositModal) {
      setShowDepositModal(false);
    } else {
      setSuccess(false);
      onClose();
      // Reset form
      setFormData({ name: '', phone: '', address: '', description: '', image: null });
      setImagePreview(null);
      setErrors({});
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="sticky top-0 flex items-center justify-between p-6 border-b border-pink-100 bg-gradient-to-r from-pink-50 to-rose-50">
            <h2 className="text-2xl font-bold text-[#FF2F92]">🎂 طلب خاص</h2>
            {!success && (
              <button
                onClick={onClose}
                className="text-[#5A3E55] hover:bg-pink-200/50 rounded-full p-1 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Content */}
          <div className="p-6">
            {success ? (
              // Success State
              <div className="space-y-4 text-center py-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 100 }}
                >
                  <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
                </motion.div>
                <div>
                  <h3 className="text-lg font-bold text-green-700 mb-2">
                    تم استقبال طلبك ✅
                  </h3>
                  <p className="text-sm text-[#5A3E55]">
                    سيتم التواصل معك قريباً لتأكيد التفاصيل والسعر
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Info Box */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 flex gap-3">
                  <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-blue-900">مثال على طلب خاص:</p>
                    <p className="text-xs text-blue-800 mt-1">
                      كيك عيد ميلاد بشكل سيارة، لون أزرق، كتابة اسم أحمد
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Name Field */}
                  <div>
                    <label className="block text-sm font-semibold text-[#1A1A1A] mb-2">
                      الاسم <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, name: e.target.value }));
                        if (errors.name) setErrors(prev => ({ ...prev, name: '' }));
                      }}
                      className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF2F92] text-[#1A1A1A] ${
                        errors.name ? 'border-red-500' : 'border-pink-300'
                      }`}
                      placeholder="أدخل اسمك الكامل"
                    />
                    {errors.name && (
                      <p className="text-red-500 text-xs mt-1">{errors.name}</p>
                    )}
                  </div>

                  {/* Phone Field */}
                  <div>
                    <label className="block text-sm font-semibold text-[#1A1A1A] mb-2">
                      رقم الهاتف <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, phone: e.target.value }));
                        if (errors.phone) setErrors(prev => ({ ...prev, phone: '' }));
                      }}
                      className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF2F92] text-[#1A1A1A] ${
                        errors.phone ? 'border-red-500' : 'border-pink-300'
                      }`}
                      placeholder="07XX XXX XXXX"
                    />
                    {errors.phone && (
                      <p className="text-red-500 text-xs mt-1">{errors.phone}</p>
                    )}
                  </div>

                  {/* Address Field */}
                  <div>
                    <label className="block text-sm font-semibold text-[#1A1A1A] mb-2">
                      العنوان <span className="text-gray-500">(اختياري)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) =>
                        setFormData(prev => ({ ...prev, address: e.target.value }))
                      }
                      className="w-full px-4 py-2.5 border border-pink-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF2F92] text-[#1A1A1A]"
                      placeholder="حي / شارع / رقم البيت"
                    />
                  </div>

                  {/* Description Field */}
                  <div>
                    <label className="block text-sm font-semibold text-[#1A1A1A] mb-2">
                      وصف الكيك <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, description: e.target.value }));
                        if (errors.description) setErrors(prev => ({ ...prev, description: '' }));
                      }}
                      className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF2F92] text-[#1A1A1A] resize-none ${
                        errors.description ? 'border-red-500' : 'border-pink-300'
                      }`}
                      rows="4"
                      placeholder="صف الكيك المطلوب بالتفاصيل (الشكل، اللون، الكتابة، ...)"
                    />
                    {errors.description && (
                      <p className="text-red-500 text-xs mt-1">{errors.description}</p>
                    )}
                  </div>

                  {/* Image Upload */}
                  <div>
                    <label className="block text-sm font-semibold text-[#1A1A1A] mb-2">
                      صورة الكيك <span className="text-gray-500">(اختياري)</span>
                    </label>
                    <div
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                      className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer ${
                        dragActive
                          ? 'border-[#FF2F92] bg-pink-50'
                          : 'border-pink-300 bg-pink-50/50'
                      } ${errors.image ? 'border-red-500' : ''}`}
                    >
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/jpg"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            handleImageChange(e.target.files[0]);
                          }
                        }}
                        className="hidden"
                        id="image-upload"
                      />
                      <label htmlFor="image-upload" className="cursor-pointer block">
                        <Upload className="h-8 w-8 text-[#FF2F92] mx-auto mb-2" />
                        <p className="text-sm font-semibold text-[#1A1A1A]">
                          اسحب الصورة هنا أو اضغط للاختيار
                        </p>
                        <p className="text-xs text-[#5A3E55] mt-1">
                          JPG أو PNG (أقل من 5MB)
                        </p>
                      </label>
                    </div>
                    {errors.image && (
                      <p className="text-red-500 text-xs mt-1">{errors.image}</p>
                    )}

                    {/* Image Preview */}
                    {imagePreview && (
                      <div className="mt-4">
                        <p className="text-xs text-[#5A3E55] mb-2">معاينة الصورة:</p>
                        <div className="relative inline-block">
                          <img
                            src={imagePreview}
                            alt="preview"
                            className="h-32 w-32 object-cover rounded-lg border-2 border-pink-300"
                          />
                          <button
                            onClick={() => {
                              setFormData(prev => ({ ...prev, image: null }));
                              setImagePreview(null);
                            }}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          {!success && (
            <div className="sticky bottom-0 flex gap-3 p-6 border-t border-pink-100 bg-white">
              <Button
                onClick={onClose}
                variant="outline"
                className="flex-1 border-pink-300 text-[#5A3E55] hover:bg-pink-50"
                disabled={loading}
              >
                إلغاء
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 bg-gradient-to-r from-[#FF2F92] to-[#FF1B6D] text-white hover:opacity-90 font-bold transition-all"
              >
                {loading ? 'جاري الإرسال...' : '📤 إرسال الطلب'}
              </Button>
            </div>
          )}

          {success && (
            <div className="p-6 border-t border-pink-100 bg-white">
              <Button
                onClick={handleModalClose}
                className="w-full bg-gradient-to-r from-[#FF2F92] to-[#FF1B6D] text-white hover:opacity-90 font-bold"
              >
                متابعة لدفع العربون
              </Button>
            </div>
          )}
        </motion.div>
      </div>

      {/* Deposit Modal */}
      {showDepositModal && customOrder && (
        <CakeDepositConfirmationModal
          isOpen={showDepositModal}
          onClose={onClose}
          reservation={{
            id: customOrder.id,
            quantity: 1,
            isCustomOrder: true,
          }}
          cakeDetails={{
            id: 0,
            name_en: 'Custom Order',
            name: customOrder.name,
            base_price: 50000, // Default deposit for custom orders
            price: 50000,
          }}
        />
      )}
    </>
  );
};

export default CustomOrderModal;
