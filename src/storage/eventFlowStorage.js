import { getItem, saveItem } from './localStorageService.js'

export const EVENTS_CACHE_KEY = 'events:list'

export function getTicketsCacheKey(userId) {
  return `tickets:${userId}`
}

export function getUserTicketCacheKey(userId, ticketId) {
  return `ticket:${userId}:${ticketId}`
}

export function getCachedTicket(userId, ticketId) {
  const cachedTicket = getItem(getUserTicketCacheKey(userId, ticketId))
  if (cachedTicket) {
    return cachedTicket
  }

  const cachedTickets = getItem(getTicketsCacheKey(userId), [])
  return cachedTickets.find((ticket) => ticket.id === ticketId) || null
}

export function saveTicketsForUser(userId, tickets) {
  saveItem(getTicketsCacheKey(userId), tickets)
  tickets.forEach((ticket) => saveItem(getUserTicketCacheKey(userId, ticket.id), ticket))
}

export function saveTicketForUser(userId, ticket) {
  saveItem(getUserTicketCacheKey(userId, ticket.id), ticket)
  const cachedTickets = getItem(getTicketsCacheKey(userId), [])
  const ticketIndex = cachedTickets.findIndex((cachedTicket) => cachedTicket.id === ticket.id)
  const updatedTickets = [...cachedTickets]

  if (ticketIndex === -1) {
    updatedTickets.unshift(ticket)
  } else {
    updatedTickets[ticketIndex] = ticket
  }

  saveItem(getTicketsCacheKey(userId), updatedTickets)
}
