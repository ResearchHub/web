import { ActivityPostSkeleton } from '@/components/Activity';

export default function HomeLoading() {
  return (
    <div>
      {[...Array(6)].map((_, i) => (
        <ActivityPostSkeleton key={i} />
      ))}
    </div>
  );
}
