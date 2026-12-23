import type { ApiErrorBody } from '@/types/api/otlobin';

const ERROR_CODE_MESSAGES_AR: Record<string, string> = {
  INVALID_ADDRESS: 'العنوان المختار غير صالح أو لا يتبع منطقة توصيل فعّالة.',
  ADDRESS_NOT_FOUND: 'لم يتم العثور على العنوان المطلوب.',
  INVALID_AREA: 'منطقة التوصيل غير صالحة أو غير متاحة حاليًا.',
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
  SELF_CANCEL_LOCKED: 'انتهى وقت الإلغاء الذاتي للطلب بعد بدء تجهيزه أو استلامه.',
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
  EMAIL_TAKEN: 'البريد الإلكتروني مسجل بالفعل بطريقة تسجيل دخول أخرى.',
  INVALID_APPLE_TOKEN: 'رمز تسجيل الدخول من Apple غير صالح أو منتهي الصلاحية.',
  REFRESH_REVOKED: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مجددًا.',
  OTP_NOT_FOUND: 'لم يتم العثور على رمز تحقق. اطلب رمزًا جديدًا.',
  OTP_EXPIRED: 'انتهت صلاحية رمز التحقق. اطلب رمزًا جديدًا.',
  OTP_LOCKED: 'تم إيقاف المحاولات مؤقتًا لكثرة الإدخالات الخاطئة. حاول لاحقًا.',
  INVALID_OTP: 'رمز التحقق غير صحيح.',
  INVALID_CREDENTIALS: 'بيانات الدخول غير صحيحة.',
  ROLE_MISMATCH: 'هذا الحساب غير مصرح له باستخدام تطبيق العملاء.',
  UNAUTHORIZED: 'انتهت جلستك. يرجى تسجيل الدخول مجددًا.',
  FORBIDDEN: 'ليس لديك صلاحية لتنفيذ هذا الإجراء.',
  NOT_FOUND: 'العنصر المطلوب غير موجود.',
  DUPLICATE_RESOURCE: 'هذا السجل موجود بالفعل.',
  UPLOAD_ERROR: 'تعذر رفع الصورة. تأكد من أن الحجم أقل من 5 ميجابايت.',
  INTERNAL_SERVER_ERROR: 'حدث خطأ غير متوقع في الخادم. حاول مرة أخرى.',
  ROUTE_NOT_FOUND: 'الخدمة المطلوبة غير متوفرة.',
};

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

export function getArabicErrorMessage(error: unknown, fallback = 'حدث خطأ أثناء الاتصال بالخادم.'): string {
  if (error instanceof ApiClientError) {
    return ERROR_CODE_MESSAGES_AR[error.code] ?? fallback;
  }
  if (error && typeof error === 'object' && 'error' in error) {
    const body = error as ApiErrorBody;
    if (body.error?.code && ERROR_CODE_MESSAGES_AR[body.error.code]) {
      return ERROR_CODE_MESSAGES_AR[body.error.code];
    }
  }
  if (error instanceof Error && error.message === 'Network request failed') {
    return 'تعذر الاتصال بالإنترنت أو الخادم. تأكد من اتصالك وحاول مجددًا.';
  }
  return fallback;
}
