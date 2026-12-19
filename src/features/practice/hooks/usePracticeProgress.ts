import { useResource, type Resource } from '../../../lib/useResource';
import { useAuth } from '../../auth';
import { practiceApi, type PracticeProgress } from '../api/practice.api';

/** The signed-in student's question counts and practised counts per task type. */
export function usePracticeProgress(): Resource<PracticeProgress> {
  const { user } = useAuth();
  const userId = user?.id;
  // `user` is null only when the session was restored offline; it loads (and this refetches) once back online.
  return useResource(`practice:progress:${userId ?? 'none'}`, () => userId
    ? practiceApi.progress(userId)
    : Promise.reject(new Error('You appear to be offline. Check your internet connection and try again.')));
}
