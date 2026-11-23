import { useCallback, useEffect, useRef, useState } from 'react'
import { api, errorMessage } from './api'
import { t } from './i18n'
import { formatReceptionDate } from './reception-calendar'
import type { Appointment } from './ticket-receipt'

type Notification = Pick<Appointment, 'id' | 'number' | 'departmentName' | 'date' | 'time'> & { unread: boolean }
type Inbox = { notifications: Notification[]; unreadCount: number }
const endpoint = '/api/staff/notifications'

export default function StaffNotifications({ onAppointment }: { onAppointment: (appointment: Appointment) => void }) {
  const [open, setOpen] = useState(false)
  const [inbox, setInbox] = useState<Inbox | null>(null)
  const [loadError, setLoadError] = useState('')
  const [openError, setOpenError] = useState('')
  const [openingId, setOpeningId] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const loading = useRef<AbortController | null>(null)
  const opening = useRef<AbortController | null>(null)

  const refresh = useCallback(async (replace = false) => {
    if (loading.current && !replace) return
    loading.current?.abort()
    const controller = new AbortController()
    loading.current = controller
    try {
      const result = await api<Inbox>(endpoint, undefined, 'GET', controller.signal)
      if (!controller.signal.aborted) {
        setInbox(result)
        setLoadError('')
      }
    } catch (error) {
      if (!controller.signal.aborted) setLoadError(errorMessage(error))
    } finally {
      if (loading.current === controller) loading.current = null
    }
  }, [])

  useEffect(() => {
    const update = () => { void refresh() }
    update()
    const timer = window.setInterval(update, 10_000)
    window.addEventListener('focus', update)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', update)
      loading.current?.abort()
      loading.current = null
      opening.current?.abort()
    }
  }, [refresh])

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  async function openAppointment(id: string) {
    if (opening.current) return
    const controller = new AbortController()
    opening.current = controller
    setOpeningId(id)
    setOpenError('')
    try {
      const result = await api<{ appointment: Appointment }>(`${endpoint}/${id}/read`, {}, 'POST', controller.signal)
      if (controller.signal.aborted) return
      setInbox(current => {
        if (!current?.notifications.some(item => item.id === id && item.unread)) return current
        return {
          unreadCount: current.unreadCount - 1,
          notifications: current.notifications.map(item => item.id === id ? { ...item, unread: false } : item),
        }
      })
      close()
      onAppointment(result.appointment)
      void refresh(true)
    } catch (error) {
      if (!controller.signal.aborted) setOpenError(errorMessage(error))
    } finally {
      opening.current = null
      if (!controller.signal.aborted) setOpeningId('')
    }
  }

  const unreadCount = inbox?.unreadCount ?? 0
  return <>
    <button ref={trigger} type="button" className="outline staff-notification-trigger" aria-expanded={open} aria-controls="staff-notifications" onClick={() => {
      if (open) close()
      else { setOpen(true); void refresh() }
    }}>
      <svg className="staff-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>
      </svg>
      {t('Хабарламалар')}
      {unreadCount > 0 && <span className="staff-notification-count" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </button>
    <span className="sr-only" role="status">{inbox && `${t('Оқылмаған хабарламалар')}: ${unreadCount}`}</span>
    <section id="staff-notifications" className="panel staff-notifications" hidden={!open} aria-label={t('Хабарламалар')} onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); close() }
    }}>
      {loadError && <div className="alert" role="status">{t(loadError)} <button type="button" onClick={() => void refresh(true)}>{t('Қайталау')}</button></div>}
      {openError && <p className="alert" role="alert">{t(openError)}</p>}
      {!inbox && !loadError && <p className="hint" role="status">{t('Жүктелуде…')}</p>}
      {inbox?.notifications.length === 0 && <p className="hint">{t('Әзірге хабарлама жоқ.')}</p>}
      {inbox && inbox.notifications.length > 0 && <ul className="staff-notification-list">
        {inbox.notifications.map(item => <li key={item.id}>
          <button type="button" className="staff-notification-item" disabled={Boolean(openingId)} aria-busy={openingId === item.id} onClick={() => void openAppointment(item.id)}>
            <span><strong>{item.number}</strong>{item.unread && <span className="badge">{t('Жаңа жазылу')}</span>}</span>
            <span>{t(item.departmentName)}</span>
            <time dateTime={`${item.date}T${item.time}:00+05:00`}>{formatReceptionDate(item.date)} · {item.time}</time>
          </button>
        </li>)}
      </ul>}
    </section>
  </>
}
