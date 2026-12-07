import Dexie, { type Table } from 'dexie'
import type { Workout } from './types'

export class VoltDB extends Dexie {
  workouts!: Table<Workout, string>

  constructor(name = 'volt') {
    super(name)
    this.version(1).stores({
      workouts: 'id, name, updatedAt',
    })
  }
}

export const db = new VoltDB()
