import {
  addDays,
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  differenceInCalendarWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { ru } from 'date-fns/locale'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { IconButton } from '../../components/ui/Button'
import { capitalize, periodLabel, periodStartKey, toISODate } from '../../lib/dates'
import { cn } from '../../lib/utils'
import type { ISODate } from '../../types/models'

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const WEEK_OPTS = { weekStartsOn: 1 as const }

interface PeriodDatePickerProps {
  mode: 'day' | 'week'
  value: ISODate
  onChange: (date: ISODate) => void
  /** Для day: даты 'yyyy-MM-dd' с целями; для week: понедельники 'yyyy-MM-dd' с целями */
  markedDates: Set<ISODate>
}

export function PeriodDatePicker({ mode, value, onChange, markedDates }: PeriodDatePickerProps) {
  const [expanded, setExpanded] = useState(false)
  const [viewMonth, setViewMonth] = useState<Date>(() => startOfMonth(parseISO(value)))

  const [today] = useState(() => new Date())
  const todayStr = useMemo(() => toISODate(today), [today])
  const currentWeekKey = useMemo(() => periodStartKey('week', today), [today])
  const selectedDate = useMemo(() => parseISO(value), [value])

  const isCurrentPeriod = mode === 'day' ? value === todayStr : value === currentWeekKey

  const relativeTag = useMemo(() => {
    if (mode === 'day') {
      const diff = differenceInCalendarDays(selectedDate, today)
      if (diff === 0) return 'Сегодня'
      if (diff === -1) return 'Вчера'
      if (diff === 1) return 'Завтра'
      return null
    }
    const diffWeeks = differenceInCalendarWeeks(selectedDate, today, WEEK_OPTS)
    if (diffWeeks === 0) return 'Эта неделя'
    if (diffWeeks === -1) return 'Прошлая'
    if (diffWeeks === 1) return 'Следующая'
    return null
  }, [mode, selectedDate, today])

  const calendarWeeks = useMemo(() => {
    const monthStart = startOfMonth(viewMonth)
    const monthEnd = endOfMonth(viewMonth)
    const days = eachDayOfInterval({
      start: startOfWeek(monthStart, WEEK_OPTS),
      end: endOfWeek(monthEnd, WEEK_OPTS),
    })
    const weeks: Date[][] = []
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7))
    }
    return weeks
  }, [viewMonth])

  const selectDate = (date: Date) => {
    const nextKey = mode === 'week' ? periodStartKey('week', date) : toISODate(date)
    onChange(nextKey)
    if (!isSameMonth(date, viewMonth)) {
      setViewMonth(startOfMonth(date))
    }
  }

  const stepPeriod = (delta: -1 | 1) => {
    const next = mode === 'week' ? addWeeks(selectedDate, delta) : addDays(selectedDate, delta)
    selectDate(next)
  }

  const formattedSelected = useMemo(() => {
    if (mode === 'week') {
      const base = periodLabel('week', selectedDate)
      return selectedDate.getFullYear() === today.getFullYear()
        ? base
        : `${base} ${selectedDate.getFullYear()}`
    }
    return capitalize(
      format(
        selectedDate,
        selectedDate.getFullYear() === today.getFullYear() ? 'EEEE, d MMMM' : 'd MMMM yyyy',
        { locale: ru },
      ),
    )
  }, [mode, selectedDate, today])

  const isCurrentBadge = relativeTag === 'Сегодня' || relativeTag === 'Эта неделя'

  return (
    <div className="mt-3.5 overflow-hidden rounded-xl border border-line bg-surface">
      {/* Компактная шапка — всегда видна, клик раскрывает/сворачивает календарь */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1">
          <IconButton
            label={mode === 'week' ? 'Предыдущая неделя' : 'Предыдущий день'}
            onClick={() => stepPeriod(-1)}
            className="size-8 shrink-0"
          >
            <ChevronLeft size={16} strokeWidth={1.75} />
          </IconButton>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1 text-left transition-colors hover:bg-bg"
          >
            <CalendarDays size={16} strokeWidth={1.75} className="shrink-0 text-accent" />
            <span className="truncate text-body font-medium text-ink">{formattedSelected}</span>
            {relativeTag && (
              <span
                className={cn(
                  'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium',
                  isCurrentBadge ? 'bg-accent-soft text-accent' : 'bg-pill text-muted',
                )}
              >
                {relativeTag}
              </span>
            )}
          </button>

          <IconButton
            label={mode === 'week' ? 'Следующая неделя' : 'Следующий день'}
            onClick={() => stepPeriod(1)}
            className="size-8 shrink-0"
          >
            <ChevronRight size={16} strokeWidth={1.75} />
          </IconButton>
        </div>

        <div className="flex items-center gap-1.5">
          {!isCurrentPeriod && (
            <button
              type="button"
              onClick={() => selectDate(today)}
              className="h-7 rounded-lg border border-line px-2.5 text-small font-medium text-ink transition-colors hover:border-line-strong hover:bg-bg"
            >
              {mode === 'week' ? 'Эта неделя' : 'Сегодня'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-small font-medium text-muted transition-colors hover:bg-bg hover:text-ink"
          >
            <span>{expanded ? 'Свернуть' : 'Календарь'}</span>
            <ChevronDown
              size={15}
              strokeWidth={1.75}
              className={cn('transition-transform duration-200', expanded && 'rotate-180')}
            />
          </button>
        </div>
      </div>

      {/* Раскрывающийся календарь */}
      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-200 ease-out',
          expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
      >
        <div className="overflow-hidden">
          <div className="border-t border-line px-3.5 pt-3 pb-3.5">
            {/* Переключатель месяца */}
            <div className="mb-2.5 flex items-center justify-between">
              <IconButton
                label="Предыдущий месяц"
                onClick={() => setViewMonth((m) => subMonths(m, 1))}
                className="size-8"
              >
                <ChevronLeft size={16} strokeWidth={1.75} />
              </IconButton>
              <span className="text-body font-semibold text-ink">
                {capitalize(format(viewMonth, 'LLLL yyyy', { locale: ru }))}
              </span>
              <IconButton
                label="Следующий месяц"
                onClick={() => setViewMonth((m) => addMonths(m, 1))}
                className="size-8"
              >
                <ChevronRight size={16} strokeWidth={1.75} />
              </IconButton>
            </div>

            {/* Дни недели */}
            <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>

            {/* Сетка дат по неделям */}
            <div className="flex flex-col gap-1">
              {calendarWeeks.map((week) => {
                const weekKey = toISODate(week[0])
                const isWeekSelected = mode === 'week' && weekKey === value
                const isCurrentWeek = mode === 'week' && weekKey === currentWeekKey
                const weekHasGoals = mode === 'week' && markedDates.has(weekKey)

                if (mode === 'week') {
                  return (
                    <button
                      key={weekKey}
                      type="button"
                      onClick={() => selectDate(week[0])}
                      aria-label={`Неделя ${periodLabel('week', week[0])}`}
                      aria-pressed={isWeekSelected}
                      className={cn(
                        'relative grid grid-cols-7 gap-1 rounded-lg transition-colors',
                        isWeekSelected
                          ? 'bg-accent font-semibold text-white'
                          : isCurrentWeek
                            ? 'bg-accent-soft/80 font-semibold text-accent ring-1 ring-accent/30 hover:bg-accent-soft'
                            : 'hover:bg-bg',
                      )}
                    >
                      {week.map((day, idx) => {
                        const dateStr = toISODate(day)
                        const inMonth = isSameMonth(day, viewMonth)
                        const isToday = dateStr === todayStr

                        return (
                          <span
                            key={dateStr}
                            className={cn(
                              'relative flex h-9 items-center justify-center text-small tabular-nums',
                              !isWeekSelected && !isCurrentWeek && (inMonth ? 'text-ink' : 'text-muted/45'),
                              isToday && !isWeekSelected && 'underline decoration-accent decoration-2 underline-offset-4',
                            )}
                          >
                            {format(day, 'd')}
                            {weekHasGoals && idx === 3 && (
                              <span
                                className={cn(
                                  'absolute bottom-1 size-1 rounded-full',
                                  isWeekSelected ? 'bg-white' : 'bg-accent',
                                )}
                              />
                            )}
                          </span>
                        )
                      })}
                    </button>
                  )
                }

                return (
                  <div key={weekKey} className="grid grid-cols-7 gap-1">
                    {week.map((day) => {
                      const dateStr = toISODate(day)
                      const inMonth = isSameMonth(day, viewMonth)
                      const isSelected = dateStr === value
                      const isToday = dateStr === todayStr
                      const hasGoals = markedDates.has(dateStr)

                      return (
                        <button
                          key={dateStr}
                          type="button"
                          onClick={() => selectDate(day)}
                          aria-label={format(day, 'd MMMM yyyy', { locale: ru })}
                          aria-pressed={isSelected}
                          className={cn(
                            'relative flex h-9 flex-col items-center justify-center rounded-lg text-small tabular-nums transition-colors',
                            isSelected
                              ? 'bg-accent font-semibold text-white'
                              : isToday
                                ? 'bg-accent-soft/80 font-semibold text-accent ring-1 ring-accent/30 hover:bg-accent-soft'
                                : inMonth
                                  ? 'text-ink hover:bg-bg'
                                  : 'text-muted/45 hover:bg-bg/60 hover:text-muted',
                          )}
                        >
                          <span>{format(day, 'd')}</span>
                          {hasGoals && (
                            <span
                              className={cn(
                                'absolute bottom-1 size-1 rounded-full',
                                isSelected ? 'bg-white' : 'bg-accent',
                              )}
                            />
                          )}
                        </button>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
