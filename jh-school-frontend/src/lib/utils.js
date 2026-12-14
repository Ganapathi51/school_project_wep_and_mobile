import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export async function parseJsonResponse(
  response,
  fallbackError = 'Backend server is unreachable. Please ensure the server and MySQL are running.',
) {
  const text = await response.text()
  if (!text) {
    if (!response.ok) {
      throw new Error(fallbackError)
    }
    return {}
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(fallbackError)
  }
}

export function sanitizeMobile10Digits(value) {
  let digits = String(value || '').replace(/\D/g, '')
  if (digits.length > 10 && digits.startsWith('91')) {
    digits = digits.slice(2)
  }
  if (digits.length > 10 && digits.startsWith('0')) {
    digits = digits.slice(1)
  }
  return digits.slice(0, 10)
}

export function isValidMobile10Digits(value) {
  return /^\d{10}$/.test(String(value || '').trim())
}

export function readCompressedImageDataUrl(file, maxSize = 640) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve('')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Photo must be 10 MB or smaller.'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected image file.'))
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width || maxSize, img.height || maxSize))
        const width = Math.max(1, Math.round((img.width || maxSize) * scale))
        const height = Math.max(1, Math.round((img.height || maxSize) * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(dataUrl)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.onerror = () => resolve(dataUrl)
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}
