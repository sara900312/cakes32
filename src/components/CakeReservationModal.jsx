import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Phone, User, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSupabase } from '@/contexts/SupabaseContext';
import { toast } from '@/components/ui/use-toast';
import { formatPrice } from '@/data/products';
import { useStoreStatusDisplay } from '@/hooks/useStoreStatusDisplay';
import { useReservationAvailabilityDisplay } from '@/hooks/useReservationAvailability';
import CakeDepositConfirmationModal from '@/components/CakeDepositConfirmationModal';
import { prepareReservationPayload } from '@/lib/reservationValidation';

const CakeReservationModal = ({ cake, isOpen, onClose }) => {
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [isWaitlist, setIsWaitlist] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [currentReservation, setCurrentReservation] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]); // Display validation errors
  const { supabase } = useSupabase();
  const storeStatus = useStoreStatusDisplay();
  const reservationStatus = useReservationAvailabilityDisplay();

  const handleReservation = async () => {
    // Clear previous validation errors
    setValidationErrors([]);

    // Check if store is open
    if (!storeStatus.isOpen) {
      toast({
        title: 'المتجر مغلق',
        description: storeStatus.buttonTooltip || 'لا يمكنك إجراء حجز في الوقت الحالي',
        variant: 'destructive',
      });
      return;
    }

    try {
      setLoading(true);

      // Prepare and validate the payload using our validation utility
      const payloadResult = prepareReservationPayload(
        {
          customerName,
          customerPhone,
          quantity,
          notes,
          isWaitlist,
          status: 'Pending',
        },
        cake
      );

      // If validation fails, show errors
      if (!payloadResult.success) {
        const errors = Array.isArray(payloadResult.error)
          ? payloadResult.error
          : [payloadResult.error];
        setValidationErrors(errors);

        toast({
          title: 'خطأ في البيانات',
          description: payloadResult.error,
          variant: 'destructive',
        });
        return;
      }

      // All validation passed, use the prepared payload
      const finalPayload = payloadResult.payload;

      console.log('📤 Sending reservation with validated payload:', {
        cake_id: typeof finalPayload.cake_id, // Should be 'number' (integer)
        user_id: typeof finalPayload.user_id, // Should be 'object' (null) or 'string' (UUID)
        quantity: typeof finalPayload.quantity, // Should be 'number' (integer)
        selected_options: typeof finalPayload.selected_options, // Should be 'object'
        status: typeof finalPayload.status, // Should be 'string'
      });

      // Insert the validated data into Supabase
      const { data, error } = await supabase
        .from('cake_reservations')
        .insert([finalPayload])
        .select();

      if (error) {
        console.error('❌ Supabase error:', error);
        throw new Error(
          error.message || 'حدث خطأ أثناء حفظ البيانات في قاعدة البيانات'
        );
      }

      if (!data || data.length === 0) {
        throw new Error('لم تتم معالجة الحجز بشكل صحيح');
      }

      console.log('✅ Reservation created successfully:', data[0]);

      // Store the reservation data for the deposit modal
      setCurrentReservation({
        id: data[0].id,
        quantity: finalPayload.quantity,
        cake_id: finalPayload.cake_id,
      });

      // Show deposit confirmation modal
      setShowDepositModal(true);

      // Show success toast
      toast({
        title: 'تم الحجز بنجاح! ✅',
        description: 'الآن يرجى تأكيد الحجز برفع العربون',
      });

      // Reset form
      setCustomerName('');
      setCustomerPhone('');
      setNotes('');
      setQuantity(1);
      setIsWaitlist(false);
    } catch (error) {
      console.error('❌ Reservation error:', error);
      const errorMessage = error.message || 'حدث خطأ أثناء محاولة الحجز';
      setValidationErrors([errorMessage]);

      toast({
        title: 'خطأ في الحجز',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDepositModalClose = () => {
    setShowDepositModal(false);
    setCurrentReservation(null);
    // Close both modals after deposit confirmation
    onClose();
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
        <div className="sticky top-0 flex items-center justify-between p-6 border-b border-amber-100 bg-gradient-to-r from-amber-50 to-amber-50">
          <h2 className="text-xl font-bold text-amber-800">احجز {cake.name_en}</h2>
          <button
            onClick={onClose}
            className="text-amber-700 hover:bg-amber-200/50 rounded-full p-1 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Validation Errors Alert */}
          {validationErrors.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 border border-red-300 rounded-lg p-4 flex gap-3"
            >
              <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-bold text-red-700 mb-2">خطأ في البيانات:</p>
                <ul className="text-sm text-red-600 space-y-1">
                  {validationErrors.map((error, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-red-600 font-bold">•</span>
                      <span>{error}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}

          {/* Store Status Alert */}
          {!storeStatus.isOpen && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex gap-2">
              <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-700">المتجر مغلق حالياً</p>
                <p className="text-xs text-red-600 mt-1">{storeStatus.hoursMessage}</p>
              </div>
            </div>
          )}

          {/* Reservation Status Alert */}
          {!reservationStatus.available && reservationStatus.displayInfo.showWaitlist && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-2">
              <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-700">{reservationStatus.displayInfo.message}</p>
                <p className="text-xs text-amber-600 mt-1">{reservationStatus.displayInfo.detailMessage}</p>
              </div>
            </div>
          )}

          {/* Cake Summary */}
          <div className="bg-amber-50 rounded-lg p-4 space-y-2">
            <p className="text-sm text-amber-700">
              <span className="font-semibold">الكيك:</span> {cake.name_en}
            </p>
            <p className="text-sm text-amber-700">
              <span className="font-semibold">السعر:</span> {formatPrice(cake.base_price || cake.price)}
            </p>
            <p className="text-xs text-amber-700/70">
              {cake.description}
            </p>
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-semibold text-amber-900 mb-2">
              الكمية (حد أقصى {cake.max_quantity})
            </label>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-10 h-10 rounded-lg border border-amber-300 text-amber-700 font-bold hover:bg-amber-50 transition-colors"
              >
                −
              </button>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Math.min(cake.max_quantity, Math.max(1, parseInt(e.target.value) || 1)))}
                className="flex-1 text-center px-3 py-2 border border-amber-300 rounded-lg font-semibold text-amber-900 focus:outline-none focus:ring-2 focus:ring-amber-700"
                min="1"
                max={cake.max_quantity}
              />
              <button
                onClick={() => setQuantity(Math.min(cake.max_quantity, quantity + 1))}
                className="w-10 h-10 rounded-lg border border-amber-300 text-amber-700 font-bold hover:bg-amber-50 transition-colors"
              >
                +
              </button>
            </div>
          </div>

          {/* Customer Name */}
          <div>
            <label className="block text-sm font-semibold text-amber-900 mb-2">
              اسمك
            </label>
            <div className="relative">
              <User className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-amber-400" />
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="أدخل اسمك"
                className="w-full pr-10 pl-4 py-2.5 border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700 text-amber-900 placeholder-amber-700/50"
              />
            </div>
          </div>

          {/* Customer Phone */}
          <div>
            <label className="block text-sm font-semibold text-amber-900 mb-2">
              رقم الهاتف
            </label>
            <div className="relative">
              <Phone className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-amber-400" />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="أدخل رقم الهاتف"
                className="w-full pr-10 pl-4 py-2.5 border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700 text-amber-900 placeholder-amber-700/50"
              />
            </div>
          </div>

          {/* Waitlist Option - if reservations are full */}
          {!reservationStatus.available && reservationStatus.displayInfo.showWaitlist && (
            <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isWaitlist}
                  onChange={(e) => setIsWaitlist(e.target.checked)}
                  className="w-4 h-4 accent-amber-600 rounded"
                />
                <div>
                  <p className="text-sm font-semibold text-amber-900">
                    الانضمام إلى قائمة الانتظار
                  </p>
                  <p className="text-xs text-amber-700 mt-0.5">
                    سيتم إخطارك فور توفر حجوزات جديدة
                  </p>
                </div>
              </label>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-amber-900 mb-2">
              ملاحظات (اختياري)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أضف ملاحظاتك..."
              className="w-full p-3 border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700 text-amber-900 placeholder-amber-700/50 resize-none h-24"
            />
          </div>

          {/* Info */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex gap-2">
            <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-blue-700">
              سيتم التواصل معك عبر الهاتف لتأكيد الحجز والحصول على المزيد من التفاصيل
            </p>
          </div>

          {/* Total Price */}
          <div className="bg-gradient-to-r from-amber-100 to-amber-100 rounded-lg p-4">
            <p className="text-sm text-amber-700 mb-1">الإجمالي:</p>
            <p className="text-2xl font-bold text-amber-800">
              {formatPrice((cake.base_price || cake.price) * quantity)}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 flex gap-3 p-6 border-t border-amber-100 bg-white">
          <Button
            onClick={onClose}
            variant="outline"
            className="flex-1 border-amber-300 text-amber-700 hover:bg-amber-50"
          >
            إلغاء
          </Button>
          <Button
            onClick={handleReservation}
            disabled={loading || !storeStatus.isOpen}
            className={`flex-1 font-bold transition-all ${
              storeStatus.isOpen
                ? isWaitlist && !reservationStatus.available
                  ? 'bg-amber-500 text-white hover:bg-amber-600'
                  : 'gradient-bg text-white hover:opacity-90'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {!storeStatus.isOpen
              ? 'المتجر مغلق'
              : loading
              ? 'جاري المعالجة...'
              : isWaitlist && !reservationStatus.available
              ? 'الانضمام لقائمة الانتظار'
              : 'تأكيد الحجز'}
          </Button>
        </div>
      </motion.div>

      {/* Deposit Confirmation Modal */}
      <CakeDepositConfirmationModal
        isOpen={showDepositModal}
        onClose={handleDepositModalClose}
        reservation={currentReservation}
        cakeDetails={cake}
      />
    </div>
  );
};

export default CakeReservationModal;
