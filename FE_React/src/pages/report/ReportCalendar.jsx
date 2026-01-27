import { ChevronLeft, ChevronRight } from "lucide-react";

const WEEK_LABELS = ["월", "화", "수", "목", "금", "토", "일"];

function toYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getKstYMD() {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = fmt.formatToParts(new Date());
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    ymd: `${map.year}-${map.month}-${map.day}`,
    year: Number(map.year),
    month: Number(map.month),
  };
}

function buildMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const startIndex = (firstDay.getDay() + 6) % 7;
  const startDate = new Date(year, month, 1 - startIndex);

  const days = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    days.push({
      date: d,
      ymd: toYMD(d),
      isCurrentMonth: d.getMonth() === month,
    });
  }
  return days;
}

export default function ReportCalendar({
  monthDate,
  selectedDate,
  dayMetaMap,
  onDateSelect,
  onMonthChange,
}) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const days = buildMonthGrid(year, month);

  const onPrevMonth = () => onMonthChange(new Date(year, month - 1, 1));
  const onNextMonth = () => onMonthChange(new Date(year, month + 1, 1));

  const jumpToday = () => {
    const kst = getKstYMD();
    onMonthChange(new Date(kst.year, kst.month - 1, 1));
    onDateSelect(kst.ymd);
  };

  return (
    <div className="calendarPanel">
      <div className="calendarHeader">
        <div className="calendarMonthNav">
          <button type="button" className="calendarNavBtn" onClick={onPrevMonth}>
            <ChevronLeft size={18} />
          </button>
          <div className="calendarTitle">
            {year}. {month + 1}
          </div>
          <button type="button" className="calendarNavBtn" onClick={onNextMonth}>
            <ChevronRight size={18} />
          </button>
        </div>
        <button type="button" className="calendarTodayBtn" onClick={jumpToday}>
          Today
        </button>
      </div>

      <div className="calendarWeekRow">
        {WEEK_LABELS.map((label) => (
          <div key={label} className="calendarWeekday">
            {label}
          </div>
        ))}
      </div>

      <div className="calendarDates">
        {days.map((day) => {
          const meta = dayMetaMap[day.ymd];
          const isSelected = day.ymd === selectedDate;
          return (
            <button
              key={day.ymd}
              type="button"
              className={`calendarCell ${day.isCurrentMonth ? "current" : "outside"} ${
                meta ? `level-${meta.level}` : ""
              }`}
              onClick={() => onDateSelect(day.ymd)}
            >
              <div className={`calendarDate ${isSelected ? "selected" : ""}`}>
                {day.date.getDate()}
              </div>
              {meta && <div className="calendarMeta">{meta.label}</div>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
