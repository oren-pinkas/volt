import Dexie, { type Table } from 'dexie'
import type { Workout } from './types'

export class VoltDB extends Dexie {
  workouts!: Table<Workout, string>

  constructor(name = 'volt') {
    super(name)
    this.version(1).stores({
      workouts: 'id, name, updatedAt',
    })
    // v2: list order is creation order, so createdAt is indexed. lastOpenedAt is not indexed.
    this.version(2).stores({
      workouts: 'id, name, updatedAt, createdAt',
    })
  }
}

export const db = new VoltDB()
