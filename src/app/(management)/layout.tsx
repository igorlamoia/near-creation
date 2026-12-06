import type { ReactNode } from 'react'
import AppShell from '@/components/AppShell'
import { requireSession } from '@/server/auth/session'
import { readCompanySnapshot } from '@/server/services/commands'
import { ManagementStateProvider } from '@/store/useAppStore'

export default async function ManagementLayout({ children }: { children: ReactNode }) {
  const { companyId } = await requireSession()
  const snapshot = await readCompanySnapshot(companyId)
  return <ManagementStateProvider initial={snapshot} companyId={companyId}><AppShell>{children}</AppShell></ManagementStateProvider>
}
