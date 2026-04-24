'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function NewVendorPage() {
  const router = useRouter()
  useEffect(() => { router.replace('/purchases/vendors') }, [router])
  return null
}
