import fs from "fs";
import path from "path";

const root = process.cwd();
const srcDir = path.join(root, "src");
const i18nPath = path.join(srcDir, "i18n.js");
const extraPath = path.join(srcDir, "i18n.extra.js");

const files = [];

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walk(fullPath);
    } else if (/\.(jsx?|tsx?)$/.test(ent.name)) {
      files.push(fullPath);
    }
  }
}

walk(srcDir);

const sourceKeys = new Set();
const sourceRe = /\b(?:t|i18next\.t)\(\s*["'`](.+?)["'`]/g;

for (const file of files) {
  const text = fs.readFileSync(file, "utf8");
  let match;
  while ((match = sourceRe.exec(text))) {
    sourceKeys.add(match[1]);
  }
}

const i18nText = fs.readFileSync(i18nPath, "utf8");
const resourceKeys = new Set();
const resourceRe = /^\s*(?:"([^"]+)"|([A-Za-z0-9_.]+))\s*:/gm;

let match;
while ((match = resourceRe.exec(i18nText))) {
  resourceKeys.add(match[1] || match[2]);
}

const missingKeys = [...sourceKeys]
  .filter((key) => !resourceKeys.has(key))
  .sort();

const manualAr = {
  "layout.appName": "المحامي الذكي",
  advancedAnalytics: "التحليلات المتقدمة",
  all: "الكل",
  cancel: "إلغاء",
  create: "إنشاء",
  download: "تنزيل",
  edit: "تعديل",
  export: "تصدير",
  item: "العنصر",
  language: "اللغة",
  login: "تسجيل الدخول",
  logout: "تسجيل الخروج",
  noPermission: "غير مصرح لك بالدخول",
  open: "فتح",
  preview: "معاينة",
  remaining: "متبقٍ",
  restore: "استعادة",
  save: "حفظ",
  saving: "جارٍ الحفظ...",
  search: "البحث",
  showMore: "عرض المزيد",
  system: "النظام",
  type: "النوع",
  unauthorizedAction: "عملية غير مصرح بها",
  update: "تحديث",
  view: "عرض",
  viewProfile: "عرض الملف",
  close: "إغلاق",
  loading: "جارٍ التحميل...",
  recordsCount: "عدد السجلات",
  results: "النتائج",
  filteredResults: "النتائج",
  noResults: "لا توجد نتائج",
  noMatchingLogs: "لا توجد سجلات مطابقة",
  noMatchingSessions: "لا توجد جلسات مطابقة",
  noResultsFound: "لا توجد نتائج",
  allStatuses: "كل الحالات",
  tasks: "المهام",
  clients: "العملاء",
  cases: "القضايا",
  sessions: "الجلسات",
  money: "المالية",
  backup: "النسخ الاحتياطي",
  reports: "التقارير",
  notifications: "الإشعارات",
  activityLogs: "سجل العمليات",
  auditLogs: "سجل التدقيق",
  backupHistory: "سجل النسخ الاحتياطية",
  caseFiles: "ملفات القضايا",
  aiHistory: "سجل الذكاء الاصطناعي",
  systemCleanup: "أدوات الصيانة",
  systemCleanupTitle: "الصيانة وإدارة البيانات",
  systemCleanupDescription:
    "استخدم أدوات الصيانة لإزالة مجموعات بيانات محددة أو لإعادة ضبط بيانات النظام التجريبية بالكامل. هذه العمليات نهائية ويجب استخدامها بحذر.",
  systemCleanupAction: "حذف كامل",
  systemCleanupWorking: "جارٍ التنفيذ...",
  systemCleanupConfirmAction: "هل تريد حذف كل السجلات من {target}؟",
  systemCleanupSuccess: "✅ تمت العملية بنجاح",
  systemCleanupError: "❌ حدث خطأ",
  systemCleanupResetTitle: "إعادة ضبط بيانات التجربة",
  systemCleanupResetDescription:
    "اكتب RESET للتأكيد أنك تريد إزالة كل بيانات النظام التجريبية.",
  systemCleanupResetLabel: "كلمة التأكيد",
  systemCleanupResetPlaceholder: "اكتب RESET للتأكيد",
  systemCleanupResetButton: "إعادة ضبط بيانات التجربة",
  systemCleanupResetConfirm:
    "هل أنت متأكد من إعادة ضبط بيانات النظام التجريبية؟",
  systemCleanupResetSuccess: "✅ تمت إعادة ضبط بيانات التجربة بنجاح",
  systemCleanupResetError: "❌ فشلت عملية إعادة الضبط",
};

const manualEn = {
  "layout.appName": "Smart Lawyer",
  advancedAnalytics: "Advanced Analytics",
  all: "All",
  cancel: "Cancel",
  create: "Create",
  download: "Download",
  edit: "Edit",
  export: "Export",
  item: "Item",
  language: "Language",
  login: "Login",
  logout: "Logout",
  noPermission: "Access denied",
  open: "Open",
  preview: "Preview",
  remaining: "Remaining",
  restore: "Restore",
  save: "Save",
  saving: "Saving...",
  search: "Search",
  showMore: "Show More",
  system: "System",
  type: "Type",
  unauthorizedAction: "Unauthorized action",
  update: "Update",
  view: "View",
  viewProfile: "View Profile",
  close: "Close",
  loading: "Loading...",
  recordsCount: "Records Count",
  results: "Results",
  filteredResults: "Results",
  noResults: "No Results",
  noMatchingLogs: "No matching logs",
  noMatchingSessions: "No matching sessions",
  noResultsFound: "No results found",
  allStatuses: "All Statuses",
  tasks: "Tasks",
  clients: "Clients",
  cases: "Cases",
  sessions: "Sessions",
  money: "Finance",
  backup: "Backup",
  reports: "Reports",
  notifications: "Notifications",
  activityLogs: "Activity Logs",
  auditLogs: "Audit Logs",
  backupHistory: "Backup History",
  caseFiles: "Case Files",
  aiHistory: "AI History",
  systemCleanup: "System Cleanup",
  systemCleanupTitle: "System Maintenance & Data Cleanup",
  systemCleanupDescription:
    "Use the maintenance tools to remove specific datasets or fully reset demo data. These actions are destructive and should be used carefully.",
  systemCleanupAction: "Full Delete",
  systemCleanupWorking: "Working...",
  systemCleanupConfirmAction: "Do you want to delete all records from {target}?",
  systemCleanupSuccess: "✅ Action completed successfully",
  systemCleanupError: "❌ An error occurred",
  systemCleanupResetTitle: "Reset Demo Data",
  systemCleanupResetDescription:
    "Type RESET to confirm that you want to remove all demo system data.",
  systemCleanupResetLabel: "Confirmation word",
  systemCleanupResetPlaceholder: "Type RESET to confirm",
  systemCleanupResetButton: "Reset Demo Data",
  systemCleanupResetConfirm: "Are you sure you want to reset the demo system data?",
  systemCleanupResetSuccess: "✅ Demo data has been reset successfully",
  systemCleanupResetError: "❌ Demo reset failed",
};

const namespaceAr = {
  auth: {
    accessDenied: "غير مصرح لك بالدخول",
    accessDeniedRole: "ليس لديك صلاحية الوصول إلى هذا القسم",
    loadingPermissions: "جارٍ تحميل الصلاحيات...",
  },
  dashboard: {
    avgIncomePerCase: "متوسط الإيراد لكل قضية",
    caseStatus: "حالة القضية",
    clients: "العملاء",
    closedCases: "القضايا المغلقة",
    completedTasks: "المهام المكتملة",
    dailyLegalBrief: "ملخص قانوني يومي",
    files: "الملفات",
    monthlyIncome: "الإيراد الشهري",
    noActivities: "لا توجد أنشطة",
    noOverdueTasks: "لا توجد مهام متأخرة",
    noSessionsToday: "لا توجد جلسات اليوم",
    noSessionsTomorrow: "لا توجد جلسات غدًا",
    noSessionsWeekly: "لا توجد جلسات هذا الأسبوع",
    noWeeklyTasks: "لا توجد مهام أسبوعية",
    openCases: "القضايا المفتوحة",
    openTasks: "المهام المفتوحة",
    overdueSessions: "الجلسات المتأخرة",
    overdueSessionsDesc: "الجلسات المتأخرة تحتاج متابعة",
    overdueTasks: "المهام المتأخرة",
    recentActivities: "آخر الأنشطة",
    sessionStatus: "حالة الجلسة",
    taskCompletionRate: "معدل إنجاز المهام",
    todaySessions: "جلسات اليوم",
    tomorrowSessions: "جلسات الغد",
    totalCases: "إجمالي القضايا",
    totalIncome: "إجمالي الإيرادات",
    unknownUser: "مستخدم غير معروف",
    users: "المستخدمون",
    weeklySessions: "الجلسات الأسبوعية",
    weeklyTasks: "المهام الأسبوعية",
  },
  errors: {
    caseExists: "توجد قضية بهذا الرقم بالفعل",
    caseNotFound: "القضية غير موجودة",
    clientNotFound: "العميل غير موجود",
    deleteFailed: "فشل الحذف",
    deleteFileFailed: "فشل حذف الملف",
    enterCaseNumber: "أدخل رقم القضية",
    enterCaseType: "أدخل نوع القضية",
    enterCourt: "أدخل اسم المحكمة",
    failedAddCase: "فشل إضافة القضية",
    maxFiles: "تم الوصول إلى الحد الأقصى للملفات",
    selectClient: "اختر العميل",
    updateFailed: "فشل التحديث",
  },
  notifications: {
    createdBy: "بواسطة",
    delete: "حذف",
    deleteAll: "حذف الكل",
    deleteCaseMsg: "هل تريد حذف جميع إشعارات هذه القضية؟",
    deleteCaseTitle: "حذف إشعارات القضية",
    empty: "لا توجد إشعارات",
    filterAll: "الكل",
    filterBackup: "النسخ الاحتياطي",
    filterCase: "القضايا",
    filterMoney: "المالية",
    filterSession: "الجلسات",
    filterSystem: "النظام",
    filterTask: "المهام",
    markAllRead: "تعليم الكل كمقروء",
    markRead: "تعليم كمقروء",
    newCaseMsg: "تم إنشاء قضية جديدة",
    newCaseTitle: "قضية جديدة",
    priorityCritical: "حرجة",
    priorityHigh: "عالية",
    priorityNormal: "عادية",
    search: "البحث",
    title: "العنوان",
    todaySessionsMessage: "لديك جلسات اليوم",
    todaySessionsTitle: "جلسات اليوم",
    tomorrowSessionsMessage: "لديك جلسات غدًا",
    tomorrowSessionsTitle: "جلسات الغد",
    updateCaseMsg: "تم تحديث القضية",
    updateCaseTitle: "تحديث قضية",
    weeklySessionsMessage: "لديك جلسات هذا الأسبوع",
    weeklySessionsTitle: "جلسات الأسبوع",
  },
  reports: {
    caseDetails: "تفاصيل القضية",
    caseNumber: "رقم القضية",
    client: "العميل",
    court: "المحكمة",
    date: "التاريخ",
    generatedBy: "تم الإنشاء بواسطة",
    generatedBySystem: "النظام",
    officeName: "اسم المكتب",
    reportDate: "تاريخ التقرير",
    sessionsReportTitle: "تقرير الجلسات",
    status: "الحالة",
    time: "الوقت",
  },
  sessions: {
    autoCreated: "تم إنشاؤها تلقائيًا",
    upcoming: "القادمة",
  },
  calendar: {
    case: "القضية",
    caseNumber: "رقم القضية",
    caseNumberLabel: "رقم القضية",
    caseTypeLabel: "نوع القضية",
    changeDate: "تغيير التاريخ",
    client: "العميل",
    close: "إغلاق",
    court: "المحكمة",
    createCase: "إنشاء قضية",
    createSession: "إنشاء جلسة",
    createTask: "إنشاء مهمة",
    dateLabel: "التاريخ",
    day: "اليوم",
    delete: "حذف",
    edit: "تعديل",
    employee: "الموظف",
    highPriority: "أولوية عالية",
    late: "متأخرة",
    modify: "تعديل",
    month: "الشهر",
    newEventTitle: "عنوان الحدث الجديد",
    noCaseLinked: "لا توجد قضية مرتبطة",
    noClientLinked: "لا يوجد عميل مرتبط",
    noNotes: "لا توجد ملاحظات",
    noResults: "لا توجد نتائج",
    noSessions: "لا توجد جلسات",
    noTasks: "لا توجد مهام",
    notes: "الملاحظات",
    openCase: "فتح القضية",
    openCaseFiles: "فتح ملفات القضية",
    openClient: "فتح العميل",
    openSessions: "فتح الجلسات",
    openTasks: "فتح المهام",
    operations: "العمليات",
    priority: "الأولوية",
    priorityHigh: "أولوية عالية",
    priorityLow: "أولوية منخفضة",
    priorityMedium: "أولوية متوسطة",
    quickLinks: "روابط سريعة",
    searchCases: "البحث في القضايا",
    selectCase: "اختر القضية",
    session: "الجلسة",
    sessionDetails: "تفاصيل الجلسة",
    status: "الحالة",
    statusCancelled: "ملغاة",
    statusClosed: "مغلقة",
    statusCompleted: "مكتملة",
    statusInProgress: "قيد التنفيذ",
    statusNew: "جديدة",
    statusOngoing: "جارية",
    statusPending: "قيد الانتظار",
    statusPostponed: "مؤجلة",
    statusReserved: "محجوزة",
    task: "المهمة",
    taskDetails: "تفاصيل المهمة",
    taskTitle: "عنوان المهمة",
    today: "اليوم",
    todayEventsTitle: "أحداث اليوم",
    total: "الإجمالي",
    upcoming: "القادمة",
    week: "الأسبوع",
  },
  usersPage: {
    actions: "الإجراءات",
    active: "فعال",
    activeUsers: "المستخدمون النشطون",
    admin: "مسؤول",
    adminCount: "عدد المسؤولين",
    adminLabel: "مسؤول",
    allRoles: "كل الأدوار",
    allStatus: "كل الحالات",
    cancel: "إلغاء",
    cannotChangeLastAdminRole: "لا يمكن تغيير دور آخر مسؤول",
    cannotChangeOwnRole: "لا يمكن تغيير دورك",
    cannotChangeOwnStatus: "لا يمكن تغيير حالتك",
    cannotDisableLastAdmin: "لا يمكن تعطيل آخر مسؤول",
    cannotModifyOwnPermissions: "لا يمكن تعديل صلاحياتك",
    cannotModifySuperAdminPermissions: "لا يمكن تعديل صلاحيات المسؤول الأعلى",
    close: "إغلاق",
    createUser: "إنشاء مستخدم",
    createdAt: "تاريخ الإنشاء",
    currentAccount: "الحساب الحالي",
    disable: "تعطيل",
    disabled: "معطل",
    disabledUsers: "المستخدمون المعطلون",
    email: "البريد الإلكتروني",
    enable: "تفعيل",
    lawyer: "محامٍ",
    loading: "جارٍ التحميل...",
    loadingUsers: "جارٍ تحميل المستخدمين...",
    managePermissionsBadge: "إدارة الصلاحيات",
    noName: "بدون اسم",
    noPermissionCreateUser: "لا تملك صلاحية إنشاء مستخدم",
    noPermissionEditRole: "لا تملك صلاحية تعديل الدور",
    noPermissionToggleStatus: "لا تملك صلاحية تغيير الحالة",
    noResults: "لا توجد نتائج",
    permissions: "الصلاحيات",
    permissionsModalSubtitle: "حدّث صلاحيات المستخدم المحدد",
    permissionsModalTitle: "تعديل الصلاحيات",
    permissionsUpdateError: "فشل تحديث الصلاحيات",
    permissionsUpdatedSuccess: "تم تحديث الصلاحيات بنجاح",
    primaryLawyerLabel: "المحامي الرئيسي",
    role: "الدور",
    roleUpdateError: "فشل تحديث الدور",
    roleUpdatedSuccess: "تم تحديث الدور بنجاح",
    savePermissions: "حفظ الصلاحيات",
    saving: "جارٍ الحفظ...",
    searchPlaceholder: "ابحث بالاسم أو البريد الإلكتروني",
    secretary: "سكرتير",
    status: "الحالة",
    statusUpdateError: "فشل تحديث الحالة",
    statusUpdatedSuccess: "تم تحديث الحالة بنجاح",
    subtitle: "إدارة المستخدمين والصلاحيات",
    title: "إدارة المستخدمين",
    totalUsers: "إجمالي المستخدمين",
    user: "المستخدم",
  },
};

const AR_WORDS = {
  access: "الوصول",
  action: "إجراء",
  activities: "الأنشطة",
  activity: "النشاط",
  add: "إضافة",
  address: "العنوان",
  admin: "مسؤول",
  admins: "المسؤولون",
  advanced: "متقدمة",
  all: "الكل",
  analytics: "التحليلات",
  answer: "الرد",
  app: "التطبيق",
  archive: "الأرشيف",
  attachments: "المرفقات",
  audit: "التدقيق",
  auto: "تلقائي",
  backup: "النسخ الاحتياطي",
  balance: "الرصيد",
  birth: "الميلاد",
  cancelled: "ملغاة",
  cancel: "إلغاء",
  case: "القضية",
  cases: "القضايا",
  change: "تغيير",
  client: "العميل",
  clients: "العملاء",
  completed: "مكتملة",
  confirm: "تأكيد",
  count: "العدد",
  create: "إنشاء",
  created: "تم الإنشاء",
  current: "الحالية",
  date: "التاريخ",
  delete: "حذف",
  deleted: "تم الحذف",
  description: "الوصف",
  details: "التفاصيل",
  disable: "تعطيل",
  disabled: "معطل",
  download: "تنزيل",
  edit: "تعديل",
  email: "البريد الإلكتروني",
  enabled: "مفعل",
  error: "خطأ",
  events: "الأحداث",
  export: "تصدير",
  expenses: "المصروفات",
  file: "الملف",
  files: "الملفات",
  filter: "تصفية",
  finance: "المالية",
  financial: "المالية",
  first: "الأول",
  global: "الشامل",
  high: "عالية",
  history: "السجل",
  inProgress: "قيد التنفيذ",
  income: "الإيرادات",
  info: "معلومات",
  item: "العنصر",
  language: "اللغة",
  lawyer: "محامٍ",
  lawyers: "المحامون",
  late: "متأخرة",
  loading: "جارٍ التحميل",
  logout: "تسجيل الخروج",
  low: "منخفضة",
  management: "الإدارة",
  mark: "وضع علامة",
  medium: "متوسطة",
  month: "الشهر",
  notes: "الملاحظات",
  new: "جديد",
  no: "لا",
  notifications: "الإشعارات",
  office: "المكتب",
  open: "فتح",
  operations: "العمليات",
  overdue: "متأخرة",
  page: "الصفحة",
  permission: "الصلاحية",
  permissions: "الصلاحيات",
  phone: "الهاتف",
  priority: "الأولوية",
  profile: "الملف",
  report: "التقرير",
  reports: "التقارير",
  reset: "إعادة ضبط",
  restore: "استعادة",
  results: "النتائج",
  role: "الدور",
  save: "حفظ",
  saving: "جارٍ الحفظ",
  search: "البحث",
  secretary: "سكرتير",
  sessions: "الجلسات",
  status: "الحالة",
  success: "نجاح",
  system: "النظام",
  task: "المهمة",
  tasks: "المهام",
  title: "العنوان",
  today: "اليوم",
  tomorrow: "غدًا",
  total: "الإجمالي",
  type: "النوع",
  update: "تحديث",
  updated: "تم التحديث",
  user: "المستخدم",
  users: "المستخدمون",
  view: "عرض",
  week: "الأسبوع",
  weekly: "أسبوعي",
  write: "اكتب",
  file: "الملف",
  result: "النتيجة",
  createUser: "إنشاء مستخدم",
  deleteAll: "حذف الكل",
  goBack: "الرجوع للخلف",
  goToDashboard: "الذهاب للوحة التحكم",
  noResults: "لا توجد نتائج",
  noPermission: "غير مصرح لك بالدخول",
  remaining: "متبقٍ",
  showMore: "عرض المزيد",
  viewProfile: "عرض الملف",
};

function splitWords(input) {
  return input
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function humanizeEnglishKey(key) {
  return key
    .split(".")
    .map((part) =>
      splitWords(part)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ")
    )
    .join(" > ");
}

function translateArabicKey(key) {
  return key
    .split(".")
    .map((part) =>
      splitWords(part)
        .map((word) => {
          const lower = word.toLowerCase();
          return AR_WORDS[lower] || word;
        })
        .join(" ")
    )
    .join(" > ");
}

const ar = {};
const en = {};

for (const key of missingKeys) {
  const [namespace, ...rest] = key.split(".");
  const suffix = rest.join(".");

  ar[key] =
    manualAr[key] ||
    namespaceAr[namespace]?.[suffix] ||
    translateArabicKey(key);
  en[key] = manualEn[key] || humanizeEnglishKey(key);
}

const output = `import i18n from "i18next";

const extraAr = ${JSON.stringify(ar, null, 2)};
const extraEn = ${JSON.stringify(en, null, 2)};

i18n.addResourceBundle("ar", "translation", extraAr, true, true);
i18n.addResourceBundle("en", "translation", extraEn, true, true);

export default i18n;
`;

fs.writeFileSync(extraPath, output, "utf8");
console.log(`Wrote ${extraPath} with ${missingKeys.length} missing keys.`);
