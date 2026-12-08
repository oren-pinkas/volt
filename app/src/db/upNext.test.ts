import { describe, expect, it } from 'vitest'
import { lastOpened, upNext } from './upNext'
import type { Workout } from './types'

const w = (id: string, lastOpenedAt?: number): Workout => ({
  id, name: id, entries: [], createdAt: 0, updatedAt: 0, lastOpenedAt,
})

describe('upNext', () => {
  it('is undefined with no workouts', () => {
    expect(upNext([])).toBeUndefined()
    expect(lastOpened([])).toBeUndefined()
  })
  it('is the first workout when nothing was opened yet', () => {
    expect(upNext([w('a'), w('b')])?.id).toBe('a')
  })
  it('is the workout after the last opened one', () => {
    expect(upNext([w('a'), w('b', 5), w('c')])?.id).toBe('c')
  })
  it('wraps to the first after the last in the list', () => {
    expect(upNext([w('a'), w('b'), w('c', 9)])?.id).toBe('a')
  })
  it('uses the most recent open when several were opened', () => {
    expect(lastOpened([w('a', 3), w('b', 8), w('c', 5)])?.id).toBe('b')
    expect(upNext([w('a', 3), w('b', 8), w('c', 5)])?.id).toBe('c')
  })
  it('is the only workout itself when there is one', () => {
    expect(upNext([w('a', 1)])?.id).toBe('a')
  })
})
