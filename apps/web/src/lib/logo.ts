import { env } from '@/env'

const LOGO_DEV_BASE_URL = 'https://img.logo.dev'

export function getLogoDomainURL(domain: string): string {
  return `${LOGO_DEV_BASE_URL}/${domain}?token=${env.VITE_LOGO_DEV_PUBLISHABLE_KEY}`
}

export function getLogoTickerURL(ticker: string): string {
  return `${LOGO_DEV_BASE_URL}/ticker/${ticker}?token=${env.VITE_LOGO_DEV_PUBLISHABLE_KEY}`
}

export function getLogoCryptoURL(symbol: string): string {
  return `${LOGO_DEV_BASE_URL}/crypto/${symbol}?token=${env.VITE_LOGO_DEV_PUBLISHABLE_KEY}`
}

// Accept pasted institution URLs while storing the domain expected by Logo.dev.
export function normalizeLogoDomain(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  try {
    const url = new URL(
      trimmed.includes('://') ? trimmed : `https://${trimmed}`,
    )
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.hostname
      : ''
  } catch {
    return ''
  }
}
