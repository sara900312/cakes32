import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

/**
 * Hook to fetch and manage global reservation status
 * Calculates the number of reservations made today and remaining quota
 */
export const useGlobalReservationStatus = (refreshInterval = 30000) => {
  const [status, setStatus] = useState({
    totalLimit: 0,
    reservedToday: 0,
    remainingToday: 0,
    percentageUsed: 0,
    isLoading: true,
    error: null,
    isDisabled: false,
  });
  const [refetchTrigger, setRefetchTrigger] = useState(0);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchStatus = async (attempt = 0) => {
      // Check if supabase client is available
      if (!supabase) {
        if (isMounted) {
          setStatus(prev => ({
            ...prev,
            isLoading: false,
            error: 'Supabase client not initialized',
          }));
        }
        return;
      }

      try {
        if (isMounted) {
          setStatus(prev => ({ ...prev, isLoading: true, error: null }));
        }

        // Get today's date boundaries
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000 - 1);
        const todayStartISO = todayStart.toISOString();
        const todayEndISO = todayEnd.toISOString();

        // Fetch store schedule to get max_reservations
        // Use limit(1) without .single() to handle empty table gracefully
        const { data: scheduleDataArray, error: scheduleError } = await supabase
          .from('cake_store_schedule')
          .select('max_reservations')
          .limit(1);

        if (scheduleError) {
          throw scheduleError;
        }

        // Extract the first row if it exists
        const scheduleData = scheduleDataArray && scheduleDataArray.length > 0 ? scheduleDataArray[0] : null;
        const totalLimit = scheduleData?.max_reservations || 0;

        // Count both regular reservations AND custom orders for today (Pending or Confirmed only)
        // Regular reservations
        const { data: reservationsData, error: reservationsError } = await supabase
          .from('cake_reservations')
          .select('id', { count: 'exact' })
          .in('status', ['Pending', 'Confirmed'])
          .gte('created_at', todayStartISO)
          .lt('created_at', todayEndISO);

        if (reservationsError) {
          throw reservationsError;
        }

        // Custom orders
        const { data: customOrdersData, error: customOrdersError, count: customOrdersCount } = await supabase
          .from('custom_orders')
          .select('id', { count: 'exact' })
          .in('status', ['Pending', 'Confirmed'])
          .gte('created_at', todayStartISO)
          .lt('created_at', todayEndISO);

        if (customOrdersError) {
          throw customOrdersError;
        }

        // Total count: regular reservations + custom orders
        const reservedToday = (reservationsData?.length || 0) + (customOrdersCount || 0);
        const remainingToday = Math.max(0, totalLimit - reservedToday);
        const percentageUsed = totalLimit > 0 ? Math.round((reservedToday / totalLimit) * 100) : 0;
        const isDisabled = remainingToday === 0 && totalLimit > 0;

        if (isMounted) {
          setStatus({
            totalLimit,
            reservedToday,
            remainingToday,
            percentageUsed,
            isLoading: false,
            error: null,
            isDisabled,
          });
          setRetryCount(0);
        }
      } catch (error) {
        // Retry logic for network errors
        const isNetworkError = error?.message?.includes('Failed to fetch') ||
                               error?.message?.includes('network') ||
                               error?.message?.includes('offline');

        if (isNetworkError && attempt < 2) {
          // Retry after a short delay (exponential backoff: 2s, 4s)
          // Don't log during retries to avoid console spam
          setTimeout(() => {
            if (isMounted) {
              fetchStatus(attempt + 1);
            }
          }, 1000 * Math.pow(2, attempt));
        } else {
          // Only log after retries are exhausted
          if (attempt >= 2 || !isNetworkError) {
            console.debug('Error fetching global reservation status:', error?.message || error);
          }

          if (isMounted) {
            setStatus(prev => ({
              ...prev,
              isLoading: false,
              error: error.message || 'Failed to fetch reservation status',
            }));
          }
        }
      }
    };

    fetchStatus();

    // Set up automatic refresh interval
    if (refreshInterval > 0) {
      const intervalId = setInterval(() => fetchStatus(), refreshInterval);
      return () => {
        isMounted = false;
        clearInterval(intervalId);
      };
    }

    return () => {
      isMounted = false;
    };
  }, [refreshInterval, refetchTrigger]);

  // Function to manually trigger a refresh
  const refetch = () => {
    setRefetchTrigger(prev => prev + 1);
  };

  return {
    ...status,
    refetch,
  };
};
