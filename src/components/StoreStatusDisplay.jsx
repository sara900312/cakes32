import React from 'react';
import { Clock, AlertCircle, CheckCircle, MapPin } from 'lucide-react';
import { useStoreConfig } from '@/hooks/useStoreConfig';
import { useGlobalReservationStatus } from '@/hooks/useGlobalReservationStatus';
import { formatTimeDisplay, getDayNameAr } from '@/lib/storeConfigService';

const StoreStatusDisplay = ({ showDetails = true, compact = false }) => {
  const { config, isOpen, nextOpeningTime, isLoading } = useStoreConfig();
  const globalReservationStatus = useGlobalReservationStatus();

  if (isLoading || !config) {
    return (
      <div className="text-center py-2">
        <div className="inline-block w-6 h-6 rounded-full border-2 border-amber-200 border-t-amber-700 animate-spin"></div>
      </div>
    );
  }

  // Format opening hours
  const openingHours = `${formatTimeDisplay(config.open_time)} - ${formatTimeDisplay(config.close_time)}`;
  
  // Get open days as comma-separated names
  const openDaysNames = config.open_days.map(day => getDayNameAr(day)).join(', ');

  // Format next opening time
  let nextOpeningText = '';
  if (!isOpen && nextOpeningTime) {
    const today = new Date();
    const isTomorrow = nextOpeningTime.toDateString() !== today.toDateString();
    const timeString = `${String(nextOpeningTime.getHours()).padStart(2, '0')}:${String(nextOpeningTime.getMinutes()).padStart(2, '0')}`;
    nextOpeningText = isTomorrow 
      ? `${getDayNameAr(nextOpeningTime.getDay())} at ${timeString}`
      : `Today at ${timeString}`;
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2">
          {isOpen ? (
            <>
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="text-sm font-semibold text-green-600">متاح الآن</span>
            </>
          ) : (
            <>
              <AlertCircle className="h-5 w-5 text-red-600" />
              <span className="text-sm font-semibold text-red-600">مغلق الآن</span>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-amber-50 to-amber-50 rounded-lg border border-amber-200 p-4">
      {/* Status Row */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {isOpen ? (
            <>
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="font-semibold text-green-600">متاح الآن للحجز</span>
            </>
          ) : (
            <>
              <AlertCircle className="h-5 w-5 text-red-600" />
              <span className="font-semibold text-red-600">مغلق للحجز</span>
            </>
          )}
        </div>
      </div>

      {showDetails && (
        <>
          {/* Hours Row */}
          <div className="flex items-start gap-2 mb-2">
            <Clock className="h-5 w-5 text-amber-700 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-amber-700/70">ساعات الحجز</p>
              <p className="text-sm font-semibold text-amber-900">{openingHours}</p>
            </div>
          </div>

          {/* Days Row */}
          <div className="flex items-start gap-2 mb-2">
            <MapPin className="h-5 w-5 text-amber-700 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-amber-700/70">أيام الحجز</p>
              <p className="text-sm font-semibold text-amber-900">{openDaysNames}</p>
            </div>
          </div>

          {/* Reservation Status Row */}
          {globalReservationStatus.totalLimit > 0 && !globalReservationStatus.isLoading && (
            <div className="flex items-start gap-2 mb-2">
              <AlertCircle className="h-5 w-5 text-amber-700 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-amber-700/70">حالة الحجوزات</p>
                <p className={`text-sm font-semibold ${
                  globalReservationStatus.isDisabled
                    ? 'text-red-600'
                    : globalReservationStatus.remainingToday <= 2
                    ? 'text-yellow-600'
                    : 'text-green-600'
                }`}>
                  {globalReservationStatus.isDisabled
                    ? 'لا توجد حجوزات متاحة اليوم'
                    : `متبقي ${globalReservationStatus.remainingToday} حجوزات اليوم`
                  }
                </p>
              </div>
            </div>
          )}

          {/* Next Opening Row */}
          {!isOpen && nextOpeningText && (
            <div className="mt-3 pt-3 border-t border-amber-200">
              <p className="text-sm text-amber-700/70">متابة الفتح</p>
              <p className="text-sm font-semibold text-amber-800">{nextOpeningText}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default StoreStatusDisplay;
