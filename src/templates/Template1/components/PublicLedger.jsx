import React, { useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import FadeInSection from '../../../components/common/FadeInSection';
import { events } from '../../../data/content';
import { eventsFr, calendarI18nFr } from '../../../data/contentFr';

const defaultMonthNamesEn = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function PublicLedger({ lang = 'en', onRegisterEvent }) {
  const currentEvents = lang === 'fr' ? eventsFr : events;
  const i18n = lang === 'fr'
    ? calendarI18nFr
    : {
        sectionKicker: 'Upcoming Itinerary',
        sectionTitle: 'Upcoming Keynotes, Tabletop Sessions & Forums',
        calendarHeader: 'Executive Calendar',
        yearRange: '2026–2027',
        monthNames: defaultMonthNamesEn,
        weekDays: ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'],
        scheduledForum: 'Scheduled Forum',
        clearDateFilter: 'Clear date filter ×',
        reset: 'Reset',
        noEvents: 'No public engagements are scheduled for this date.',
        locationLabel: 'Location:',
        prevMonth: 'Previous month',
        nextMonth: 'Next month',
        registerButton: 'Register',
        registerForEvent: 'Register for this Event',
      };

  const handleRegister = (event) => {
    if (typeof onRegisterEvent === 'function') {
      onRegisterEvent(event);
    } else if (typeof window !== 'undefined') {
      const targetUrl = event?.slug ? `/register/${event.slug}` : '/register';
      window.history.pushState({ slug: event?.slug }, '', targetUrl);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const monthNames = i18n.monthNames;

  // Only show calendar views for months that have events
  const availableMonths = React.useMemo(() => {
    const monthsMap = new Map();
    currentEvents.forEach((e) => {
      const startKey = `${e.date.getFullYear()}-${e.date.getMonth()}`;
      if (!monthsMap.has(startKey)) {
        monthsMap.set(startKey, new Date(e.date.getFullYear(), e.date.getMonth(), 1));
      }
      if (e.endDate) {
        const endKey = `${e.endDate.getFullYear()}-${e.endDate.getMonth()}`;
        if (!monthsMap.has(endKey)) {
          monthsMap.set(endKey, new Date(e.endDate.getFullYear(), e.endDate.getMonth(), 1));
        }
      }
    });
    const sorted = Array.from(monthsMap.values()).sort((a, b) => a.getTime() - b.getTime());
    return sorted.length > 0 ? sorted : [new Date(2027, 0, 1)];
  }, [currentEvents]);

  const [currentMonthIndex, setCurrentMonthIndex] = useState(0);
  const currentMonthDate = availableMonths[currentMonthIndex] || availableMonths[0];
  const [expandedEventId, setExpandedEventId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);

  const nextMonth = () => {
    if (currentMonthIndex < availableMonths.length - 1) {
      setCurrentMonthIndex((prev) => prev + 1);
      setSelectedDate(null);
      setExpandedEventId(null);
    }
  };

  const prevMonth = () => {
    if (currentMonthIndex > 0) {
      setCurrentMonthIndex((prev) => prev - 1);
      setSelectedDate(null);
      setExpandedEventId(null);
    }
  };

  const daysInMonth = new Date(
    currentMonthDate.getFullYear(),
    currentMonthDate.getMonth() + 1,
    0
  ).getDate();

  const firstDayIndex = new Date(
    currentMonthDate.getFullYear(),
    currentMonthDate.getMonth(),
    1
  ).getDay();

  const getEventsForDate = (day) => {
    return currentEvents.filter((e) => {
      const currentYear = currentMonthDate.getFullYear();
      const currentMonth = currentMonthDate.getMonth();

      const startYear = e.date.getFullYear();
      const startMonth = e.date.getMonth();
      const startDay = e.date.getDate();

      if (e.endDate) {
        const endYear = e.endDate.getFullYear();
        const endMonth = e.endDate.getMonth();
        const endDay = e.endDate.getDate();

        const check = new Date(currentYear, currentMonth, day).getTime();
        const start = new Date(startYear, startMonth, startDay).getTime();
        const end = new Date(endYear, endMonth, endDay).getTime();
        return check >= start && check <= end;
      }

      return startYear === currentYear && startMonth === currentMonth && startDay === day;
    });
  };

  const handleDateClick = (day) => {
    const dateObj = new Date(
      currentMonthDate.getFullYear(),
      currentMonthDate.getMonth(),
      day
    );

    if (selectedDate && selectedDate.getTime() === dateObj.getTime()) {
      setSelectedDate(null);
      setExpandedEventId(null);
    } else {
      setSelectedDate(dateObj);
      const dayEvents = getEventsForDate(day);
      if (dayEvents.length > 0) {
        setExpandedEventId(dayEvents[0].id);
      }
    }
  };

  const filteredEvents = currentEvents
    .filter((e) => {
      if (!selectedDate) return true;
      const targetTime = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate()
      ).getTime();

      const startTime = new Date(
        e.date.getFullYear(),
        e.date.getMonth(),
        e.date.getDate()
      ).getTime();

      const endTime = e.endDate
        ? new Date(
            e.endDate.getFullYear(),
            e.endDate.getMonth(),
            e.endDate.getDate()
          ).getTime()
        : startTime;

      return targetTime >= startTime && targetTime <= endTime;
    })
    .sort((a, b) => a.date - b.date);

  return (
    <section id="events" className="bg-[#0C1B26] py-32 px-6 md:px-16 text-[#FBFAF5]">
      <div className="max-w-5xl mx-auto">
        <FadeInSection>
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-4">
            <div>
              <h2 className="text-[0.7rem] md:text-xs tracking-[0.35em] uppercase font-sans font-medium text-[#B48B44] mb-3">
                {i18n.sectionKicker}
              </h2>
              <p className="text-3xl md:text-4xl lg:text-5xl font-serif text-[#FBFAF5] leading-tight">
                {i18n.sectionTitle}
              </p>
            </div>
            {selectedDate && (
              <button
                onClick={() => setSelectedDate(null)}
                className="text-xs uppercase tracking-widest text-[#B48B44] hover:text-[#FBFAF5] transition-colors cursor-pointer self-start md:self-auto"
              >
                {i18n.clearDateFilter}
              </button>
            )}
          </div>

          <div className="flex flex-col md:flex-row gap-12 lg:gap-16 items-start">
            {/* The Diplomatic Calendar Module */}
            <div className="w-full md:w-5/12 lg:w-4/12 bg-gradient-to-b from-[#0F2231] to-[#0A1620] p-7 md:p-8 border border-[#B48B44]/35 self-start rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.45)] relative overflow-hidden backdrop-blur-sm">
              {/* Subtle ambient gold radial glow */}
              <div className="absolute top-0 right-0 w-48 h-48 bg-[radial-gradient(circle_at_top_right,rgba(180,139,68,0.15),transparent_70%)] pointer-events-none" />

              {/* Diplomatic Ledger Header */}
              <div className="flex items-center justify-between pb-4 border-b border-[#FBFAF5]/10 mb-6">
                <span className="text-[0.62rem] tracking-[0.28em] uppercase text-[#B48B44] font-medium flex items-center gap-1.5 font-mono">
                  <Calendar className="w-3.5 h-3.5 text-[#B48B44]" />
                  {i18n.calendarHeader}
                </span>
                <span className="text-[0.65rem] text-[#FBFAF5]/40 font-mono tracking-wider">
                  {i18n.yearRange}
                </span>
              </div>

              {/* Month Selector & Controls */}
              <div className="flex justify-between items-center mb-6">
                <div className="text-2xl font-serif text-[#FBFAF5] tracking-tight">
                  {monthNames[currentMonthDate.getMonth()]}{' '}
                  <span className="font-sans text-lg font-light text-[#B48B44] ml-1">
                    {currentMonthDate.getFullYear()}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={prevMonth}
                    disabled={currentMonthIndex <= 0}
                    className={`w-8 h-8 rounded-full border border-[#FBFAF5]/15 flex items-center justify-center transition-all ${
                      currentMonthIndex <= 0
                        ? 'opacity-20 cursor-not-allowed border-transparent'
                        : 'hover:bg-[#B48B44]/20 hover:border-[#B48B44] text-[#FBFAF5] cursor-pointer'
                    }`}
                    aria-label={i18n.prevMonth}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={nextMonth}
                    disabled={currentMonthIndex >= availableMonths.length - 1}
                    className={`w-8 h-8 rounded-full border border-[#FBFAF5]/15 flex items-center justify-center transition-all ${
                      currentMonthIndex >= availableMonths.length - 1
                        ? 'opacity-20 cursor-not-allowed border-transparent'
                        : 'hover:bg-[#B48B44]/20 hover:border-[#B48B44] text-[#FBFAF5] cursor-pointer'
                    }`}
                    aria-label={i18n.nextMonth}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Weekday Strip */}
              <div className="grid grid-cols-7 gap-1 mb-3 text-[0.65rem] tracking-[0.2em] font-mono font-medium text-[#B48B44]/90 text-center py-1.5 bg-[#FBFAF5]/5 rounded-lg border border-[#FBFAF5]/5">
                {i18n.weekDays.map((dayLabel, idx) => (
                  <div key={idx}>{dayLabel}</div>
                ))}
              </div>

              {/* Days Grid */}
              <div className="grid grid-cols-7 gap-y-2 gap-x-1 text-center">
                {Array.from({ length: firstDayIndex }).map((_, i) => (
                  <div key={`empty-${i}`} className="p-2" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const dayEvents = getEventsForDate(day);
                  const hasEvent = dayEvents.length > 0;
                  const isSelected =
                    selectedDate?.getDate() === day &&
                    selectedDate?.getMonth() === currentMonthDate.getMonth() &&
                    selectedDate?.getFullYear() === currentMonthDate.getFullYear();

                  return (
                    <div key={day} className="flex items-center justify-center p-0.5">
                      <button
                        onClick={() => handleDateClick(day)}
                        disabled={!hasEvent}
                        className={`w-8 h-8 rounded-full flex flex-col items-center justify-center transition-all duration-300 font-sans text-xs relative ${
                          hasEvent
                            ? isSelected
                              ? 'bg-[#9D2933] text-[#FBFAF5] font-semibold border-2 border-[#B48B44] shadow-[0_0_12px_rgba(180,139,68,0.5)] scale-110'
                              : 'border-2 border-[#B48B44] text-[#FBFAF5] font-medium bg-[#B48B44]/15 hover:bg-[#B48B44]/30 hover:scale-105 cursor-pointer shadow-sm'
                            : 'opacity-25 cursor-default text-[#FBFAF5]'
                        }`}
                      >
                        <span>{day}</span>
                        {hasEvent && !isSelected && (
                          <span className="w-1 h-1 rounded-full bg-[#B48B44] -mt-0.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Calendar Footer / Legend */}
              <div className="mt-7 pt-4 border-t border-[#FBFAF5]/10 flex items-center justify-between text-[0.65rem] tracking-wider text-[#FBFAF5]/60 font-mono">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full border border-[#B48B44] bg-[#B48B44]/30 inline-block" />
                  <span className="text-[#FBFAF5]/80 uppercase">{i18n.scheduledForum}</span>
                </div>
                {selectedDate && (
                  <button
                    onClick={() => setSelectedDate(null)}
                    className="text-[#B48B44] hover:text-[#FBFAF5] uppercase tracking-wider underline underline-offset-2 transition-colors cursor-pointer"
                  >
                    {i18n.reset}
                  </button>
                )}
              </div>
            </div>

            {/* The Event List with Vertical Timeline Track: capped at 3 events with its own scroll down when >3 events */}
            <div
              className={`w-full md:w-7/12 lg:w-8/12 relative ${
                filteredEvents.length > 3
                  ? 'max-h-[600px] overflow-y-auto pr-2 sm:pr-3 [scrollbar-width:thin] [scrollbar-color:rgba(180,139,68,0.4)_rgba(251,250,245,0.05)] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-[#FBFAF5]/5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#B48B44]/40 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#B48B44]/70'
                  : ''
              }`}
            >
              {/* Continuous Vertical Timeline Line running straight through circle markers */}
              <div
                className="absolute left-[18px] -translate-x-1/2 top-8 bottom-8 w-[1.5px] bg-[#9D2933]/50 pointer-events-none"
                aria-hidden="true"
              />

              <div>
                {filteredEvents.map((event, idx) => {
                  const isExpanded = expandedEventId === event.id;
                  const registerHref = event.slug ? `/register/${event.slug}` : '/register';
                  const isExternal = Boolean(event.externalRegisterUrl);
                  const topCtaLabel =
                    event.ctaLabel || i18n.registerButton || (lang === 'fr' ? "S'inscrire" : 'Register');
                  const expandedCtaLabel =
                    event.ctaFullLabel ||
                    i18n.registerForEvent ||
                    (lang === 'fr' ? "S'inscrire à cet événement" : 'Register for this Event');
                  const descriptionParagraphs = String(event.description || '').split('\n\n');

                  return (
                    <React.Fragment key={event.id}>
                      {/* Divider line begins where the words begin (ml-11 sm:ml-12), never intersecting the red timeline line */}
                      {idx > 0 && (
                        <div
                          className="border-t border-[#FBFAF5]/10 ml-11 sm:ml-12"
                          aria-hidden="true"
                        />
                      )}
                      <div
                        onClick={() =>
                          setExpandedEventId(expandedEventId === event.id ? null : event.id)
                        }
                        className="group cursor-pointer py-8 pl-11 sm:pl-12 relative transition-colors duration-500"
                      >
                        <div className="flex flex-col md:flex-row justify-between md:items-center mb-4 gap-2">
                          <div className="text-sm tracking-widest text-[#B48B44] uppercase mb-2 md:mb-0 relative flex items-center">
                            {/* Circular Hollow Node Marker on Line (Red by default, Yellow/Gold when highlighted) */}
                            <div
                              className={`absolute -left-[26px] sm:-left-[30px] top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#0C1B26] border-2 transition-all duration-300 pointer-events-none ${
                                isExpanded
                                  ? 'border-[#B48B44] shadow-[0_0_12px_rgba(180,139,68,0.7)] scale-125'
                                  : 'border-[#9D2933] shadow-[0_0_8px_rgba(157,41,51,0.4)] group-hover:border-[#B48B44] group-hover:shadow-[0_0_12px_rgba(180,139,68,0.7)] group-hover:scale-125'
                              }`}
                              aria-hidden="true"
                            />
                            <span>
                              {event.dateDisplay ||
                                `${monthNames[event.date.getMonth()].substring(0, 3)} ${event.date.getDate()}`}{' '}
                              — {event.city}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-xs uppercase tracking-widest border border-[#FBFAF5]/20 px-3 py-1 group-hover:border-[#B48B44] transition-colors duration-500 inline-block w-max rounded-sm text-[#FBFAF5]/80">
                              {event.type}
                            </span>
                            {isExternal ? (
                              <a
                                href={event.externalRegisterUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="group/btn inline-flex items-center gap-1.5 px-3 py-1 text-xs uppercase tracking-widest bg-[#B48B44] hover:bg-[#FBFAF5] text-[#0C1B26] font-medium rounded-sm transition-all duration-300 cursor-pointer shadow-sm hover:shadow"
                                aria-label={`${topCtaLabel} — ${event.title}`}
                              >
                                <span>{topCtaLabel}</span>
                                <span className="transition-transform duration-300 group-hover/btn:translate-x-0.5">→</span>
                              </a>
                            ) : (
                              <a
                                href={registerHref}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleRegister(event);
                                }}
                                className="group/btn inline-flex items-center gap-1.5 px-3 py-1 text-xs uppercase tracking-widest bg-[#B48B44] hover:bg-[#FBFAF5] text-[#0C1B26] font-medium rounded-sm transition-all duration-300 cursor-pointer shadow-sm hover:shadow"
                                aria-label={`${topCtaLabel} — ${event.title}`}
                              >
                                <span>{topCtaLabel}</span>
                                <span className="transition-transform duration-300 group-hover/btn:translate-x-0.5">→</span>
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="text-2xl md:text-3xl font-serif mb-2 text-[#FBFAF5] group-hover:text-[#B48B44] transition-colors duration-500 flex justify-between items-center gap-3">
                          <span>{event.title}</span>
                          <ChevronDown
                            className={`w-5 h-5 shrink-0 text-[#FBFAF5]/30 transition-transform duration-700 ${
                              expandedEventId === event.id ? 'rotate-180 text-[#9D2933]' : ''
                            }`}
                          />
                        </div>
                        <div className="text-base font-light text-[#FBFAF5]/70 leading-relaxed">{event.summary}</div>

                        {/* Expandable Details */}
                        <div
                          className={`overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] ${
                            expandedEventId === event.id
                              ? 'max-h-[1200px] opacity-100 mt-6'
                              : 'max-h-0 opacity-0 mt-0'
                          }`}
                        >
                          <div className="pt-6 border-t border-[#FBFAF5]/10 text-base md:text-lg font-light text-[#FBFAF5]/85 leading-relaxed bg-[#FBFAF5]/5 p-6 border-l-2 border-l-[#9D2933] rounded-sm">
                            <div className="space-y-3">
                              {descriptionParagraphs.map((paragraph, pIdx) => (
                                <p key={pIdx}>{paragraph}</p>
                              ))}
                            </div>
                            {isExternal && (
                              <div className="mt-4 pt-4 border-t border-[#FBFAF5]/10 text-xs font-mono tracking-wider text-[#B48B44] space-y-1">
                                {event.venue && (
                                  <div>
                                    {i18n.locationLabel} {event.venue}
                                    {event.time ? ` · ${event.time}` : ''}
                                  </div>
                                )}
                                {event.fee && (
                                  <div className="text-[#FBFAF5]/65">
                                    {lang === 'fr' ? 'Tarif :' : 'Fee:'} {event.fee}
                                    {event.applicationsClose
                                      ? ` · ${lang === 'fr' ? 'Clôture :' : 'Applications close:'} ${event.applicationsClose}`
                                      : ''}
                                  </div>
                                )}
                              </div>
                            )}
                            <div className="mt-5 pt-4 border-t border-[#FBFAF5]/10 flex flex-wrap items-center justify-end gap-3">
                              {isExternal ? (
                                <>
                                  <a
                                    href={registerHref}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      handleRegister(event);
                                    }}
                                    className="inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-widest border border-[#FBFAF5]/25 hover:border-[#B48B44] text-[#FBFAF5]/90 hover:text-[#B48B44] rounded-sm transition-all duration-300 cursor-pointer"
                                  >
                                    <span>{lang === 'fr' ? "Voir l'affiche" : 'View Poster'}</span>
                                  </a>
                                  <a
                                    href={event.externalRegisterUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="group/btn inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-widest bg-[#B48B44] hover:bg-[#FBFAF5] text-[#0C1B26] font-medium rounded-sm transition-all duration-300 cursor-pointer shadow-md"
                                  >
                                    <span>{expandedCtaLabel}</span>
                                    <span className="transition-transform duration-300 group-hover/btn:translate-x-0.5">→</span>
                                  </a>
                                </>
                              ) : (
                                <a
                                  href={registerHref}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleRegister(event);
                                  }}
                                  className="group/btn inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-widest bg-[#B48B44] hover:bg-[#FBFAF5] text-[#0C1B26] font-medium rounded-sm transition-all duration-300 cursor-pointer shadow-md"
                                >
                                  <span>{expandedCtaLabel}</span>
                                  <span className="transition-transform duration-300 group-hover/btn:translate-x-0.5">→</span>
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>

              {filteredEvents.length === 0 && (
                <div className="py-16 text-center text-[#FBFAF5]/40 font-light italic tracking-wide">
                  {i18n.noEvents}
                </div>
              )}
            </div>
          </div>
        </FadeInSection>
      </div>
    </section>
  );
}
