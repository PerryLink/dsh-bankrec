import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import { createTools } from './tools.js'
import { openBankrec } from './storage.js'

export const name = 'dsh-bankrec'
export const inject = ['tools', 'storageDomain']
export { formatCents, parseCents, reconcileBankEntriesV2 } from '../v2-domain-ops.js'
export type { BankRecSnapshot, EntryLine, ReconciliationResult } from '../v2-domain-ops.js'

export async function apply(ctx: Context): Promise<void> {
  const baseDir =
    process.env.DSH_BANKREC_HOME ??
    path.join(process.env.DSH_HOME ?? process.cwd(), 'storages', 'dsh-bankrec')
  const fiber = (ctx as { fiber?: { isDisposed?: boolean; uid?: number | null; signal?: AbortSignal } }).fiber
  if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) return
  const { transactions, matches } = await openBankrec(ctx)
  if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) return
  const registerTools = () => {
    const disposers = createTools({ transactions, matches, baseDir }).map((t) => ctx.tools.register(t))
    return () => {
      for (let i = disposers.length - 1; i >= 0; i -= 1) {
        if (typeof disposers[i] === 'function') disposers[i]()
      }
    }
  }
  if (typeof ctx.effect === 'function') ctx.effect(registerTools, 'dsh-bankrec: tools')
  else registerTools()
}
