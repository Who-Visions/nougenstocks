import { describe, expect, it } from 'vitest'
import { applyQuoteBatch, type LiveQuote } from '../marketApi'

function quote(symbol: string, price: number): LiveQuote {
  return { symbol, price, change: 0, changePct: 0, previousClose: price, currency: 'USD',
    volume: 'N/A', points: [], provenance: 'fixture', timestamp: '2026-01-01T00:00:00Z' }
}

const ok = (value: LiveQuote | null): PromiseFulfilledResult<LiveQuote | null> => ({
  status: 'fulfilled', value,
})
const rejected: PromiseRejectedResult = { status: 'rejected', reason: 'offline' }

describe('applyQuoteBatch', () => {
  const a = quote('A', 11)
  const b = quote('B', 22)
  const c = quote('C', 33)
  const previous = { A: a, B: b, C: c }

  it('replaces successful quotes and removes failed ones without touching unpolled symbols', () => {
    const nextA = quote('A', 12)
    expect(applyQuoteBatch(previous, ['A', 'B'], [ok(nextA), rejected])).toEqual({ A: nextA, C: c })
    expect(previous).toEqual({ A: a, B: b, C: c })
  })

  it('removes every attempted symbol when none returns a quote', () => {
    expect(applyQuoteBatch(previous, ['A', 'B'], [rejected, ok(null)])).toEqual({ C: c })
  })

  it('removes an attempted symbol without a settled result', () => {
    expect(applyQuoteBatch(previous, ['A'], [])).toEqual({ B: b, C: c })
  })

  it('retains live data on a successful batch', () => {
    const nextA = quote('A', 12)
    const nextB = quote('B', 23)
    expect(applyQuoteBatch(previous, ['A', 'B'], [ok(nextA), ok(nextB)])).toEqual({ A: nextA, B: nextB, C: c })
  })
})
