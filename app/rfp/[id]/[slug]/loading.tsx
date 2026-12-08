import DocumentSkeleton from '@/components/skeletons/DocumentSkeleton';

export default function GrantSlugLoading() {
  return (
    <div className="py-6">
      <DocumentSkeleton className="max-w-none !px-0 !pt-0" lines={12} />
    </div>
  );
}
