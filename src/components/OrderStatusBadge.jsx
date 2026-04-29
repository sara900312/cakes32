import React from 'react';
import { cn } from '@/lib/utils';

/**
 * OrderStatusBadge Component
 * Displays order status with appropriate color and icon
 * Used in customer tracking and admin views
 */
export const OrderStatusBadge = ({ status, size = 'md', showLabel = true }) => {
  const getStatusConfig = (status) => {
    switch (status) {
      case 'Confirmed':
        return {
          icon: '✅',
          label: 'تم تأكيد الطلب',
          label_en: 'Confirmed',
          bgColor: 'bg-green-100',
          textColor: 'text-green-700',
          badgeClass: 'badge-confirmed',
        };
      case 'Pending':
        return {
          icon: '⏳',
          label: 'قيد الانتظار',
          label_en: 'Pending',
          bgColor: 'bg-yellow-100',
          textColor: 'text-yellow-700',
          badgeClass: 'badge-pending',
        };
      case 'Rejected':
        return {
          icon: '❌',
          label: 'تم رفض الطلب',
          label_en: 'Rejected',
          bgColor: 'bg-red-100',
          textColor: 'text-red-700',
          badgeClass: 'badge-rejected',
        };
      case 'Waitlist':
        return {
          icon: '⏸️',
          label: 'قائمة انتظار',
          label_en: 'Waitlist',
          bgColor: 'bg-blue-100',
          textColor: 'text-blue-700',
          badgeClass: 'badge-waitlist',
        };
      default:
        return {
          icon: '❓',
          label: status,
          label_en: status,
          bgColor: 'bg-gray-100',
          textColor: 'text-gray-700',
          badgeClass: 'badge-default',
        };
    }
  };

  const config = getStatusConfig(status);

  const getSizeClass = () => {
    switch (size) {
      case 'sm':
        return 'px-2 py-1 text-xs';
      case 'lg':
        return 'px-4 py-2 text-base';
      default: // md
        return 'px-3 py-1.5 text-sm';
    }
  };

  if (!showLabel) {
    return <span className="text-xl">{config.icon}</span>;
  }

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-full font-medium',
        getSizeClass(),
        config.bgColor,
        config.textColor,
        config.badgeClass
      )}
    >
      <span>{config.icon}</span>
      <span>{config.label}</span>
    </div>
  );
};

/**
 * OrderStatusBadgeEn Component
 * English version of OrderStatusBadge
 */
export const OrderStatusBadgeEn = ({ status, size = 'md', showLabel = true }) => {
  const config = {
    Confirmed: { icon: '✅', label: 'Confirmed', color: 'bg-green-100 text-green-700' },
    Pending: { icon: '⏳', label: 'Pending', color: 'bg-yellow-100 text-yellow-700' },
    Rejected: { icon: '❌', label: 'Rejected', color: 'bg-red-100 text-red-700' },
    Waitlist: { icon: '⏸️', label: 'Waitlist', color: 'bg-blue-100 text-blue-700' },
  }[status] || { icon: '❓', label: status, color: 'bg-gray-100 text-gray-700' };

  const getSizeClass = () => {
    switch (size) {
      case 'sm':
        return 'px-2 py-1 text-xs';
      case 'lg':
        return 'px-4 py-2 text-base';
      default:
        return 'px-3 py-1.5 text-sm';
    }
  };

  if (!showLabel) {
    return <span className="text-xl">{config.icon}</span>;
  }

  return (
    <div className={cn('inline-flex items-center gap-2 rounded-full font-medium', getSizeClass(), config.color)}>
      <span>{config.icon}</span>
      <span>{config.label}</span>
    </div>
  );
};

export default OrderStatusBadge;
