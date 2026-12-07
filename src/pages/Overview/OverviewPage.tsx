import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import {
  BookOpen,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button, IconButton } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { COLOR_CLASSES } from '../../lib/constants'
import { capitalize, getUpcomingDays, greeting } from '../../lib/dates'
import { cn } from '../../lib/utils'
import { useEvents } from '../../stores/events'
import { useProfile } from '../../stores/profile'
import type { ISODate, UpcomingEvent, UpcomingEventType } from '../../types/models'
import { UpcomingEventModal } from './UpcomingEventModal'

const UPCOMING_DAYS_COUNT = 15

type ModalState =
  | { mode: 'closed' }
  | { mode: 'create'; date: ISODate; type: UpcomingEventType }
  | { mode: 'edit'; event: UpcomingEvent }

function sortEvents(list: UpcomingEvent[]): UpcomingEvent[] {
  return [...list].sort((a, b) => {
    if (a.done !== b.done) return Number(a.done) - Number(b.done)
    return a.createdAt.localeCompare(b.createdAt)
  })
}

export function OverviewPage() {
  const name = useProfile((s) => s.name)
  const events = useEvents((s) => s.events)
  const toggleDone = useEvents((s) => s.toggleDone)
  const removeEvent = useEvents((s) => s.remove)

  const [now] = useState(() => new Date())
  const [modalState, setModalState] = useState<ModalState>({ mode: 'closed' })

  const stripRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)

  // 15 дней начиная с сегодняшнего (напр. 8 дек – 22 дек)
  const days = useMemo(() => getUpcomingDays(UPCOMING_DAYS_COUNT, now), [now])
  const rangeLabel = `${days[0].dayNumber} ${days[0].monthShort} – ${days[days.length - 1].dayNumber} ${days[days.length - 1].monthShort}`

  // Группировка событий по дате и типу (дедлайны / выучить)
  const { byDate, totalDeadlinesLeft, totalStudyLeft } = useMemo(() => {
    const map = new Map<ISODate, { deadlines: UpcomingEvent[]; study: UpcomingEvent[] }>()
    const visibleDates = new Set(days.map((d) => d.date))
    let deadlinesLeft = 0
    let studyLeft = 0

    for (const ev of events) {
      if (!visibleDates.has(ev.date)) continue
      const bucket = map.get(ev.date) ?? { deadlines: [], study: [] }
      if (ev.type === 'deadline') {
        bucket.deadlines.push(ev)
        if (!ev.done) deadlinesLeft++
      } else {
        bucket.study.push(ev)
        if (!ev.done) studyLeft++
      }
      map.set(ev.date, bucket)
    }

    for (const bucket of map.values()) {
      bucket.deadlines = sortEvents(bucket.deadlines)
      bucket.study = sortEvents(bucket.study)
    }

    return {
      byDate: map,
      totalDeadlinesLeft: deadlinesLeft,
      totalStudyLeft: studyLeft,
    }
  }, [events, days])

  const updateScrollButtons = useCallback(() => {
    const el = stripRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 4)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    updateScrollButtons()
    window.addEventListener('resize', updateScrollButtons)
    return () => window.removeEventListener('resize', updateScrollButtons)
  }, [updateScrollButtons])

  const scrollStrip = (direction: -1 | 1) => {
    const el = stripRef.current
    if (!el) return
    const step = Math.max(320, Math.floor(el.clientWidth * 0.75))
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  const scrollToToday = () => {
    stripRef.current?.scrollTo({ left: 0, behavior: 'smooth' })
  }

  return (
    <div>
      <PageHeader
        title={name ? `${greeting(now)}, ${name}` : greeting(now)}
        subtitle={capitalize(format(now, 'EEEE, d MMMM', { locale: ru }))}
        action={
          <Button
            variant="primary"
            onClick={() => setModalState({ mode: 'create', date: days[0].date, type: 'deadline' })}
          >
            <Plus size={16} strokeWidth={2} />
            <span>Новый ивент</span>
          </Button>
        }
      />

      {/* Шапка секции предстоящих дней + стрелки прокрутки влево/вправо */}
      <section className="mt-6">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <CalendarRange size={18} strokeWidth={1.75} className="text-accent" />
              <h2 className="text-body font-semibold text-ink">Предстоящие дни</h2>
            </div>
            <span className="rounded-full bg-pill px-2.5 py-0.5 text-small font-medium text-muted tabular-nums">
              {rangeLabel}
            </span>
            {(totalDeadlinesLeft > 0 || totalStudyLeft > 0) && (
              <div className="flex items-center gap-2 text-small">
                {totalDeadlinesLeft > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-priority-high-bg px-2 py-0.5 text-[12px] font-medium text-priority-high-ink tabular-nums">
                    <span className="size-1.5 rounded-full bg-priority-high-dot" />
                    Дедлайны: {totalDeadlinesLeft}
                  </span>
                )}
                {totalStudyLeft > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[12px] font-medium text-accent tabular-nums">
                    <span className="size-1.5 rounded-full bg-accent" />
                    Выучить: {totalStudyLeft}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {canScrollLeft && (
              <button
                type="button"
                onClick={scrollToToday}
                className="h-9 rounded-lg border border-line bg-surface px-3 text-small font-medium text-ink transition-colors hover:border-line-strong hover:bg-bg"
              >
                Сегодня
              </button>
            )}
            <button
              type="button"
              onClick={() => scrollStrip(-1)}
              disabled={!canScrollLeft}
              aria-label="Прокрутить дни влево"
              className="grid size-9 place-items-center rounded-lg border border-line bg-surface text-ink transition-colors hover:border-line-strong hover:bg-bg disabled:opacity-35 disabled:hover:border-line disabled:hover:bg-surface"
            >
              <ChevronLeft size={18} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => scrollStrip(1)}
              disabled={!canScrollRight}
              aria-label="Прокрутить дни вправо"
              className="grid size-9 place-items-center rounded-lg border border-line bg-surface text-ink transition-colors hover:border-line-strong hover:bg-bg disabled:opacity-35 disabled:hover:border-line disabled:hover:bg-surface"
            >
              <ChevronRight size={18} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Одна горизонтальная строка карточек дней */}
        <div
          ref={stripRef}
          onScroll={updateScrollButtons}
          className="flex flex-nowrap items-stretch gap-4 overflow-x-auto scroll-smooth pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {days.map((day) => {
            const bucket = byDate.get(day.date)
            const deadlines = bucket?.deadlines ?? []
            const study = bucket?.study ?? []
            const totalItems = deadlines.length + study.length
            const doneItems =
              deadlines.filter((e) => e.done).length + study.filter((e) => e.done).length
            const dayProgress = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0

            return (
              <article
                key={day.date}
                className={cn(
                  'flex w-[310px] sm:w-[348px] shrink-0 flex-col overflow-hidden rounded-2xl border bg-surface transition-colors',
                  'min-h-[440px] max-h-[600px]',
                  day.isToday
                    ? 'border-accent/55 shadow-[0_4px_18px_rgba(91,108,255,0.08)]'
                    : 'border-line hover:border-line-strong/80',
                )}
              >
                {/* Шапка карточки дня */}
                <header
                  className={cn(
                    'border-b border-line px-4 py-3.5',
                    day.isToday ? 'bg-accent-soft/35' : 'bg-bg/35',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span
                        className={cn(
                          'text-[26px] leading-none font-semibold tracking-tight tabular-nums',
                          day.isToday ? 'text-accent' : 'text-ink',
                        )}
                      >
                        {day.dayNumber}
                      </span>
                      <div className="flex flex-col">
                        <span className="text-small font-semibold leading-tight text-ink">
                          {day.monthShort} ·{' '}
                          <span className={cn(day.isWeekend && !day.isToday && 'text-rose-ink')}>
                            {day.weekdayFull}
                          </span>
                        </span>
                      </div>
                    </div>

                    {day.isToday ? (
                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        Сегодня
                      </span>
                    ) : day.isTomorrow ? (
                      <span className="rounded-full bg-pill px-2.5 py-0.5 text-[11px] font-medium text-ink">
                        Завтра
                      </span>
                    ) : null}
                  </div>

                  {/* Краткая сводка по дню */}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
                    {totalItems === 0 ? (
                      <span className="text-muted">Свободный день</span>
                    ) : (
                      <>
                        {deadlines.length > 0 && (
                          <span className="inline-flex items-center gap-1 font-medium text-priority-high-ink tabular-nums">
                            <span className="size-1.5 rounded-full bg-priority-high-dot" />
                            {deadlines.length}{' '}
                            {deadlines.length === 1
                              ? 'дедлайн'
                              : deadlines.length < 5
                                ? 'дедлайна'
                                : 'дедлайнов'}
                          </span>
                        )}
                        {deadlines.length > 0 && study.length > 0 && (
                          <span className="text-muted">·</span>
                        )}
                        {study.length > 0 && (
                          <span className="inline-flex items-center gap-1 font-medium text-accent tabular-nums">
                            <span className="size-1.5 rounded-full bg-accent" />
                            Выучить: {study.length}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </header>

                {/* Тело карточки: разделено на 2 секции (Дедлайны и Выучить) */}
                <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-3.5 py-3.5">
                  {/* Секция 1: Дедлайны по урокам */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between px-0.5">
                      <div className="flex items-center gap-1.5 text-[12px] font-semibold tracking-wide text-priority-high-ink uppercase">
                        <Clock size={13} strokeWidth={2} />
                        <span>Дедлайны</span>
                        {deadlines.length > 0 && (
                          <span className="rounded-full bg-priority-high-bg px-1.5 py-0.2 text-[11px] font-semibold tabular-nums">
                            {deadlines.length}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({ mode: 'create', date: day.date, type: 'deadline' })
                        }
                        title={`Добавить дедлайн на ${day.dayNumber} ${day.monthShort}`}
                        className="inline-flex size-6 items-center justify-center rounded-md text-muted transition-colors hover:bg-priority-high-bg hover:text-priority-high-ink"
                      >
                        <Plus size={14} strokeWidth={2.25} />
                      </button>
                    </div>

                    {deadlines.length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {deadlines.map((ev) => (
                          <EventMiniCard
                            key={ev.id}
                            event={ev}
                            onToggle={() => toggleDone(ev.id)}
                            onEdit={() => setModalState({ mode: 'edit', event: ev })}
                            onDelete={() => removeEvent(ev.id)}
                          />
                        ))}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({ mode: 'create', date: day.date, type: 'deadline' })
                        }
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-line px-3 py-2.5 text-[12px] font-medium text-muted/75 transition-colors hover:border-priority-high-border hover:bg-priority-high-bg/25 hover:text-priority-high-ink"
                      >
                        <Plus size={13} strokeWidth={2} />
                        <span>Добавить дедлайн</span>
                      </button>
                    )}
                  </div>

                  {/* Разделитель между дедлайнами и изучением */}
                  <div className="border-t border-line/80" />

                  {/* Секция 2: Что нужно выучить в этот день */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between px-0.5">
                      <div className="flex items-center gap-1.5 text-[12px] font-semibold tracking-wide text-accent uppercase">
                        <BookOpen size={13} strokeWidth={2} />
                        <span>Выучить</span>
                        {study.length > 0 && (
                          <span className="rounded-full bg-accent-soft px-1.5 py-0.2 text-[11px] font-semibold tabular-nums">
                            {study.length}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({ mode: 'create', date: day.date, type: 'study' })
                        }
                        title={`Добавить тему для изучения на ${day.dayNumber} ${day.monthShort}`}
                        className="inline-flex size-6 items-center justify-center rounded-md text-muted transition-colors hover:bg-accent-soft hover:text-accent"
                      >
                        <Plus size={14} strokeWidth={2.25} />
                      </button>
                    </div>

                    {study.length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {study.map((ev) => (
                          <EventMiniCard
                            key={ev.id}
                            event={ev}
                            onToggle={() => toggleDone(ev.id)}
                            onEdit={() => setModalState({ mode: 'edit', event: ev })}
                            onDelete={() => removeEvent(ev.id)}
                          />
                        ))}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({ mode: 'create', date: day.date, type: 'study' })
                        }
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-line px-3 py-2.5 text-[12px] font-medium text-muted/75 transition-colors hover:border-accent/50 hover:bg-accent-soft/25 hover:text-accent"
                      >
                        <Plus size={13} strokeWidth={2} />
                        <span>Что выучить</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Подвал карточки дня: прогресс выполнения */}
                {totalItems > 0 && (
                  <footer className="border-t border-line bg-bg/35 px-4 py-2.5">
                    <div className="mb-1.5 flex items-center justify-between text-[12px] text-muted">
                      <span>Выполнено за день</span>
                      <span className="font-medium text-ink tabular-nums">
                        {doneItems} из {totalItems}
                      </span>
                    </div>
                    <ProgressBar
                      value={dayProgress}
                      label={`Прогресс ${day.dayNumber} ${day.monthShort}`}
                    />
                  </footer>
                )}
              </article>
            )
          })}
        </div>
      </section>

      {modalState.mode !== 'closed' && (
        <UpcomingEventModal
          mode={modalState.mode}
          initialDate={modalState.mode === 'create' ? modalState.date : modalState.event.date}
          initialType={modalState.mode === 'create' ? modalState.type : modalState.event.type}
          eventToEdit={modalState.mode === 'edit' ? modalState.event : undefined}
          onClose={() => setModalState({ mode: 'closed' })}
        />
      )}
    </div>
  )
}

interface EventMiniCardProps {
  event: UpcomingEvent
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}

function EventMiniCard({ event, onToggle, onEdit, onDelete }: EventMiniCardProps) {
  const c = COLOR_CLASSES[event.color] ?? COLOR_CLASSES.blue
  const isDeadline = event.type === 'deadline'

  return (
    <div
      className={cn(
        'group/ev flex flex-col gap-1.5 rounded-xl border px-3 py-2.5 transition-colors',
        event.done
          ? 'border-line bg-bg/45 opacity-60'
          : isDeadline
            ? 'border-priority-high-border/55 bg-priority-high-bg/30 hover:border-priority-high-border'
            : 'border-line bg-bg/45 hover:border-accent/45 hover:bg-surface',
      )}
    >
      <div className="flex items-start gap-2">
        <div className="pt-0.5">
          <Checkbox
            size="sm"
            checked={event.done}
            onChange={onToggle}
            label={event.done ? `Снять отметку: ${event.title}` : `Отметить выполненным: ${event.title}`}
          />
        </div>

        <div className="min-w-0 flex-1">
          {/* Предмет + время/пометка */}
          {(event.subject || event.note) && (
            <div className="mb-1 flex flex-wrap items-center gap-1.5">
              {event.subject && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-none',
                    c.fill,
                    c.ink,
                  )}
                >
                  <span className={cn('size-1.5 rounded-full', c.dot)} />
                  {event.subject}
                </span>
              )}
              {event.note && (
                <span className="rounded-md bg-surface/90 px-1.5 py-0.5 text-[11px] font-medium text-muted border border-line/70 leading-none tabular-nums">
                  {event.note}
                </span>
              )}
            </div>
          )}

          {/* Основной текст */}
          <p
            className={cn(
              'text-small font-medium leading-snug text-ink break-words',
              event.done && 'line-through text-muted',
            )}
          >
            {event.title}
          </p>
        </div>

        {/* Редактировать / удалить */}
        <div className="flex shrink-0 items-center gap-0.5 opacity-80 transition-opacity md:opacity-0 md:group-hover/ev:opacity-100">
          <IconButton label="Редактировать" onClick={onEdit} className="size-6 hover:bg-pill">
            <Pencil size={12} strokeWidth={1.75} />
          </IconButton>
          <IconButton
            label="Удалить"
            onClick={onDelete}
            className="size-6 hover:bg-priority-bg hover:text-priority-ink"
          >
            <Trash2 size={12} strokeWidth={1.75} />
          </IconButton>
        </div>
      </div>
    </div>
  )
}
