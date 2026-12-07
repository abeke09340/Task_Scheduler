import { Trash2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Field, FieldGroup } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { COLOR_CLASSES, COLOR_KEYS, COLOR_NAMES } from '../../lib/constants'
import { inputClass } from '../../lib/styles'
import { cn } from '../../lib/utils'
import { useEvents } from '../../stores/events'
import type { ColorKey, ISODate, UpcomingEvent, UpcomingEventType } from '../../types/models'

const EVENT_TYPE_OPTIONS: { value: UpcomingEventType; label: string }[] = [
  { value: 'deadline', label: 'Дедлайн' },
  { value: 'study', label: 'Выучить' },
]

interface UpcomingEventModalProps {
  mode: 'create' | 'edit'
  initialDate: ISODate
  initialType?: UpcomingEventType
  eventToEdit?: UpcomingEvent
  onClose: () => void
}

export function UpcomingEventModal({
  mode,
  initialDate,
  initialType = 'deadline',
  eventToEdit,
  onClose,
}: UpcomingEventModalProps) {
  const events = useEvents((s) => s.events)
  const createEvent = useEvents((s) => s.create)
  const updateEvent = useEvents((s) => s.update)
  const removeEvent = useEvents((s) => s.remove)

  const [type, setType] = useState<UpcomingEventType>(eventToEdit?.type ?? initialType)
  const [subject, setSubject] = useState(eventToEdit?.subject ?? '')
  const [title, setTitle] = useState(eventToEdit?.title ?? '')
  const [note, setNote] = useState(eventToEdit?.note ?? '')
  const [date, setDate] = useState<ISODate>(eventToEdit?.date ?? initialDate)
  const [color, setColor] = useState<ColorKey>(
    eventToEdit?.color ?? (initialType === 'deadline' ? 'rose' : 'blue'),
  )
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Быстрые подсказки ранее введённых предметов и их цветов
  const recentSubjects = useMemo(() => {
    const map = new Map<string, ColorKey>()
    for (let i = events.length - 1; i >= 0; i--) {
      const sub = events[i].subject?.trim()
      if (sub && !map.has(sub)) {
        map.set(sub, events[i].color)
        if (map.size >= 8) break
      }
    }
    return Array.from(map.entries())
  }, [events])

  const valid = title.trim().length > 0 && date.length > 0

  const handleTypeChange = (nextType: UpcomingEventType) => {
    setType(nextType)
    if (mode === 'create' && !subject.trim()) {
      setColor(nextType === 'deadline' ? 'rose' : 'blue')
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!valid) return

    if (mode === 'create') {
      createEvent({ date, type, subject, title, note, color })
    } else if (eventToEdit) {
      updateEvent(eventToEdit.id, { date, type, subject, title, note, color })
    }
    onClose()
  }

  return (
    <Modal
      title={mode === 'create' ? 'Новое событие' : 'Редактировать событие'}
      onClose={onClose}
      footer={
        <>
          {mode === 'edit' &&
            eventToEdit &&
            (confirmDelete ? (
              <Button
                variant="danger"
                onClick={() => {
                  removeEvent(eventToEdit.id)
                  onClose()
                }}
              >
                Точно удалить?
              </Button>
            ) : (
              <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={15} strokeWidth={1.75} />
                Удалить
              </Button>
            ))}
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" onClick={onClose}>
              Отмена
            </Button>
            <Button type="submit" form="upcoming-event-form" variant="primary" disabled={!valid}>
              {mode === 'create' ? 'Добавить' : 'Сохранить'}
            </Button>
          </div>
        </>
      }
    >
      <form id="upcoming-event-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FieldGroup label="Тип события">
          <SegmentedControl
            label="Тип события"
            options={EVENT_TYPE_OPTIONS}
            value={type}
            onChange={handleTypeChange}
            stretch
            className="rounded-full bg-bg p-1"
          />
        </FieldGroup>

        <Field label="Предмет / урок">
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Например: Алгоритмы, Базы данных, Физика..."
            maxLength={40}
            className={inputClass}
          />
          {recentSubjects.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {recentSubjects.map(([name, subColor]) => {
                const c = COLOR_CLASSES[subColor]
                const active = subject.trim().toLowerCase() === name.toLowerCase()
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setSubject(name)
                      setColor(subColor)
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium transition-colors',
                      active
                        ? cn(c.fill, c.ink, 'border-transparent')
                        : 'border-line bg-surface text-muted hover:text-ink',
                    )}
                  >
                    <span className={cn('size-1.5 rounded-full', c.dot)} />
                    {name}
                  </button>
                )
              })}
            </div>
          )}
        </Field>

        <Field label={type === 'deadline' ? 'Дедлайн / сдача *' : 'Что нужно выучить *'}>
          <input
            type="text"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              type === 'deadline'
                ? 'Например: Сдать лабу №4, Quiz 3, презентация...'
                : 'Например: Повторить лекции 5–7, выучить теоремы...'
            }
            maxLength={120}
            className={inputClass}
          />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Дата">
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Время / пометка">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={type === 'deadline' ? 'до 23:59' : 'стр. 20–45'}
              maxLength={40}
              className={inputClass}
            />
          </Field>
        </div>

        <FieldGroup label="Цвет предмета">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {COLOR_KEYS.map((k) => {
              const c = COLOR_CLASSES[k]
              const active = color === k
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setColor(k)}
                  className={cn(
                    'flex h-9 items-center justify-center gap-1.5 rounded-lg border text-small font-medium transition-all',
                    c.fill,
                    c.ink,
                    active
                      ? 'border-ink shadow-xs ring-1 ring-ink'
                      : 'border-transparent opacity-85 hover:opacity-100',
                  )}
                >
                  <span className={cn('size-2 rounded-full', c.dot)} />
                  {COLOR_NAMES[k]}
                </button>
              )
            })}
          </div>
        </FieldGroup>
      </form>
    </Modal>
  )
}
