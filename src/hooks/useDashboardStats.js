import { useMemo } from "react";

export const useDashboardStats = (data, today) => {
  return useMemo(() => {
    if (!data) return { 
      clientsCount: 0, usersCount: 0, filesCount: 0, 
      casesCount: 0, openCases: 0, closedCases: 0, 
      tasksCount: 0, completedTasks: 0, completionRate: 0,
      todaySessions: 0, upcomingSessions: 0, overdueSessions: 0, sessionsCount: 0, 
      totalIncome: 0, incomeThisMonth: 0, averageIncomePerCase: 0
    };

    const parseDate = (date) => {
      if (!date) return null;
      const d = new Date(`${date}T00:00:00`);
      if (isNaN(d.getTime())) return null;
      d.setHours(0, 0, 0, 0);
      return d;
    };

    const now = new Date();
    const todayStr = today.toISOString().split("T")[0];
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const totalIncome = data.money
      ?.filter((m) => m.type === "income")
      .reduce((acc, m) => acc + Number(m.amount || 0), 0) || 0;

    return {
      clientsCount: data.clients?.length || 0,
      usersCount: data.users?.length || 0,
      filesCount: data.files?.length || 0,

      casesCount: data.cases?.length || 0,
      openCases: data.cases?.filter((c) => c.status !== "مغلقة").length || 0,
      closedCases: data.cases?.filter((c) => c.status === "مغلقة").length || 0,

      tasksCount: data.tasks?.filter((t) => (t.status || "") !== "مكتملة").length || 0,
      completedTasks: data.tasks?.filter((t) => t.status === "مكتملة").length || 0,
      completionRate: (data.tasks?.length || 0) > 0 
        ? Math.round((data.tasks.filter((t) => t.status === "مكتملة").length / data.tasks.length) * 100) 
        : 0,

      sessionsCount: data.sessions?.length || 0,
      todaySessions: data.sessions?.filter((s) => s.date === todayStr).length || 0,
      upcomingSessions: data.sessions?.filter((s) => {
        const d = parseDate(s.date);
        return d && d > today;
      }).length || 0,
      overdueSessions: data.sessions?.filter((s) => {
        const d = parseDate(s.date);
        return d && d < today && s.status !== "تمت";
      }).length || 0,

      totalIncome: totalIncome,
      incomeThisMonth: data.money
        ?.filter((m) => {
          if (m.type !== "income" || !m.date) return false;
          const d = new Date(m.date);
          return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        })
        .reduce((acc, m) => acc + Number(m.amount || 0), 0) || 0,
        
      averageIncomePerCase: (data.cases?.length || 0) > 0
        ? Math.round(totalIncome / data.cases.length)
        : 0,
    };
  }, [data, today]);
};