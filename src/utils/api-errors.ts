import type { ApiErrorBody } from '@/types/api/otlobin';

const ERROR_CODE_MESSAGES: Record<string, string> = {
  INVALID_ADDRESS: 'العنوان المختار غير صالح أو لا يتبع منطقة توصيل فعّالة.',
  ADDRESS_NOT_FOUND: 'لم يتم العثور على العنوان المطلوب.',
  INVALID_AREA: 'منطقة التوصيل غير صالحة أو غير متاحة حاليًا.',
  LOCATION_OUT_OF_SUPPORT: 'المنطقة الحالية غير مدعومة حالياً في خدمة التوصيل.',
  NO_ACTIVE_DELIVERY_AREA: 'لا توجد مناطق توصيل مفعّلة حالياً.',
  EMPTY_CART: 'السلة فارغة. أضف منتجات أولاً لإتمام الطلب.',
  STORE_CLOSED: 'المتجر مغلق حاليًا ولا يستقبل طلبات.',
  STORE_NOT_APPROVED: 'هذا المتجر غير متاح حاليًا.',
  PRODUCT_UNAVAILABLE: 'بعض المنتجات في السلة لم تعد متوفرة.',
  MIN_ORDER_NOT_MET: 'لم تصل قيمة الطلب للحد الأدنى المطلوب.',
  MAX_ORDER_EXCEEDED: 'تجاوزت قيمة الطلب الحد الأقصى المسموح به.',
  MAX_STORES_EXCEEDED: 'الحد الأقصى للطلب الواحد هو 4 متاجر فقط.',
  MULTI_STOP_NOT_ALLOWED: 'لا يمكن دمج هذا القسم مع متاجر أخرى في نفس الطلب.',
  MAX_QTY_EXCEEDED: 'تم تجاوز الحد الأقصى للكمية المسموح بها لهذا المنتج.',
  IDEMPOTENCY_KEY_REUSED: 'تم استخدام مفتاح تأكيد الطلب من قبل لطلب مختلف.',
  ACCOUNT_BANNED: 'تم حظر هذا الحساب. تواصل مع الدعم الفني.',
  ACCOUNT_INACTIVE: 'هذا الحساب مغلق أو غير نشط.',
  COD_BLOCKED: 'خدمة الدفع عند الاستلام موقوفة مؤقتًا على حسابك بسبب مديونية مستحقة.',
  CANNOT_CANCEL: 'لا يمكن إلغاء الطلب في هذه المرحلة.',
  SELF_CANCEL_LOCKED: 'لا يمكن إلغاء الطلب بعد تأكيد المتجر وبداية التجهيز.',
  GOODS_ALREADY_PICKED_UP: 'استلم المندوب الطلب من المتجر ولا يمكن الإلغاء الآن.',
  STOP_ALREADY_DROPPED: 'تم إلغاء جزء هذا المتجر مسبقًا.',
  ORDER_NOT_DELIVERED: 'لا يمكن إتمام هذا الإجراء قبل تسليم الطلب.',
  SUBSTITUTION_WINDOW_CLOSED: 'انتهت مهلة الرد على بديل المنتج، تم تحويله للاسترداد تلقائيًا.',
  DECISION_ALREADY_RESOLVED: 'تم البت في هذا البديل مسبقًا.',
  NO_SUBSTITUTE_PROPOSED: 'لم يقترح المتجر بديلاً، يمكنك اختيار الاسترداد فقط.',
  SUBSTITUTE_UNAVAILABLE: 'البديل المقترح لم يعد متاحًا.',
  ITEM_ALREADY_DECIDED: 'تم اتخاذ قرار بشأن هذا الصنف بالفعل.',
  PHONE_TAKEN: 'رقم الهاتف مسجل لحساب آخر بالفعل.',
  PHONE_UNCHANGED: 'رقم الهاتف الجديد مطابق لرقمك الحالي.',
  EMAIL_REQUIRED: 'لا يوجد بريد إلكتروني مسجل على حسابك. يرجى إضافة بريد إلكتروني أولاً.',
  EMAIL_TAKEN: 'البريد الإلكتروني مسجل بالفعل بطريقة تسجيل دخول أخرى.',
  EMAIL_MISMATCH: 'البريد الإلكتروني لا يطابق البريد الذي تم التحقق منه.',
  INVALID_REGISTRATION_TOKEN:
    'انتهت صلاحية جلسة التسجيل. يرجى التحقق من بريدك الإلكتروني مجددًا.',
  INVALID_APPLE_TOKEN: 'رمز تسجيل الدخول من Apple غير صالح أو منتهي الصلاحية.',
  REFRESH_REVOKED: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مجددًا.',
  TOKEN_REVOKED: 'تم تسجيل الدخول من جهاز آخر. يرجى تسجيل الدخول مجددًا.',
  SESSION_INVALIDATED: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مجددًا.',
  OTP_NOT_FOUND: 'لم يتم العثور على رمز تحقق. اطلب رمزًا جديدًا.',
  OTP_EXPIRED: 'انتهت صلاحية رمز التحقق. اطلب رمزًا جديدًا.',
  OTP_LOCKED: 'تم إيقاف المحاولات مؤقتًا لكثرة الإدخالات الخاطئة. حاول لاحقًا.',
  INVALID_OTP: 'رمز التحقق غير صحيح.',
  INVALID_CREDENTIALS: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  PASSWORD_REQUIRED: 'يرجى إدخال كلمة المرور لتأكيد إغلاق الحساب.',
  CURRENT_PASSWORD_REQUIRED: 'يرجى إدخال كلمة المرور الحالية.',
  INVALID_PASSWORD: 'كلمة المرور غير صحيحة.',
  RATE_LIMIT_EXCEEDED: 'تجاوزت الحد المسموح من المحاولات. يرجى الانتظار قليلاً ثم المحاولة مجددًا.',
  ROLE_MISMATCH: 'هذا الحساب غير مصرح له باستخدام تطبيق العملاء.',
  UNAUTHORIZED: 'انتهت جلستك. يرجى تسجيل الدخول مجددًا.',
  FORBIDDEN: 'ليس لديك صلاحية لتنفيذ هذا الإجراء.',
  NOT_FOUND: 'العنصر المطلوب غير موجود.',
  DUPLICATE_RESOURCE: 'هذا السجل موجود بالفعل.',
  UPLOAD_ERROR: 'تعذر رفع الصورة. تأكد من أن الحجم أقل من 5 ميجابايت.',
  INTERNAL_SERVER_ERROR: 'حدث خطأ غير متوقع في الخادم. حاول مرة أخرى.',
  ROUTE_NOT_FOUND: 'الخدمة المطلوبة غير متوفرة.',
};

const ARABIC_TEXT_REGEX = /[\u0600-\u06FF]/;

function isArabicMessage(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && ARABIC_TEXT_REGEX.test(value);
}

export function getApiFieldErrors(error: unknown): Record<string, string> {
  const details =
    error instanceof ApiClientError
      ? error.details
      : error && typeof error === 'object' && 'error' in error
        ? (error as ApiErrorBody).error?.details
        : undefined;

  if (!details || typeof details !== 'object' || !('fieldErrors' in details)) {
    return {};
  }

  const rawFieldErrors = (details as { fieldErrors?: Record<string, unknown> }).fieldErrors;
  if (!rawFieldErrors || typeof rawFieldErrors !== 'object') {
    return {};
  }

  const result: Record<string, string> = {};
  for (const [field, messages] of Object.entries(rawFieldErrors)) {
    if (Array.isArray(messages) && typeof messages[0] === 'string' && messages[0].trim()) {
      result[field] = messages[0].trim();
    }
  }
  return result;
}

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: string, status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function getArabicErrorMessage(
  error: unknown,
  fallback = 'تعذر الاتصال بالخادم، يرجى التحقق من اتصال الإنترنت.'
): string {
  if (error instanceof ApiClientError) {
    if (error.code === 'VALIDATION_ERROR') {
      const firstFieldError = Object.values(getApiFieldErrors(error))[0];
      if (isArabicMessage(firstFieldError)) {
        return firstFieldError;
      }
    }
    if (isArabicMessage(error.message)) {
      return error.message;
    }
    return ERROR_CODE_MESSAGES[error.code] ?? fallback;
  }
  if (error && typeof error === 'object' && 'error' in error) {
    const body = error as ApiErrorBody;
    if (body.error?.code === 'VALIDATION_ERROR') {
      const firstFieldError = Object.values(getApiFieldErrors(body))[0];
      if (isArabicMessage(firstFieldError)) {
        return firstFieldError;
      }
    }
    if (isArabicMessage(body.error?.message)) {
      return body.error.message;
    }
    if (body.error?.code && ERROR_CODE_MESSAGES[body.error.code]) {
      return ERROR_CODE_MESSAGES[body.error.code];
    }
  }
  if (error instanceof Error && error.message === 'Network request failed') {
    return 'تعذر الاتصال بالإنترنت أو الخادم. تأكد من اتصالك وحاول مجددًا.';
  }
  return fallback;
}
