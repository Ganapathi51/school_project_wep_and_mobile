import { useSyncExternalStore } from 'react'
import { parseJsonResponse } from '../lib/utils'
import { initialAccounts, initialTransactions, initialVoucherHeads, oaBranches, todayISO } from './officeAccountingData'

let state = {
  accounts: [],
  voucherHeads: [],
  transactions: [],
  branches: oaBranches.filter((b) => b !== 'All Branches').map((code, idx) => ({ id: String(idx + 1), name: code, shortName: code, code })),
  loading: false,
  hydrated: false,
  syncError: '',
}

const listeners = new Set()
let hydratePromise = null
let writeQueue = Promise.resolve()

function emit() {
  listeners.forEach((l) => l())
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`
}

async function bootstrapOA(force = false) {
  if (hydratePromise && !force) return hydratePromise
  state = { ...state, loading: true, syncError: '' }
  emit()
  hydratePromise = fetch('/api/office-accounting/bootstrap', { credentials: 'same-origin' })
    .then(async (response) => {
      if (response.status === 403) return null
      const data = await parseJsonResponse(response, 'Unable to load Office Accounting data.')
      if (!response.ok) throw new Error(data.message || 'Unable to load Office Accounting data.')
      return data
    })
    .then((data) => {
      if (!data) {
        state = { ...state, loading: false, syncError: '' }
        emit()
        return
      }
      const cols = data.collections || {}
      state = {
        ...state,
        accounts: Array.isArray(cols.accounts) ? cols.accounts : state.accounts,
        voucherHeads: Array.isArray(cols.voucherHeads) ? cols.voucherHeads : state.voucherHeads,
        transactions: Array.isArray(cols.transactions) ? cols.transactions : state.transactions,
        branches: Array.isArray(data.branches) && data.branches.length ? data.branches : state.branches,
        loading: false,
        hydrated: true,
        syncError: '',
      }
      emit()
    })
    .catch((error) => {
      state = { ...state, loading: false, syncError: error.message || 'Unable to sync Office Accounting with server.' }
      emit()
    })
  return hydratePromise
}

function persistCollections(snapshot) {
  const payload = {
    accounts: snapshot.accounts,
    voucherHeads: snapshot.voucherHeads,
    transactions: snapshot.transactions,
  }
  writeQueue = writeQueue.then(async () => {
    const response = await fetch('/api/office-accounting/collections', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collections: payload }),
    })
    const data = await parseJsonResponse(response, 'Unable to save Office Accounting changes.')
    if (!response.ok) throw new Error(data.message || 'Unable to save Office Accounting changes.')
    if (state.syncError) {
      state = { ...state, syncError: '' }
      emit()
    }
  }).catch((error) => {
    state = { ...state, syncError: error.message || 'Unable to save Office Accounting changes.' }
    emit()
  })
}

function update(updater) {
  state = updater(state)
  emit()
  persistCollections(state)
}

export function subscribeOA(listener) {
  listeners.add(listener)
  if (!state.hydrated && !hydratePromise) {
    bootstrapOA()
  }
  return () => listeners.delete(listener)
}

export function getOASnapshot() {
  return state
}

export function useOAStore() {
  return useSyncExternalStore(subscribeOA, getOASnapshot, getOASnapshot)
}

export function refreshOAStore() {
  return bootstrapOA(true)
}

export function clearOASyncError() {
  if (!state.syncError) return
  state = { ...state, syncError: '' }
  emit()
}

export function readAttachmentDataUrl(file, maxBytes = 2_000_000) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve({ attachmentName: '', attachmentUrl: '' })
    if (file.size > maxBytes) {
      reject(new Error('Attachment must be under 2 MB.'))
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve({ attachmentName: file.name, attachmentUrl: String(reader.result || '') })
    reader.onerror = () => reject(new Error('Could not read attachment file.'))
    reader.readAsDataURL(file)
  })
}

export const getAccount = (id) => state.accounts.find((a) => a.id === id)
export const getVoucherHead = (id) => state.voucherHeads.find((v) => v.id === id)

export function accountBalance(id) {
  const acc = getAccount(id)
  if (!acc) return 0
  let bal = Number(acc.openingBalance || 0)
  state.transactions.forEach((t) => {
    if (t.accountId !== id) return
    if (t.type === 'Deposit') bal += Number(t.amount || 0)
    else bal -= Number(t.amount || 0)
  })
  return bal
}

export function nextVoucherNo(type) {
  const prefix = type === 'Deposit' ? 'DEP' : 'EXP'
  const year = new Date().getFullYear()
  const rx = new RegExp(`^${prefix}-${year}-(\\d+)$`)
  let maxSeq = 0
  for (const t of state.transactions) {
    if (t.type !== type) continue
    const match = String(t.voucherNo || '').match(rx)
    if (match) maxSeq = Math.max(maxSeq, Number(match[1]) || 0)
  }
  const fallback = state.transactions.filter((t) => t.type === type).length
  const next = Math.max(maxSeq, fallback) + 1
  return `${prefix}-${year}-${String(next).padStart(3, '0')}`
}

export function addAccount(p) {
  const item = { id: uid('ACC'), status: 'Active', ...p, openingBalance: Number(p.openingBalance || 0) }
  update((s) => ({ ...s, accounts: [item, ...s.accounts] }))
  return item
}
export function updateAccount(id, p) {
  update((s) => ({
    ...s,
    accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...p, openingBalance: p.openingBalance != null ? Number(p.openingBalance) : a.openingBalance } : a)),
  }))
}
export function deleteAccount(id) {
  update((s) => ({ ...s, accounts: s.accounts.filter((a) => a.id !== id) }))
}

export function addVoucherHead(p) {
  const item = { id: uid('VH'), status: 'Active', createdDate: todayISO(), ...p }
  update((s) => ({ ...s, voucherHeads: [item, ...s.voucherHeads] }))
  return item
}
export function updateVoucherHead(id, p) {
  update((s) => ({ ...s, voucherHeads: s.voucherHeads.map((v) => (v.id === id ? { ...v, ...p } : v)) }))
}
export function deleteVoucherHead(id) {
  update((s) => ({ ...s, voucherHeads: s.voucherHeads.filter((v) => v.id !== id) }))
}

export function addTransaction(p) {
  const item = { id: uid('TXN'), ...p, amount: Number(p.amount || 0) }
  update((s) => ({ ...s, transactions: [item, ...s.transactions] }))
  return item
}
export function updateTransaction(id, p) {
  update((s) => ({
    ...s,
    transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...p, amount: p.amount != null ? Number(p.amount) : t.amount } : t)),
  }))
}
export function deleteTransaction(id) {
  update((s) => ({ ...s, transactions: s.transactions.filter((t) => t.id !== id) }))
}

export function getTransactionsWithBalance(filteredTxns = state.transactions) {
  const asc = [...state.transactions].sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.id.localeCompare(b.id))
  let bal = state.accounts.reduce((sum, a) => sum + Number(a.openingBalance || 0), 0)
  const balMap = {}
  asc.forEach((t) => {
    bal += t.type === 'Deposit' ? Number(t.amount || 0) : -Number(t.amount || 0)
    balMap[t.id] = bal
  })
  return filteredTxns.map((t) => ({ ...t, balance: balMap[t.id] ?? bal }))
}
