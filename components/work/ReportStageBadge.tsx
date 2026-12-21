import { cn } from '@/utils/styles';

/**
 * A registered report's stage as a solid blue tag, "Stage 1 Registered
 * Report", over the title on the report's page.
 */
export function ReportStageBadge({
  stage,
  className,
}: {
  /** "Stage 1", as splitReportStage reads it; without one, just "Registered Report". */
  readonly stage?: string;
  readonly className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-md bg-primary-600 px-2.5 py-1 text-[13px] font-semibold leading-[18px] text-white',
        className
      )}
    >
      {stage ? `${stage} Registered Report` : 'Registered Report'}
    </span>
  );
}
