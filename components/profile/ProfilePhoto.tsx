'use client';

import { Fragment, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';

const PHOTO_SIZE = 112;

/**
 * Google sign-in photos come 96px across; ask Google for one big enough to
 * open. Google refuses these when the request names the page it came from,
 * so the large photo is fetched with no referrer.
 */
const largerPhoto = (src: string) =>
  src.includes('googleusercontent.com') ? src.replace(/=s\d+-c$/, '=s960-c') : src;

/**
 * The profile's large photo. A real photo opens bigger over a dark screen on a
 * click, as a circle up to 480px across; a tap beside it, the close button or
 * Escape closes it. The drawn avatar people have before adding a photo stays
 * as it is.
 */
export function ProfilePhoto({
  src,
  name,
}: {
  readonly src?: string | null;
  readonly name: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  // If the larger copy fails, the viewer shows the photo the page already has.
  const [largeFailed, setLargeFailed] = useState(false);
  const photo = src?.trim();

  if (!photo) {
    return <Avatar src={src} alt={name} size={PHOTO_SIZE} disableTooltip />;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Open ${name}'s photo`}
        className="shrink-0 cursor-zoom-in rounded-full transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
      >
        <Avatar src={photo} alt={name} size={PHOTO_SIZE} disableTooltip />
      </button>

      <Transition show={isOpen} as={Fragment}>
        <Dialog as="div" className="relative z-[10000]" onClose={() => setIsOpen(false)}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/85" aria-hidden="true" />
          </Transition.Child>

          <Transition.Child
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0 scale-95"
            enterTo="opacity-100 scale-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100 scale-100"
            leaveTo="opacity-0 scale-95"
          >
            <Dialog.Panel
              className="fixed inset-0 flex cursor-zoom-out items-center justify-center p-6"
              onClick={() => setIsOpen(false)}
            >
              <Dialog.Title className="sr-only">{name}</Dialog.Title>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={largeFailed ? photo : largerPhoto(photo)}
                onError={() => setLargeFailed(true)}
                referrerPolicy="no-referrer"
                alt={name}
                className="aspect-square w-[min(480px,calc(100vw-48px),calc(100dvh-120px))] rounded-full bg-gray-100 object-cover"
              />
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close photo"
                className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] rounded-full bg-white/15 p-2 text-white transition-colors hover:bg-white/25"
              >
                <X className="h-6 w-6" aria-hidden="true" />
              </button>
            </Dialog.Panel>
          </Transition.Child>
        </Dialog>
      </Transition>
    </>
  );
}
