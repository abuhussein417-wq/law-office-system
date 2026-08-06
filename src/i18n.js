import i18n from "i18next";
import {
  initReactI18next,
} from "react-i18next";

i18n
  .use(initReactI18next)
  .init({

    lng:
      localStorage.getItem(
        "language"
      ) || "ar",

    fallbackLng: "ar",

    interpolation: {
      escapeValue: false,
    },

    resources: {
      ar: {
        translation: {

          dashboard: "لوحة التحكم",
          clients: "العملاء",
          cases: "القضايا",
          sessions: "الجلسات",
          tasks: "المهام",
          money: "النظام المالي",
          users: "المستخدمون",
          kanban: "لوحة كانبان",
          analytics: "التحليلات",
          backup: "النسخ الاحتياطي",
          search: "البحث",
          ai: "المساعد الذكي",
          calendar: "التقويم",
          caseFiles: "ملفات القضايا",

          files: "الملفات",
          statistics: "الإحصائيات",
          lastCases: "آخر القضايا",
          upcomingSessions: "الجلسات القادمة",
          todaySessions: "جلسات اليوم",
          overdueSessions: "الجلسات المتأخرة",

          pdf: "PDF",
          excel: "Excel",
          totalClients: "إجمالي العملاء",
searchResults: "نتائج البحث",
phoneNumbers: "أرقام الهواتف",

clientName: "اسم العميل",
phoneNumber: "رقم الهاتف",

addClient: "إضافة عميل",
updateClient: "تحديث العميل",

searchClient: "بحث باسم العميل...",

edit: "تعديل",
delete: "حذف",

clientsCount: "عدد العملاء",
casesCount: "عدد القضايا",
totalCases: "إجمالي القضايا",
totalClients: "إجمالي العملاء",
totalFiles: "إجمالي الملفات",
upcomingSessions: "الجلسات القادمة",

clientName: "اسم العميل",
caseNumber: "رقم القضية",
caseType: "نوع القضية",
court: "المحكمة",
caseStatus: "حالة القضية",
notes: "ملاحظات",

addCase: "إضافة قضية",
updateCase: "تحديث القضية",

searchClient: "بحث باسم العميل...",
allStatuses: "كل الحالات",

edit: "تعديل",
delete: "حذف",

files: "الملفات",
preview: "معاينة",
open: "فتح",
close: "إغلاق",
totalCases: "إجمالي القضايا",
totalClients: "إجمالي العملاء",
totalFiles: "إجمالي الملفات",

caseNumber: "رقم القضية",
caseType: "نوع القضية",
court: "المحكمة",
caseStatus: "حالة القضية",
notes: "ملاحظات",

exportPDF: "تصدير PDF",

allStatuses: "كل الحالات",
openCase: "مفتوحة",
closedCase: "مغلقة",
postponedCase: "مؤجلة",

preview: "معاينة",
open: "فتح",
close: "إغلاق",

edit: "تعديل",
delete: "حذف",
exportPDF: "تصدير PDF",
casesCount: "عدد القضايا",
totalCases: "إجمالي القضايا",
totalClients: "إجمالي العملاء",
totalFiles: "إجمالي الملفات",
upcomingSessions: "الجلسات القادمة",

clientName: "اسم العميل",
caseNumber: "رقم القضية",
caseType: "نوع القضية",
court: "المحكمة",
caseStatus: "حالة القضية",
notes: "ملاحظات",

addCase: "إضافة قضية",
updateCase: "تحديث القضية",

searchClient: "بحث باسم العميل...",
allStatuses: "كل الحالات",

edit: "تعديل",
delete: "حذف",

files: "الملفات",
preview: "معاينة",
open: "فتح",
close: "إغلاق",

exportPDF: "تصدير PDF",
totalSessions: "إجمالي الجلسات",
todaySessions: "جلسات اليوم",
upcomingSessions: "الجلسات القادمة",
lateSessions: "الجلسات المتأخرة",

calendar: "التقويم",
selectCase: "اختر القضية",
addSession: "إضافة جلسة",
sessionNotes: "ملاحظات",
searchSession: "بحث باسم العميل أو رقم القضية",
delete: "حذف",
caseNumber: "رقم القضية",
court: "المحكمة",
date: "التاريخ",
time: "الوقت",
upcoming: "قادمة",
completed: "تمت",
postponed: "مؤجلة",
sessionsCount: "عدد الجلسات",
tasksManagement: "إدارة المهام",
tasksDescription: "إضافة وإدارة جميع المهام في النظام",

tasksCount: "عدد المهام",

taskTitle: "عنوان المهمة",
employeeName: "اسم الموظف",

addTask: "إضافة مهمة",

task: "المهمة",
employee: "الموظف",
date: "التاريخ",
time: "الوقت",
priority: "الأولوية",
status: "الحالة",
actions: "الإجراءات",

low: "منخفضة",
medium: "متوسطة",
high: "عالية",

inProgress: "قيد التنفيذ",
completed: "مكتملة",
late: "متأخرة",

taskDetails: "تفاصيل المهمة",
comments: "التعليقات",
writeComment: "اكتب تعليق...",
send: "إرسال",
tasksManagement: "إدارة المهام",
tasksDescription: "إضافة وإدارة جميع المهام في النظام",
tasksCount: "عدد المهام",
taskTitle: "عنوان المهمة",
employeeName: "اسم الموظف",
addTask: "إضافة مهمة",
high: "عالية",
medium: "متوسطة",
low: "منخفضة",
taskDetails: "تفاصيل المهمة",
comments: "التعليقات",
writeComment: "اكتب تعليق...",
send: "إرسال",

task: "المهمة",
employee: "الموظف",

inProgress: "قيد التنفيذ",
completed: "مكتملة",
late: "متأخرة",
high: "عالية",
medium: "متوسطة",
low: "منخفضة",

inProgress: "قيد التنفيذ",
completed: "مكتملة",
late: "متأخرة",
kanbanDescription:
  "إدارة المهام بالسحب والإفلات",

totalTasks:
  "إجمالي المهام",
  totalTasks: "إجمالي المهام",
completionRate: "نسبة الإنجاز",
taskDistribution: "توزيع المهام",
statusComparison: "مقارنة الحالات",
tasks: "المهام",
totalTasks: "إجمالي المهام",
completionRate: "نسبة الإنجاز",
taskDistribution: "توزيع المهام",
statusComparison: "مقارنة الحالات",
tasks: "المهام",

completed: "مكتملة",
inProgress: "قيد التنفيذ",
late: "متأخرة",
income: "الإيرادات",
expenses: "المصروفات",
balance: "الرصيد",
transactionTitle: "عنوان العملية",
amount: "المبلغ",
addTransaction: "إضافة عملية",
financialAnalysis: "التحليل المالي",
searchTransaction: "بحث عن عملية مالية",
incomeType: "إيراد",
expenseType: "مصروف",
globalSearch: "البحث الشامل",
searchSystem: "ابحث داخل النظام...",

clients: "العملاء",
cases: "القضايا",
sessions: "الجلسات",
tasks: "المهام",
globalSearch: "البحث الشامل",
searchSystem: "ابحث داخل النظام...",
results: "عدد النتائج",

clients: "العملاء",
cases: "القضايا",
sessions: "الجلسات",
tasks: "المهام",
legalAI: "المساعد القانوني الذكي",
writeLegalQuestion: "اكتب سؤالك القانوني...",
analyzing: "⏳ جاري التحليل...",
send: "إرسال",

legalQuestion: "استشارة قانونية",
contractDraft: "صياغة عقد",
legalMemo: "مذكرة قانونية",
legalNotice: "إنذار قانوني",
caseAnalysis: "تحليل قضية",

copy: "نسخ الرد",
writeYourLegalQuestion: "اكتب سؤالك القانوني...",
aiHistory: "سجل الذكاء الاصطناعي",
recordsCount: "عدد السجلات",
question: "السؤال",
answer: "الرد",
delete: "حذف",
noDate: "لا يوجد تاريخ",
noHistory: "لا يوجد سجل للذكاء الاصطناعي",
user: "المستخدم",
model: "النموذج",
date: "التاريخ",

 

aiAnalytics: "تحليلات الذكاء الاصطناعي",
totalUsage: "إجمالي الاستخدام",
usersCount: "عدد المستخدمين",
modelsCount: "عدد النماذج",
usersUsage: "استخدام المستخدمين",
modelsUsage: "استخدام النماذج",

  "totalEvents": "إجمالي الأحداث",
  "session": "جلسة",
   


  "selectFileFirst": "اختر ملف أولاً",
  "fileUploaded": "✅ تم رفع الملف بنجاح",
  "uploading": "جاري الرفع...",
  "uploadFile": "رفع الملف",
  "openFile": "فتح الملف",
  
  "usersManagement": "إدارة المستخدمين",
  "addUser": "إضافة مستخدم",
  "totalUsers": "إجمالي المستخدمين",
  "admins": "المسؤولين",
  "lawyers": "المحامين",
  "secretaries": "السكرتارية",
  "searchUser": "بحث باسم المستخدم أو البريد الإلكتروني",
  "accessDenied": "غير مصرح لك بالدخول",
  "edit": "تعديل",
  "delete": "حذف",
  "roleUpdated": "✅ تم تحديث الدور",
  "updateFailed": "❌ فشل التحديث",
  "userDeleted": "✅ تم حذف المستخدم",
  "deleteFailed": "❌ فشل الحذف",
  "enterNewRole": "أدخل الدور الجديد: admin / lawyer / secretary",
  
  "manageUsers": "إدارة المستخدمين",
  "addUser": "إضافة مستخدم",
  "totalUsers": "إجمالي المستخدمين",
  "admins": "المسؤولين",
  "lawyers": "المحامين",
  "secretaries": "السكرتارية",
  "searchUsers": "🔍 بحث باسم المستخدم أو البريد الإلكتروني",

  "edit": "تعديل",
  "delete": "حذف",

  "unauthorizedAccess": "🚫 غير مصرح لك بالدخول",

  "updateRolePrompt": "أدخل الدور الجديد: admin / lawyer / secretary",

  "roleUpdated": "✅ تم تحديث الدور",
  "roleUpdateFailed": "❌ فشل تحديث الدور",

  "confirmDeleteUser": "هل تريد حذف المستخدم؟",

  "userDeleted": "✅ تم حذف المستخدم",
  "userDeleteFailed": "❌ فشل حذف المستخدم",
  
  "backup": "النسخ الاحتياطي",
  "createBackup": "إنشاء نسخة احتياطية",
  "restoreBackup": "استعادة نسخة احتياطية",
  "downloadBackup": "تحميل النسخة",
  "creating": "جاري الإنشاء...",
  "backupCreated": "✅ تم إنشاء النسخة الاحتياطية",
  "backupFailed": "❌ فشل إنشاء النسخة الاحتياطية",
  "backupRestored": "✅ تم استعادة النسخة الاحتياطية",
  "invalidBackup": "❌ ملف النسخة الاحتياطية غير صالح",
  "thisMonth": "هذا الشهر",

 "selectClient": "اختر العميل"

      },
  },
      

        
      

      en: {
        translation: {

          dashboard: "Dashboard",
          clients: "Clients",
          cases: "Cases",
          sessions: "Sessions",
          tasks: "Tasks",
          money: "Finance",
          users: "Users",
          kanban: "Kanban Board",
          analytics: "Analytics",
          backup: "Backup",
          search: "Search",
          ai: "AI Assistant",
          calendar: "Calendar",
          caseFiles: "Case Files",
"selectClient": "Select Client",

          files: "Files",
          statistics: "Statistics",
          lastCases: "Latest Cases",
          upcomingSessions: "Upcoming Sessions",
          todaySessions: "Today's Sessions",
          overdueSessions: "Overdue Sessions",
          totalClients: "Total Clients",
searchResults: "Search Results",
phoneNumbers: "Phone Numbers",

clientName: "Client Name",
phoneNumber: "Phone Number",

addClient: "Add Client",
updateClient: "Update Client",

searchClient: "Search Client...",
"thisMonth": "This Month",
edit: "Edit",
delete: "Delete",

clientsCount: "Clients Count",

          pdf: "PDF",
          excel: "Excel",
casesCount: "Cases Count",
totalCases: "Total Cases",
totalClients: "Total Clients",
totalFiles: "Total Files",
upcomingSessions: "Upcoming Sessions",

clientName: "Client Name",
caseNumber: "Case Number",
caseType: "Case Type",
court: "Court",
caseStatus: "Case Status",
notes: "Notes",

addCase: "Add Case",
updateCase: "Update Case",

searchClient: "Search Client...",
allStatuses: "All Statuses",

edit: "Edit",
delete: "Delete",

files: "Files",
preview: "Preview",
open: "Open",
close: "Close",
totalCases: "Total Cases",
totalClients: "Total Clients",
totalFiles: "Total Files",

caseNumber: "Case Number",
caseType: "Case Type",
court: "Court",
caseStatus: "Case Status",
notes: "Notes",

exportPDF: "Export PDF",

allStatuses: "All Statuses",
openCase: "Open",
closedCase: "Closed",
postponedCase: "Postponed",

preview: "Preview",
open: "Open",
close: "Close",

edit: "Edit",
delete: "Delete",
exportPDF: "Export PDF",
casesCount: "Cases Count",
totalCases: "Total Cases",
totalClients: "Total Clients",
totalFiles: "Total Files",
upcomingSessions: "Upcoming Sessions",

clientName: "Client Name",
caseNumber: "Case Number",
caseType: "Case Type",
court: "Court",
caseStatus: "Case Status",
notes: "Notes",

addCase: "Add Case",
updateCase: "Update Case",

searchClient: "Search Client...",
allStatuses: "All Statuses",

edit: "Edit",
delete: "Delete",

files: "Files",
preview: "Preview",
open: "Open",
close: "Close",

exportPDF: "Export PDF",
totalSessions: "Total Sessions",
todaySessions: "Today's Sessions",
upcomingSessions: "Upcoming Sessions",
lateSessions: "Late Sessions",

calendar: "Calendar",
selectCase: "Select Case",
addSession: "Add Session",
sessionNotes: "Notes",
searchSession: "Search by client or case number",
delete: "Delete",
caseNumber: "Case Number",
court: "Court",
date: "Date",
time: "Time",
upcoming: "Upcoming",
completed: "Completed",
postponed: "Postponed",
sessionsCount: "Sessions Count",
tasksManagement: "Tasks Management",
tasksDescription: "Add and manage all tasks in the system",

tasksCount: "Tasks Count",

taskTitle: "Task Title",
employeeName: "Employee Name",

addTask: "Add Task",

task: "Task",
employee: "Employee",
date: "Date",
time: "Time",
priority: "Priority",
status: "Status",
actions: "Actions",

low: "Low",
medium: "Medium",
high: "High",

inProgress: "In Progress",
completed: "Completed",
late: "Late",

taskDetails: "Task Details",
comments: "Comments",
tasksManagement: "Tasks Management",
tasksDescription: "Add and manage all tasks in the system",
tasksCount: "Tasks Count",
taskTitle: "Task Title",
employeeName: "Employee Name",
addTask: "Add Task",
high: "High",
medium: "Medium",
low: "Low",
taskDetails: "Task Details",
comments: "Comments",
writeComment: "Write a comment...",
send: "Send",

task: "Task",
employee: "Employee",

inProgress: "In Progress",
completed: "Completed",
late: "Late",
high: "High",
medium: "Medium",
low: "Low",

inProgress: "In Progress",
completed: "Completed",
late: "Late",
kanbanDescription:
  "Manage tasks with drag and drop",

totalTasks:
  "Total Tasks",
  totalTasks: "Total Tasks",
completionRate: "Completion Rate",
taskDistribution: "Task Distribution",
statusComparison: "Status Comparison",
tasks: "Tasks",
totalTasks: "Total Tasks",
completionRate: "Completion Rate",
taskDistribution: "Task Distribution",
statusComparison: "Status Comparison",
tasks: "Tasks",

completed: "Completed",
inProgress: "In Progress",
late: "Late",
income: "Income",
expenses: "Expenses",
balance: "Balance",
transactionTitle: "Transaction Title",
amount: "Amount",
addTransaction: "Add Transaction",
financialAnalysis: "Financial Analysis",
searchTransaction: "Search Transaction",
incomeType: "Income",
expenseType: "Expense",
globalSearch: "Global Search",
searchSystem: "Search in system...",

clients: "Clients",
cases: "Cases",
sessions: "Sessions",
tasks: "Tasks",
globalSearch: "Global Search",
searchSystem: "Search in system...",
results: "Results",

clients: "Clients",
cases: "Cases",
sessions: "Sessions",
tasks: "Tasks",
legalAI: "Legal AI Assistant",
writeLegalQuestion: "Write your legal question...",
analyzing: "⏳ Analyzing...",
send: "Send",

legalQuestion: "Legal Question",
contractDraft: "Contract Draft",
legalMemo: "Legal Memo",
legalNotice: "Legal Notice",
caseAnalysis: "Case Analysis",

copy: "Copy Response",
writeYourLegalQuestion:
  "Write your legal question...",
  aiHistory: "AI History",
  recordsCount: "Records Count",
  question: "Question",
  answer: "Answer",
  delete: "Delete",
  noDate: "No Date",
  noHistory: "No AI History Found",
  user: "User",
  model: "Model",
  date: "Date",

  aiAnalytics: "AI Analytics",
  totalUsage: "Total Usage",
  usersCount: "Users Count",
  modelsCount: "Models Count",
  usersUsage: "Users Usage",
  modelsUsage: "Models Usage",

  "totalEvents": "Total Events",
  "session": "Session",
  
  "selectFileFirst": "Please select a file first",
  "fileUploaded": "✅ File uploaded successfully",
  "uploading": "Uploading...",
  "uploadFile": "Upload File",
  "openFile": "Open File",
  
  "manageUsers": "Users Management",
  "addUser": "Add User",
  "totalUsers": "Total Users",
  "admins": "Admins",
  "lawyers": "Lawyers",
  "secretaries": "Secretaries",
  "searchUsers": "🔍 Search by name or email",

  "edit": "Edit",
  "delete": "Delete",

  "unauthorizedAccess": "🚫 Access Denied",

  "updateRolePrompt": "Enter new role: admin / lawyer / secretary",

  "roleUpdated": "✅ Role updated successfully",
  "roleUpdateFailed": "❌ Failed to update role",

  "confirmDeleteUser": "Do you want to delete this user?",

  "userDeleted": "✅ User deleted successfully",
  "userDeleteFailed": "❌ Failed to delete user",

  "backup": "Backup",
  "createBackup": "Create Backup",
  "restoreBackup": "Restore Backup",
  "downloadBackup": "Download Backup",
  "creating": "Creating...",
  "backupCreated": "✅ Backup created successfully",
  "backupFailed": "❌ Failed to create backup",
  "backupRestored": "✅ Backup restored successfully",
  "invalidBackup": "❌ Invalid backup file"

  
  
        
      },
      },
    },

  });

export default i18n;