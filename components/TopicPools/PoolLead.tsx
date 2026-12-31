import { Avatar } from '@/components/ui/Avatar';
import type { PoolPerson } from '@/types/topicPool';

/** The scientist whose name is on a pool, and why to trust them with the topic. */
export function PoolLead({ lead }: { readonly lead: PoolPerson }) {
  return (
    <div className="mt-5 flex items-start gap-3">
      <span className="mt-0.5 shrink-0">
        <Avatar src={lead.profileImage} alt={lead.fullName} size={52} disableTooltip />
      </span>
      <p className="text-[16px] leading-[22px] text-navy">
        <span className="block">
          Led by <b className="font-semibold">{lead.fullName}</b>
        </span>
        {lead.headline}
      </p>
    </div>
  );
}
