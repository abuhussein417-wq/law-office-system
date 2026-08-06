import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import arLocale from "@fullcalendar/core/locales/ar";
import { useTranslation } from "react-i18next";

export default function FullCalendarView({
  events = [],
  onDateClick,
  onEventClick,
  onEventDrop,
  onMoreClick,
}) {
  const { t, i18n } = useTranslation();
  const isArabic = i18n.language === "ar";
  const calendarKey = `${i18n.language}-${events.length}`;

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <FullCalendar
        key={calendarKey}
        plugins={[
          dayGridPlugin,
          timeGridPlugin,
          interactionPlugin,
        ]}
        initialView="dayGridMonth"
        locale={isArabic ? arLocale : undefined}
        direction="rtl"
        firstDay={6}
        editable
        selectable
        droppable
        weekends
        dayMaxEvents={2}
        eventDisplay="block"
        height="auto"

        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "dayGridMonth,timeGridWeek,timeGridDay",
        }}

        buttonText={{
          today: t("calendar.today", "Today"),
          month: t("calendar.month", "Month"),
          week: t("calendar.week", "Week"),
          day: t("calendar.day", "Day"),
        }}

        events={events}

        eventClassNames={() => [
          "rounded-lg",
          "shadow-sm",
          "px-2",
          "py-1",
          "text-xs",
          "font-semibold",
          "cursor-pointer",
        ]}

        dateClick={onDateClick}
        eventClick={onEventClick}
        eventDrop={onEventDrop}
        moreLinkClick={(info) => {
  onMoreClick?.(info);
  return "none";
}}
      />
    </div>
  );
}