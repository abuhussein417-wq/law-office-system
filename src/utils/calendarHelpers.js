import i18next from "i18next";

export const getStatusLabel = (status) => {
  switch (status) {
    case "pending":
      return `⏳ ${i18next.t("calendar.statusPending", "Pending")}`;

    case "inProgress":
      return `🟡 ${i18next.t("calendar.statusInProgress", "In Progress")}`;

    case "completed":
      return `✅ ${i18next.t("calendar.statusCompleted", "Completed")}`;

    case "cancelled":
      return `❌ ${i18next.t("calendar.statusCancelled", "Cancelled")}`;

    case "postponed":
      return `📅 ${i18next.t("calendar.statusPostponed", "Postponed")}`;

    default:
      return status || "-";
  }
};

export const getPriorityLabel = (priority) => {
  switch (priority) {
    case "high":
      return `🔴 ${i18next.t("calendar.priorityHigh", "High")}`;

    case "medium":
      return `🟡 ${i18next.t("calendar.priorityMedium", "Medium")}`;

    case "low":
      return `🟢 ${i18next.t("calendar.priorityLow", "Low")}`;

    default:
      return priority || "-";
  }
};

export const getStatusClass = (status) => {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-700";

    case "pending":
      return "bg-blue-100 text-blue-700";

    case "inProgress":
      return "bg-yellow-100 text-yellow-700";

    case "cancelled":
      return "bg-red-100 text-red-700";

    case "postponed":
      return "bg-orange-100 text-orange-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
};

export const getPriorityClass = (priority) => {
  switch (priority) {
    case "high":
      return "bg-red-100 text-red-700";

    case "medium":
      return "bg-yellow-100 text-yellow-700";

    case "low":
      return "bg-green-100 text-green-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
};