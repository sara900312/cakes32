import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/data/products';
import CakeReservationModal from './CakeReservationModal';
import { useStoreStatusDisplay } from '@/hooks/useStoreStatusDisplay';
import { useGlobalReservationStatus } from '@/hooks/useGlobalReservationStatus';

const CakeCard = ({ cake, index = 0 }) => {
  const navigate = useNavigate();
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showReservationModal, setShowReservationModal] = useState(false);
  const storeStatus = useStoreStatusDisplay();
  const globalReservationStatus = useGlobalReservationStatus();

  if (!cake) {
    return null;
  }

  const handleImageError = () => {
    setImageError(true);
    setImageLoaded(true);
  };

  const handleImageLoad = () => {
    setImageLoaded(true);
  };

  // If there's no image, mark as loaded to show content
  React.useEffect(() => {
    if (!cake.image) {
      setImageLoaded(true);
    }
  }, [cake.image]);

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.3,
          delay: index * 0.05,
        }}
        className="flex flex-col h-full bg-amber-50 rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1"
      >
        {/* Image Container */}
        {cake.image && (
          <div className="relative w-full bg-gradient-to-br from-amber-100 to-amber-50 overflow-hidden" style={{ aspectRatio: "1 / 1" }}>
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="text-center">
                  <div className="inline-block w-10 h-10 rounded-full border-3 border-amber-200 border-t-amber-700 animate-spin"></div>
                  <p className="text-xs text-amber-700 mt-2">جاري التحميل...</p>
                </div>
              </div>
            )}

            {!imageError ? (
              <img
                src={cake.image}
                alt={cake.name_en || cake.name}
                onError={handleImageError}
                onLoad={handleImageLoad}
                className={`w-full h-full object-contain p-4 transition-opacity duration-300 ${
                  !imageLoaded ? 'opacity-0' : 'opacity-100'
                }`}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-4">
                <div className="text-5xl mb-2">🍰</div>
                <p className="text-xs text-gray-600 text-center font-medium">{cake.name_en || cake.name}</p>
              </div>
            )}
          </div>
        )}

        {/* Placeholder when no image */}
        {!cake.image && (
          <div className="w-full bg-gradient-to-br from-amber-100 to-amber-50 overflow-hidden flex flex-col items-center justify-center p-4" style={{ aspectRatio: "1 / 1" }}>
            <div className="text-5xl mb-2">🍰</div>
            <p className="text-xs text-gray-600 text-center font-medium">{cake.name_en || cake.name}</p>
          </div>
        )}

        {/* Content Container */}
        {imageLoaded && (
          <div className="flex flex-col flex-1 p-4">
            {/* Cake Name */}
            <h3 className="text-base font-bold text-amber-900 mb-2 line-clamp-2">
              {cake.name_en || cake.name}
            </h3>

            {/* Description */}
            {cake.description && (
              <p className="text-sm text-amber-700/70 mb-3 line-clamp-2">
                {cake.description}
              </p>
            )}

            {/* Price */}
            <div className="mb-4 mt-auto">
              <p className="text-lg font-bold text-amber-700">
                {formatPrice(cake.base_price || cake.price)}
              </p>
              {cake.max_quantity && (
                <p className="text-xs text-amber-700/60 mt-1">
                  حد أقصى: {cake.max_quantity} حصة
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={() => navigate(`/cake/${cake.id}`)}
                variant="outline"
                className="border-amber-700/30 text-amber-700 hover:bg-amber-700/10 hover:border-amber-700/60 font-bold rounded-lg flex items-center justify-center gap-1.5 py-2.5 transition-all"
              >
                <ImageIcon className="h-4 w-4" />
                <span className="hidden sm:inline">عرض</span>
              </Button>

              <div className="relative group">
                <Button
                  onClick={() => {
                    if (storeStatus.isOpen && !globalReservationStatus.isDisabled) {
                      setShowReservationModal(true);
                    }
                  }}
                  disabled={!storeStatus.isOpen || globalReservationStatus.isDisabled}
                  className={`w-full font-bold rounded-lg flex items-center justify-center gap-1.5 py-2.5 transition-all ${
                    storeStatus.isOpen && !globalReservationStatus.isDisabled
                      ? 'gradient-bg text-white hover:opacity-90'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed opacity-60'
                  }`}
                >
                  <Calendar className="h-4 w-4" />
                  <span className="hidden sm:inline">احجز</span>
                </Button>

                {/* Tooltip when button is disabled */}
                {(!storeStatus.isOpen || globalReservationStatus.isDisabled) && (
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 p-2 bg-amber-900 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 shadow-lg">
                    <div className="flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {globalReservationStatus.isDisabled
                        ? 'تم اكتمال الحجوزات اليوم'
                        : !storeStatus.isOpen
                        ? storeStatus.buttonTooltip || 'المتجر مغلق'
                        : null
                      }
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        )}
      </motion.div>

      {/* Reservation Modal */}
      {showReservationModal && (
        <CakeReservationModal
          cake={cake}
          isOpen={showReservationModal}
          onClose={() => setShowReservationModal(false)}
        />
      )}
    </>
  );
};

export default React.memo(CakeCard);
