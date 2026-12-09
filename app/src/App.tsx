import { Navigate, Route, Routes } from 'react-router-dom'
import { BareLayout, TabLayout } from './components/Layout'
import { Splash } from './components/Splash'
import { HomeScreen } from './screens/HomeScreen'
import { WorkoutsScreen } from './screens/WorkoutsScreen'
import { WorkoutScreen } from './screens/WorkoutScreen'
import { WorkoutEditScreen } from './screens/WorkoutEditScreen'
import { ExerciseScreen } from './screens/ExerciseScreen'
import { ExerciseEditScreen } from './screens/ExerciseEditScreen'
import { ImportScreen } from './screens/ImportScreen'

export function App() {
  return (
    <>
      <Splash />
      <Routes>
        <Route element={<TabLayout />}>
          <Route index element={<HomeScreen />} />
          <Route path="workouts" element={<WorkoutsScreen />} />
        </Route>
        <Route element={<BareLayout />}>
          <Route path="import" element={<ImportScreen />} />
          <Route path="workouts/new" element={<WorkoutEditScreen />} />
          <Route path="workouts/:workoutId" element={<WorkoutScreen />} />
          <Route path="workouts/:workoutId/edit" element={<WorkoutEditScreen />} />
          <Route path="workouts/:workoutId/exercises/new" element={<ExerciseEditScreen />} />
          <Route path="workouts/:workoutId/exercises/:entryId" element={<ExerciseScreen />} />
          <Route path="workouts/:workoutId/exercises/:entryId/edit" element={<ExerciseEditScreen />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
