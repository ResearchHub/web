import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { TopicPool } from '@/types/topicPool';

/** An open call on the pool's topic that raises its own money: it takes nothing from the pool. */
export function OpenCallRow({ call }: { readonly call: TopicPool['openCalls'][number] }) {
  return (
    <Link
      href={call.href}
      className="group flex flex-col overflow-hidden rounded-2xl border border-gray-300 bg-white tablet:!flex-row"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={call.imageUrl}
        alt=""
        className="h-44 w-full object-cover tablet:!h-auto tablet:!min-h-[190px] tablet:!w-[36%]"
      />
      <span className="flex flex-1 flex-col justify-center gap-1.5 p-5 tablet:!p-7">
        <b className="text-[22px] font-semibold leading-7 tracking-[-0.02em] text-navy">
          {call.title}
        </b>
        <span className="text-[16px] leading-6 text-gray-700">{call.detail}</span>
        <span className="mt-1.5 flex items-center gap-2 text-[16px] font-semibold text-primary-700">
          See the open call
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </span>
      </span>
    </Link>
  );
}
