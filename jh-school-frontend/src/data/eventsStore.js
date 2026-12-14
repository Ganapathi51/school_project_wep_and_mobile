import { parseJsonResponse } from '../lib/utils'

async function requestJson(url, options, fallbackError) {
  const response = await fetch(url, { credentials: 'same-origin', ...options })
  if (response.status === 204) return {}
  const data = await parseJsonResponse(response, fallbackError)
  if (!response.ok) throw new Error(data.message || fallbackError)
  return data
}

export function fetchEventsBootstrap() {
  return requestJson('/api/events/bootstrap', {}, 'Could not load events data.')
}

export function fetchEventTypes() {
  return requestJson('/api/event-types', {}, 'Could not load event types.')
}

export function createEventType(record) {
  return requestJson(
    '/api/event-types',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    },
    'Could not save event type.',
  )
}

export function updateEventType(id, record) {
  return requestJson(
    `/api/event-types/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    },
    'Could not update event type.',
  )
}

export function deleteEventType(id) {
  return requestJson(
    `/api/event-types/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'Could not delete event type.',
  )
}

export function createEvent(record) {
  return requestJson(
    '/api/events',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    },
    'Could not save event.',
  )
}

export function updateEvent(id, record) {
  return requestJson(
    `/api/events/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    },
    'Could not update event.',
  )
}

export function deleteEvent(id) {
  return requestJson(
    `/api/events/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'Could not delete event.',
  )
}
