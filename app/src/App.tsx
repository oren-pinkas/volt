import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { HomeScreen } from './screens/HomeScreen'
import { WorkoutsScreen } from './screens/WorkoutsScreen'
import { WorkoutScreen } from './screens/WorkoutScreen'
import { WorkoutEditScreen } from './screens/WorkoutEditScreen'
import { ExerciseScreen } from './screens/ExerciseScreen'
import { ExerciseEditScreen } from './screens/ExerciseEditScreen'

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomeScreen />} />
        <Route path="workouts" element={<WorkoutsScreen />} />
        <Route path="workouts/new" element={<WorkoutEditScreen />} />
        <Route path="workouts/:workoutId" element={<WorkoutScreen />} />
        <Route path="workouts/:workoutId/edit" element={<WorkoutEditScreen />} />
        <Route path="workouts/:workoutId/exercises/new" element={<ExerciseEditScreen />} />
        <Route path="workouts/:workoutId/exercises/:entryId" element={<ExerciseScreen />} />
        <Route path="workouts/:workoutId/exercises/:entryId/edit" element={<ExerciseEditScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
