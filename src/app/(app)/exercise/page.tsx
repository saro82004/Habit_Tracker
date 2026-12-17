import { loadUserProductivityData } from '@/lib/data-loader';
import { ExerciseClient } from '@/components/trackers/exercise-client';

export default async function ExercisePage() {
  const { exerciseSessions, goals, todayStr } = await loadUserProductivityData(30);

  return (
    <ExerciseClient
      sessions={exerciseSessions}
      goals={goals}
      todayStr={todayStr}
    />
  );
}
