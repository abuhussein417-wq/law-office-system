import { useMemo } from "react";

export const useDashboardStats = (data, today) => {
  return useMemo(() => {
    const emptyStats = {
      clientsCount: 0,
      usersCount: 0,
      filesCount: 0,

      casesCount: 0,
      openCases: 0,
      closedCases: 0,

      openTasks: 0,
      completedTasks: 0,
      completionRate: 0,

      sessionsCount: 0,
      todaySessions: 0,
      upcomingSessions: 0,
      overdueSessions: 0,

      totalIncome: 0,
      incomeThisMonth: 0,
      averageIncomePerCase: 0,
    };

    if (!data) return emptyStats;

    const parseDate = (value) => {
      if (!value) return null;

      try {
        const date =
          typeof value?.toDate === "function"
            ? value.toDate()
            : new Date(value);

        if (isNaN(date.getTime())) return null;

        date.setHours(0, 0, 0, 0);

        return date;
      } catch {
        return null;
      }
    };

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const todayStr = today.toISOString().split("T")[0];

    // ===== الإيرادات =====

    const incomeTransactions =
      data.money?.filter((m) => m.type === "income") || [];

    const totalIncome = incomeTransactions.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );

    const incomeThisMonth = incomeTransactions
      .filter((item) => {
        const date = parseDate(item.date);

        if (!date) return false;

        return (
          date.getMonth() === currentMonth &&
          date.getFullYear() === currentYear
        );
      })
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);

    // ===== القضايا =====

    const casesCount = data.cases?.length || 0;

    const openCases =
      data.cases?.filter(
        (c) =>
          c.status !== "مغلقة" &&
          c.status !== "closed"
      ).length || 0;

    const closedCases =
      data.cases?.filter(
        (c) =>
          c.status === "مغلقة" ||
          c.status === "closed"
      ).length || 0;

    // ===== المهام =====

    const totalTasks = data.tasks?.length || 0;

   const completedTasks =
  data.tasks?.filter(
    (t) =>
      t.status === "مكتملة" ||
      t.status === "completed"
  ).length || 0;

const openTasks =
  data.tasks?.filter(
    (t) =>
      t.status !== "مكتملة" &&
      t.status !== "completed"
  ).length || 0;
    const completionRate =
      totalTasks > 0
        ? Math.round((completedTasks / totalTasks) * 100)
        : 0;

    // ===== الجلسات =====

    const sessionsCount = data.sessions?.length || 0;

    const todaySessions =
      data.sessions?.filter((session) => {
        const sessionDate = parseDate(session.date);

        if (!sessionDate) return false;

        return (
          sessionDate.toISOString().split("T")[0] ===
          todayStr
        );
      }).length || 0;

    const upcomingSessions =
      data.sessions?.filter((session) => {
        const sessionDate = parseDate(session.date);

        return sessionDate && sessionDate > today;
      }).length || 0;

    const overdueSessions =
      data.sessions?.filter((session) => {
        const sessionDate = parseDate(session.date);

        return (
          sessionDate &&
          sessionDate < today &&
          session.status !== "تمت"
        );
      }).length || 0;

    return {
      clientsCount: data.clients?.length || 0,
      usersCount: data.users?.length || 0,
      filesCount: data.files?.length || 0,

      casesCount,
      openCases,
      closedCases,

      openTasks,
      completedTasks,
      completionRate,

      sessionsCount,
      todaySessions,
      upcomingSessions,
      overdueSessions,

      totalIncome,
      incomeThisMonth,

      averageIncomePerCase:
        casesCount > 0
          ? Math.round(totalIncome / casesCount)
          : 0,
    };
  }, [data, today]);
};