import React from 'react';
import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { useGlobalReservationStatus } from '@/hooks/useGlobalReservationStatus';
import { cn } from '@/lib/utils';

/**
 * Global Reservation Status Component
 * Displays the daily global reservation quota and status
 * Shows at the top of the page above filters/products
 */
export const GlobalReservationStatus = () => {
  const status = useGlobalReservationStatus();

  // Show loading state
  if (status.isLoading) {
    return (
      <div className="sticky top-16 z-40 w-full border-b-2 bg-blue-50 border-blue-200">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="inline-block w-4 h-4 rounded-full border-2 border-blue-200 border-t-blue-500 animate-spin"></div>
            <div className="flex-1">
              <p className="font-semibold text-sm sm:text-base text-blue-700">
                جاري تحميل حالة الحجوزات...
              </p>
              <p className="text-xs sm:text-sm opacity-75 text-blue-700">
                Loading reservation status...
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show error state - only show if it's not a temporary network error or after retries
  if (status.error && !status.error.includes('network') && !status.error.includes('Failed to fetch')) {
    return (
      <div className="sticky top-16 z-40 w-full border-b-2 bg-orange-50 border-orange-200">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-orange-600" />
            <div className="flex-1">
              <p className="font-semibold text-sm sm:text-base text-orange-700">
                تعذر تحميل بيانات الحجوزات
              </p>
              <p className="text-xs sm:text-sm opacity-75 text-orange-700">
                Failed to load reservation data
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Don't show anything for temporary network errors - silently retry
  if (status.error && (status.error.includes('network') || status.error.includes('Failed to fetch'))) {
    return null;
  }

  // If global_max_reservations is not configured, show info message
  if (status.totalLimit === 0) {
    return (
      <div className="sticky top-16 z-40 w-full border-b-2 bg-gray-50 border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-gray-600" />
            <div className="flex-1">
              <p className="font-semibold text-sm sm:text-base text-gray-700">
                نظام الحجوزات غير مفعّل حالياً
              </p>
              <p className="text-xs sm:text-sm opacity-75 text-gray-700">
                Reservation system not configured
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Determine color based on percentage
  const getColorScheme = () => {
    if (status.isDisabled) {
      return {
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        barColor: 'bg-red-500',
        textColor: 'text-red-700',
        badgeColor: 'bg-red-100 text-red-800',
        icon: XCircle,
      };
    }
    
    if (status.percentageUsed <= 50) {
      return {
        bgColor: 'bg-green-50',
        borderColor: 'border-green-200',
        barColor: 'bg-green-500',
        textColor: 'text-green-700',
        badgeColor: 'bg-green-100 text-green-800',
        icon: CheckCircle2,
      };
    }
    
    return {
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      barColor: 'bg-yellow-500',
      textColor: 'text-yellow-700',
      badgeColor: 'bg-yellow-100 text-yellow-800',
      icon: AlertCircle,
    };
  };

  const colorScheme = getColorScheme();
  const Icon = colorScheme.icon;

  // Get status text
  const getStatusText = () => {
    if (status.isDisabled) {
      return {
        ar: '❌ لا توجد حجوزات متاحة اليوم',
        en: '❌ No reservations available today',
      };
    }

    if (status.remainingToday <= 2) {
      return {
        ar: `متبقي ${status.remainingToday} حجوزات فقط`,
        en: `Only ${status.remainingToday} reservations left`,
      };
    }

    return {
      ar: `متبقي ${status.remainingToday} حجوزات اليوم`,
      en: `${status.remainingToday} reservations available today`,
    };
  };

  const statusText = getStatusText();

  return (
    <div
      className={cn(
        'sticky top-16 z-40 w-full border-b-2',
        colorScheme.bgColor,
        colorScheme.borderColor
      )}
    >
      <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6">
        {/* Main content container */}
        <div className="flex flex-col gap-3">
          {/* Header with icon and status text */}
          <div className="flex items-center gap-3">
            <Icon className="w-5 h-5 flex-shrink-0" />
            
            <div className="flex-1">
              <p className={cn('font-semibold text-sm sm:text-base', colorScheme.textColor)}>
                {statusText.ar}
              </p>
              <p className={cn('text-xs sm:text-sm opacity-75', colorScheme.textColor)}>
                {statusText.en}
              </p>
            </div>

            {/* Reservation count badge */}
            <div className={cn('px-3 py-1 rounded-full text-sm font-medium flex-shrink-0', colorScheme.badgeColor)}>
              {status.reservedToday} / {status.totalLimit}
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className={cn('h-full transition-all duration-300', colorScheme.barColor)}
              style={{ width: `${status.percentageUsed}%` }}
              role="progressbar"
              aria-valuenow={status.percentageUsed}
              aria-valuemin="0"
              aria-valuemax="100"
              aria-label={`Reservation quota: ${status.percentageUsed}% used`}
            />
          </div>

          {/* Additional info text */}
          <p className={cn('text-xs opacity-60', colorScheme.textColor)}>
            {status.reservedToday} من أصل {status.totalLimit} حجز تم استخدامهم اليوم
          </p>
        </div>
      </div>
    </div>
  );
};

export default GlobalReservationStatus;
