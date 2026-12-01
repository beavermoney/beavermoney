import { createFileRoute, redirect } from '@tanstack/react-router'
import { LOCAL_STORAGE_TOKEN_KEY } from '@/constant'

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    throw redirect({
      to: localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY)
        ? '/household'
        : '/login',
    })
  },
})
