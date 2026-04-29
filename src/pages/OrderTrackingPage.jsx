import React, { useState, useEffect } from 'react';
import { Search, Loader2, AlertCircle, Calendar, Phone, Package } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { OrderStatusBadge } from '@/components/OrderStatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/use-toast';
import { formatPrice } from '@/data/products';

/**
 * Order Tracking Page
 * Allows customers to search and track their orders by phone number
 * Works with both regular reservations and custom orders
 */
const OrderTrackingPage = () => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [orderId, setOrderId] = useState('');
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!phoneNumber.trim()) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال رقم الهاتف',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    setError(null);
    setSearchPerformed(true);

    try {
      const results = [];

      // Search regular reservations by phone (stored in selected_options)
      const { data: reservations, error: reservationError } = await supabase
        .from('cake_reservations')
        .select(`
          id,
          quantity,
          status,
          created_at,
          confirmed_at,
          selected_options,
          cakes(id, name_ar, name_en, base_price, image)
        `)
        .order('created_at', { ascending: false });

      if (reservationError) throw reservationError;

      // Filter by phone from selected_options
      const filteredReservations = (reservations || []).filter(res => {
        const customerPhone = res.selected_options?.customer_phone || '';
        return customerPhone.includes(phoneNumber) || (orderId && res.id.toString() === orderId);
      });

      results.push(
        ...filteredReservations.map(res => ({
          id: res.id,
          type: 'reservation',
          orderType: 'regular',
          name: res.selected_options?.customer_name || 'الزبون',
          phone: res.selected_options?.customer_phone || '-',
          cakeName: res.cakes?.name_ar || '-',
          cakeNameEn: res.cakes?.name_en || '-',
          quantity: res.quantity,
          status: res.status,
          createdAt: res.created_at,
          confirmedAt: res.confirmed_at,
          price: res.cakes?.base_price,
        }))
      );

      // Search custom orders by phone
      const { data: customOrders, error: customError } = await supabase
        .from('custom_orders')
        .select(`
          id,
          customer_name,
          customer_phone,
          description,
          image_path,
          status,
          created_at
        `)
        .order('created_at', { ascending: false });

      if (customError) throw customError;

      // Filter by phone number
      const filteredCustom = (customOrders || []).filter(order => {
        return order.customer_phone.includes(phoneNumber) || (orderId && order.id.toString() === orderId);
      });

      results.push(
        ...filteredCustom.map(order => ({
          id: order.id,
          type: 'custom',
          orderType: 'custom',
          name: order.customer_name,
          phone: order.customer_phone,
          description: order.description,
          image_path: order.image_path,
          status: order.status,
          createdAt: order.created_at,
          cakeName: '🎂 طلب خاص',
          cakeNameEn: 'Custom Order',
        }))
      );

      if (results.length === 0) {
        setError('لم يتم العثور على طلبات بهذا الرقم');
      } else {
        setOrders(results);
      }
    } catch (err) {
      console.error('Error searching orders:', err);
      setError('حدث خطأ أثناء البحث عن الطلبات');
      toast({
        title: 'خطأ',
        description: 'حدث خطأ أثناء البحث',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusDescription = (status) => {
    switch (status) {
      case 'Confirmed':
        return 'تم تأكيد طلبك وتم الموافقة عليه. سيكون جاهزاً في الوقت المحدد.';
      case 'Pending':
        return 'طلبك قيد المراجعة. يرجى الانتظار لتأكيد الطلب من قبل فريقنا.';
      case 'Rejected':
        return 'تم رفض طلبك. يرجى التواصل معنا للمزيد من المعلومات.';
      case 'Waitlist':
        return 'طلبك في قائمة الانتظار. سيتم إخطارك عند توفر الكيك.';
      default:
        return '-';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50 to-white pt-24 pb-12">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#5A3E55] mb-2">
            تتبع طلبك 📦
          </h1>
          <p className="text-gray-600">ابحث عن طلبك باستخدام رقم الهاتف</p>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSearch} className="mb-8">
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="space-y-4">
              {/* Phone Input */}
              <div>
                <label className="block text-sm font-semibold text-[#5A3E55] mb-2">
                  رقم الهاتف <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <Input
                    type="tel"
                    placeholder="07XX XXX XXXX"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    type="submit"
                    disabled={loading}
                    className="bg-gradient-to-r from-[#FF2F92] to-[#FF1B6D] text-white px-6"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Search className="h-4 w-4 mr-2" />
                        بحث
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Optional Order ID */}
              <div>
                <label className="block text-sm font-semibold text-[#5A3E55] mb-2 text-gray-600">
                  رقم الطلب (اختياري)
                </label>
                <Input
                  type="text"
                  placeholder="أدخل رقم الطلب للبحث الدقيق"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                />
              </div>
            </div>
          </div>
        </form>

        {/* Results */}
        {searchPerformed && (
          <div className="space-y-4">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-[#FF2F92]" />
              </div>
            ) : error ? (
              <div className="bg-red-50 border border-red-200 rounded-lg p-6 flex items-start gap-4">
                <AlertCircle className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-800">{error}</p>
                  <p className="text-sm text-red-700 mt-1">
                    تأكد من إدخال رقم الهاتف الصحيح والذي استخدمته عند تقديم الطلب
                  </p>
                </div>
              </div>
            ) : orders.length > 0 ? (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={`${order.type}-${order.id}`}
                    className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition-shadow"
                  >
                    {/* Order Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-[#5A3E55] mb-1">
                          {order.cakeName}
                        </h3>
                        <p className="text-sm text-gray-500">{order.cakeNameEn}</p>
                      </div>
                      <OrderStatusBadge status={order.status} size="lg" />
                    </div>

                    {/* Status Description */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                      <p className="text-sm text-blue-900">{getStatusDescription(order.status)}</p>
                    </div>

                    {/* Order Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 pb-4 border-b border-gray-200">
                      {/* Customer Info */}
                      <div className="flex items-start gap-3">
                        <Phone className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-gray-500">الزبون</p>
                          <p className="font-semibold text-gray-800">{order.name}</p>
                          <p className="text-sm text-gray-600">{order.phone}</p>
                        </div>
                      </div>

                      {/* Order Date */}
                      <div className="flex items-start gap-3">
                        <Calendar className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-gray-500">تاريخ الطلب</p>
                          <p className="font-semibold text-gray-800">
                            {new Date(order.createdAt).toLocaleDateString('ar-IQ')}
                          </p>
                          <p className="text-sm text-gray-600">
                            {new Date(order.createdAt).toLocaleTimeString('ar-IQ')}
                          </p>
                        </div>
                      </div>

                      {/* Quantity */}
                      {order.quantity && (
                        <div className="flex items-start gap-3">
                          <Package className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-xs text-gray-500">الكمية</p>
                            <p className="font-semibold text-gray-800">{order.quantity} حصة</p>
                          </div>
                        </div>
                      )}

                      {/* Order ID */}
                      <div>
                        <p className="text-xs text-gray-500 mb-1">رقم الطلب</p>
                        <p className="font-mono text-sm bg-gray-100 rounded px-2 py-1 text-gray-800">
                          {order.id}
                        </p>
                      </div>
                    </div>

                    {/* Custom Order Details */}
                    {order.type === 'custom' && (
                      <div className="space-y-3">
                        {/* Description */}
                        <div>
                          <p className="text-xs text-gray-500 mb-1">وصف الطلب</p>
                          <p className="text-sm text-gray-800 whitespace-pre-wrap bg-gray-50 rounded p-3">
                            {order.description}
                          </p>
                        </div>

                        {/* Image */}
                        {order.image_path && (
                          <div>
                            <p className="text-xs text-gray-500 mb-2">صورة الطلب</p>
                            <img
                              src={order.image_path}
                              alt="صورة الطلب"
                              className="h-40 w-40 object-cover rounded-lg"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Confirmation Status */}
                    {order.confirmedAt && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <p className="text-xs text-green-600 font-medium">
                          ✓ تم التأكيد في:{' '}
                          {new Date(order.confirmedAt).toLocaleDateString('ar-IQ')}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        )}

        {/* Help Section */}
        {!searchPerformed && (
          <div className="bg-white rounded-xl shadow-md p-8 text-center">
            <AlertCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">
              ادخل رقم الهاتف المسجل عند الطلب للبحث عن طلباتك
            </p>
            <div className="space-y-2 text-sm text-gray-500">
              <p>يمكنك البحث عن:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>طلبات الكيك العادية</li>
                <li>الطلبات الخاصة (Custom Orders)</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderTrackingPage;
