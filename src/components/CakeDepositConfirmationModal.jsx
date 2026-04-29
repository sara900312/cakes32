import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSupabase } from '@/contexts/SupabaseContext';
import { toast } from '@/components/ui/use-toast';
import { formatPrice } from '@/data/products';
import { createBookingConfirmation } from '@/lib/cakeService';

const CakeDepositConfirmationModal = ({ 
  isOpen, 
  onClose, 
  reservation, 
  cakeDetails 
}) => {
  const [depositAmount, setDepositAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { supabase } = useSupabase();

  // Initialize deposit amount when reservation changes
  React.useEffect(() => {
    if (cakeDetails?.base_price && !depositAmount) {
      const defaultDeposit = (cakeDetails.base_price / 2) * (reservation?.quantity || 1);
      setDepositAmount(defaultDeposit.toString());
    }
  }, [cakeDetails, reservation, depositAmount]);

  const handleConfirmDeposit = async () => {
    // Validation
    if (!depositAmount || parseFloat(depositAmount) <= 0) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال مبلغ عربون صحيح',
        variant: 'destructive',
      });
      return;
    }

    if (!paymentMethod) {
      toast({
        title: 'خطأ',
        description: 'يرجى اختيار طريقة الدفع',
        variant: 'destructive',
      });
      return;
    }

    try {
      setLoading(true);

      // Determine order type
      const isCustomOrder = !!reservation?.isCustomOrder;

      // Validate that we have an order ID
      if (!reservation?.id) {
        throw new Error('لم يتم العثور على معرّف الطلب');
      }

      // Build payload correctly - either reservation_id OR custom_order_id, never both
      const confirmationData = {
        deposit_amount: parseFloat(depositAmount),
        payment_method: paymentMethod,
        status: 'Pending',
      };

      if (isCustomOrder) {
        // Custom order: use custom_order_id, set reservation_id to null
        confirmationData.custom_order_id = reservation.id;
        confirmationData.reservation_id = null;
      } else {
        // Normal reservation: use reservation_id, set custom_order_id to null
        confirmationData.reservation_id = reservation.id;
        confirmationData.custom_order_id = null;
      }

      await createBookingConfirmation(confirmationData);

      // Show success state
      setSuccess(true);

      // Show success toast
      toast({
        title: 'تم إرسال العربون بنجاح ✅',
        description: 'سيتم التأكيد قريباً بعد مراجعة البيانات',
      });

      // Close modal after 2 seconds
      setTimeout(() => {
        setSuccess(false);
        onClose();
        // Reset form
        setDepositAmount('');
        setPaymentMethod('Bank Transfer');
      }, 2000);
    } catch (error) {
      console.error('Deposit confirmation error:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'حدث خطأ أثناء تأكيد العربون',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="sticky top-0 flex items-center justify-between p-6 border-b border-pink-100 bg-gradient-to-r from-pink-50 to-rose-50">
          <h2 className="text-xl font-bold text-[#FF2F92]">تأكيد الحجز ودفع العربون</h2>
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
                  تم إرسال العربون بنجاح ✅
                </h3>
                <p className="text-sm text-[#5A3E55]">
                  سيتم التأكيد قريباً بعد مراجعة بيانات التحويل
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Reservation Summary */}
              {cakeDetails && (
                <div className="bg-pink-50 rounded-lg p-4 mb-6 space-y-2">
                  <p className="text-sm text-[#5A3E55]">
                    <span className="font-semibold">الكيك:</span> {cakeDetails.name_en}
                  </p>
                  <p className="text-sm text-[#5A3E55]">
                    <span className="font-semibold">الكمية:</span> {reservation?.quantity || 1}
                  </p>
                  <p className="text-sm text-[#5A3E55]">
                    <span className="font-semibold">السعر الإجمالي:</span>{' '}
                    {formatPrice((cakeDetails.base_price || cakeDetails.price) * (reservation?.quantity || 1))}
                  </p>
                </div>
              )}

              {/* Deposit Amount */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-[#1A1A1A] mb-2">
                  مبلغ العربون
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full px-4 py-2.5 border border-pink-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF2F92] text-[#1A1A1A]"
                    placeholder="أدخل مبلغ العربون"
                    min="0"
                    step="0.01"
                  />
                  <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#5A3E55] font-semibold">
                    د.ع
                  </span>
                </div>
                <p className="text-xs text-[#5A3E55] mt-2">
                  السعر الافتراضي: نصف قيمة الحجز
                </p>
              </div>

              {/* Payment Method */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-[#1A1A1A] mb-2">
                  طريقة الدفع
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-4 py-2.5 border border-pink-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF2F92] text-[#1A1A1A] bg-white"
                >
                  <option value="Bank Transfer">تحويل بنكي</option>
                  <option value="Cash">دفع نقداً</option>
                  <option value="Credit Card">بطاقة ائتمان</option>
                  <option value="Other">أخرى</option>
                </select>
              </div>

              {/* Total Info */}
              <div className="bg-gradient-to-r from-pink-100 to-rose-100 rounded-lg p-4 mb-6">
                <p className="text-xs text-[#5A3E55] mb-1">مبلغ العربون المدفوع:</p>
                <p className="text-2xl font-bold text-[#FF2F92]">
                  {formatPrice(parseFloat(depositAmount) || 0)}
                </p>
                <p className="text-xs text-[#5A3E55] mt-2">
                  باقي المبلغ سيتم دفعه عند الاستلام
                </p>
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
              onClick={handleConfirmDeposit}
              disabled={loading}
              className="flex-1 bg-green-500 text-white hover:bg-green-600 font-bold transition-all"
            >
              {loading ? 'جاري المعالجة...' : '✅ تأكيد الحجز'}
            </Button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default CakeDepositConfirmationModal;
