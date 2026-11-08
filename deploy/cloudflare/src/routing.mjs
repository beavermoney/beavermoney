// Only backend paths are forwarded; /auth/callback belongs to the SPA.
export function backendPath(pathname) {
  if (
    pathname === '/api/query' ||
    pathname === '/api/health' ||
    pathname === '/api/logout/google' ||
    /^\/api\/auth\/(google)(\/callback)?$/.test(pathname)
  ) {
    return pathname.slice(4)
  }
  return null
}
