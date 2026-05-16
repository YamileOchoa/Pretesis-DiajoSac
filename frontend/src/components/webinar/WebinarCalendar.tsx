import React from "react";
import type { Webinar } from "@/types/Webinar";
import styles from "./webinar-calendar.module.css";

interface WebinarCalendarProps {
  webinars: Webinar[];
}

export default function WebinarCalendar({ webinars }: WebinarCalendarProps) {
  function formatSpanishDate(dateStr: string): string {
    const date = new Date(dateStr);
    const day = date.getDate();
    const months = [
      "Enero",
      "Febrero",
      "Marzo",
      "Abril",
      "Mayo",
      "Junio",
      "Julio",
      "Agosto",
      "Septiembre",
      "Octubre",
      "Noviembre",
      "Diciembre",
    ];
    const month = months[date.getMonth()];
    const year = date.getFullYear();

    return `${day} de ${month}, ${year}`;
  }

  return (
    <div className={styles.calendarContainer}>
      <div className={styles.calendarHeader}>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
          <line x1="16" y1="2" x2="16" y2="6"></line>
          <line x1="8" y1="2" x2="8" y2="6"></line>
          <line x1="3" y1="10" x2="21" y2="10"></line>
        </svg>
        <h3>Calendario de Eventos</h3>
      </div>

      <div className={styles.eventsList}>
        {webinars.length === 0 ? (
          <p className={styles.noEvents}>
            No hay webinars programados por el momento.
          </p>
        ) : (
          webinars.map((webinar) => (
            <div key={webinar.id} className={styles.eventCard} data-webinar-id={webinar.id}>
              <div className={styles.eventDate}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#01b051"
                  strokeWidth="2"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span>{formatSpanishDate(webinar.event_date)}</span>
              </div>

              <h4 className={styles.eventTitle}>{webinar.title}</h4>

              <div className={styles.eventTime}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>
                  {webinar.start_time} - {webinar.end_time}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
