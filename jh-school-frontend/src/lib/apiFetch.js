const TOKEN_STORAGE_KEY = 'jh_auth_token'

function normalizeApiOrigin(raw) {
  let trimmed = String(raw || '').trim().replace(/\/+$/, '')
  if (!trimmed || trimmed === '/' || trimmed.toLowerCase() === 'same-origin') return ''
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`
  }
  return trimmed.endsWith('/api') ? trimmed.slice(0, -4) : trimmed
}

const isLocalDevHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  import.meta.env.DEV

const configuredApiBase = import.meta.env.VITE_API_BASE_URL

export const API_ORIGIN = isLocalDevHost
  ? ''
  : normalizeApiOrigin(configuredApiBase || '')

function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

function setStoredToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage quota / privacy mode restrictions.
  }
}

let installed = false

export function installApiFetchInterceptor() {
  if (installed || typeof window === 'undefined' || typeof window.fetch !== 'function') return
  installed = true
  const nativeFetch = window.fetch.bind(window)

  window.fetch = async (input, init = {}) => {
    const rawUrl = typeof input === 'string' ? input : input?.url || ''
    const isRelativeApi = rawUrl.startsWith('/api')
    const isTargetApi = isRelativeApi || (API_ORIGIN && rawUrl.startsWith(`${API_ORIGIN}/api`))

    if (!isTargetApi) {
      return nativeFetch(input, init)
    }

    const finalUrl = isRelativeApi && API_ORIGIN ? `${API_ORIGIN}${rawUrl}` : rawUrl
    const headers = new Headers(
      init?.headers || (typeof input !== 'string' && input?.headers ? input.headers : undefined),
    )
    const token = getStoredToken()
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`)
    }

    const nextInit = {
      ...init,
      headers,
      credentials: API_ORIGIN ? 'include' : init?.credentials || 'same-origin',
    }

    const response = await nativeFetch(typeof input === 'string' ? finalUrl : new Request(finalUrl, nextInit), nextInit)

    const apiPath = isRelativeApi ? rawUrl : rawUrl.slice(API_ORIGIN.length)
    if (apiPath.startsWith('/api/auth/login') && response.ok) {
      try {
        const data = await response.clone().json()
        if (data?.token) setStoredToken(data.token)
      } catch {
        // Ignore non-JSON body.
      }
    } else if (apiPath.startsWith('/api/auth/logout')) {
      setStoredToken('')
    } else if (apiPath.startsWith('/api/auth/me') && (response.status === 401 || response.status === 403)) {
      setStoredToken('')
    }

    return response
  }
}
