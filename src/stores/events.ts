import { create } from 'zustand'
import { newId, nowISO } from '../lib/utils'
import { repos } from '../storage'
import type { ColorKey, ID, ISODate, UpcomingEvent, UpcomingEventType } from '../types/models'
import { getActiveUserId } from './auth'

export interface UpcomingEventInput {
  date: ISODate
  type: UpcomingEventType
  subject?: string
  title: string
  note?: string
  color: ColorKey
}

interface EventsState {
  events: UpcomingEvent[]
  load: () => Promise<void>
  create: (input: UpcomingEventInput) => UpcomingEvent
  update: (id: ID, patch: Partial<UpcomingEventInput>) => void
  toggleDone: (id: ID) => void
  remove: (id: ID) => void
}

export const useEvents = create<EventsState>((set, get) => {
  const mutate = (id: ID, fn: (ev: UpcomingEvent) => UpcomingEvent) => {
    let changed: UpcomingEvent | undefined
    const events = get().events.map((ev) => {
      if (ev.id !== id) return ev
      changed = { ...fn(ev), updatedAt: nowISO() }
      return changed
    })
    set({ events })
    if (changed) void repos.events.upsert(changed)
  }

  return {
    events: [],

    async load() {
      set({ events: await repos.events.list() })
    },

    create(input) {
      const now = nowISO()
      const event: UpcomingEvent = {
        id: newId(),
        userId: getActiveUserId(),
        date: input.date,
        type: input.type,
        subject: input.subject?.trim() || undefined,
        title: input.title.trim(),
        note: input.note?.trim() || undefined,
        color: input.color,
        done: false,
        createdAt: now,
        updatedAt: now,
      }
      set({ events: [...get().events, event] })
      void repos.events.upsert(event)
      return event
    },

    update(id, patch) {
      mutate(id, (ev) => ({
        ...ev,
        ...patch,
        title: patch.title !== undefined ? patch.title.trim() : ev.title,
        subject: patch.subject !== undefined ? patch.subject.trim() || undefined : ev.subject,
        note: patch.note !== undefined ? patch.note.trim() || undefined : ev.note,
      }))
    },

    toggleDone(id) {
      mutate(id, (ev) => ({ ...ev, done: !ev.done }))
    },

    remove(id) {
      set({ events: get().events.filter((ev) => ev.id !== id) })
      void repos.events.remove(id)
    },
  }
})
