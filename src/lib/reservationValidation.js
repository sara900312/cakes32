/**
 * Reservation Validation & Type Conversion Utility
 * Ensures all data types are correct before sending to Supabase
 */

/**
 * Validate and convert cake reservation data
 * @param {Object} data - Raw reservation data from form
 * @param {number} maxQuantity - Maximum allowed quantity
 * @returns {Object} { isValid: boolean, data?: Object, errors: string[] }
 */
export const validateReservationData = (data, maxQuantity = 6) => {
  const errors = [];

  // Validate cake_id (must be integer)
  if (!data.cake_id) {
    errors.push('معرف الكيك مفقود');
  } else if (!Number.isInteger(Number(data.cake_id))) {
    errors.push('معرف الكيك يجب أن يكون رقماً');
  }

  // Validate customer_name (must be non-empty string)
  if (!data.customer_name || typeof data.customer_name !== 'string') {
    errors.push('الاسم مفقود أو غير صحيح');
  } else if (data.customer_name.trim().length === 0) {
    errors.push('الاسم لا يمكن أن يكون فارغاً');
  } else if (data.customer_name.trim().length < 2) {
    errors.push('الاسم يجب أن يكون أطول من حرفين');
  }

  // Validate customer_phone (must be non-empty string)
  if (!data.customer_phone || typeof data.customer_phone !== 'string') {
    errors.push('رقم الهاتف مفقود أو غير صحيح');
  } else if (data.customer_phone.trim().length === 0) {
    errors.push('رقم الهاتف لا يمكن أن يكون فارغاً');
  } else if (!/^\d{7,15}$/.test(data.customer_phone.replace(/\s/g, ''))) {
    errors.push('رقم الهاتف يجب أن يحتوي على أرقام فقط (7-15 أرقام)');
  }

  // Validate quantity (must be integer > 0 and <= maxQuantity)
  const quantity = Number(data.quantity);
  if (!Number.isInteger(quantity)) {
    errors.push('الكمية يجب أن تكون رقماً صحيحاً');
  } else if (quantity < 1) {
    errors.push('الكمية يجب أن تكون أكبر من 0');
  } else if (quantity > maxQuantity) {
    errors.push(`الكمية لا يمكن أن تتجاوز ${maxQuantity}`);
  }

  // Validate notes (optional, must be string if provided)
  if (data.notes && typeof data.notes !== 'string') {
    errors.push('الملاحظات يجب أن تكون نص');
  }

  // Validate selected_options (must be object)
  if (data.selected_options && typeof data.selected_options !== 'object') {
    errors.push('خيارات الحجز يجب أن تكون كائن JSON');
  }

  // Validate status (must be string and valid value)
  const validStatuses = ['Pending', 'Confirmed', 'Waitlist', 'Cancelled'];
  if (data.status && !validStatuses.includes(data.status)) {
    errors.push(`حالة الحجز يجب أن تكون من: ${validStatuses.join(', ')}`);
  }

  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  // If validation passes, return converted data with correct types
  return {
    isValid: true,
    data: {
      cake_id: Number(data.cake_id), // Convert to integer
      user_id: data.user_id ? (typeof data.user_id === 'string' ? data.user_id : null) : null,
      quantity: Number(data.quantity), // Convert to integer
      selected_options: data.selected_options || {}, // Ensure it's object
      notes: data.notes ? data.notes.trim() : '', // Trim and ensure string
      status: data.status || 'Pending', // Default to Pending
    },
    errors: [],
  };
};

/**
 * Format validation errors for user display
 * @param {string[]} errors - Array of error messages
 * @returns {string} Formatted error message
 */
export const formatValidationErrors = (errors) => {
  if (errors.length === 0) return '';
  if (errors.length === 1) return errors[0];
  return errors.map((err, idx) => `${idx + 1}. ${err}`).join('\n');
};

/**
 * Validate phone number format
 * @param {string} phone - Phone number to validate
 * @returns {boolean} True if valid
 */
export const isValidPhoneNumber = (phone) => {
  if (!phone || typeof phone !== 'string') return false;
  const cleaned = phone.replace(/\s/g, '');
  return /^\d{7,15}$/.test(cleaned);
};

/**
 * Validate UUID format
 * @param {string} uuid - UUID to validate
 * @returns {boolean} True if valid UUID
 */
export const isValidUUID = (uuid) => {
  if (!uuid || typeof uuid !== 'string') return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

/**
 * Prepare final payload for Supabase insertion
 * @param {Object} formData - Form data from component
 * @param {Object} cakeData - Cake data from database
 * @param {string} userId - User ID (UUID or placeholder)
 * @returns {Object} { success: boolean, payload?: Object, error?: string }
 */
export const prepareReservationPayload = (formData, cakeData, userId = null) => {
  try {
    // Validate input data first
    const validation = validateReservationData(
      {
        cake_id: cakeData?.id,
        customer_name: formData.customerName,
        customer_phone: formData.customerPhone,
        quantity: formData.quantity,
        notes: formData.notes,
        selected_options: {
          customer_name: formData.customerName,
          customer_phone: formData.customerPhone,
          notes: formData.notes,
          is_waitlist: formData.isWaitlist,
        },
        status: formData.status || 'Pending',
      },
      cakeData?.max_quantity || 6
    );

    if (!validation.isValid) {
      return {
        success: false,
        error: formatValidationErrors(validation.errors),
      };
    }

    // Build the payload for Supabase
    const payload = {
      cake_id: validation.data.cake_id, // INTEGER
      user_id: userId || null, // UUID or null
      quantity: validation.data.quantity, // INTEGER
      selected_options: validation.data.selected_options, // OBJECT/JSON
      status: validation.data.status, // STRING: "Pending"
      notes: validation.data.notes, // STRING (optional)
      created_at: new Date().toISOString(), // TIMESTAMP
    };

    return {
      success: true,
      payload,
    };
  } catch (error) {
    console.error('Error preparing reservation payload:', error);
    return {
      success: false,
      error: 'حدث خطأ أثناء تحضير البيانات. يرجى المحاولة مجدداً.',
    };
  }
};
