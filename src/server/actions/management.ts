'use server'

import { requireSession } from '@/server/auth/session'
import { executeCompanyCommand, readCompanySnapshot } from '@/server/services/commands'

export async function executeAction(input: unknown) {
  const { companyId } = await requireSession()
  return executeCompanyCommand(companyId, input)
}

export async function refreshAction() {
  const { companyId } = await requireSession()
  return readCompanySnapshot(companyId)
}
