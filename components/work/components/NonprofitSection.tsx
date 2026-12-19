'use client';

import { HelpCircle, Landmark } from 'lucide-react';
import { SidebarCard } from '@/components/ui/SidebarCard';
import { NonprofitDisplay } from '@/components/Nonprofit';
import { ID } from '@/types/root';
import { useNonprofitByFundraiseId } from '@/hooks/useNonprofitByFundraiseId';
import { useEffect, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { NonprofitOrg } from '@/types/nonprofit';
import { Button } from '@/components/ui/Button';
import { formatNonprofitAddress } from '@/components/Nonprofit/formatNonprofitAddress';
import { BYLINE_LINK_CHIP_CLASS } from '@/components/work/lib/bylineChip';
import { cn } from '@/utils/styles';

interface NonprofitSectionProps {
  fundraiseId: ID;
  className?: string;
  /**
   * A chip for a byline ("Nonprofit · Durham Makerspace") that opens the
   * nonprofit's details, instead of the card.
   */
  asChip?: boolean;
}

/**
 * The nonprofit a fundraise pays into, as a sidebar card. Most fundraises have
 * none, so the card waits for the answer rather than holding a place for it.
 */
export function NonprofitSection({ fundraiseId, className, asChip }: NonprofitSectionProps) {
  const [selectedNonprofit, setSelectedNonprofit] = useState<NonprofitOrg | null>(null);
  const [showEndaomentInfo, setShowEndaomentInfo] = useState(false);

  const { nonprofit, departmentLabName, isLoading, fetchNonprofitData } =
    useNonprofitByFundraiseId();

  useEffect(() => {
    fetchNonprofitData(fundraiseId);
  }, [fundraiseId, fetchNonprofitData]);

  if (isLoading || !nonprofit) {
    return null;
  }

  const chip = asChip && (
    <button
      type="button"
      onClick={() => setSelectedNonprofit(nonprofit)}
      title="Funds go to this nonprofit"
      className={cn(BYLINE_LINK_CHIP_CLASS, 'bg-sky-50 text-sky-800 hover:bg-sky-100', className)}
    >
      <Landmark className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span className="truncate">
        {/* The landmark says it on phones, where the chips must keep to one line. */}
        <span className="hidden tablet:inline">Nonprofit · </span>
        <span className="font-semibold">{nonprofit.name}</span>
      </span>
    </button>
  );

  const dialogs = (
    <>
      {/* Nonprofit Info Dialog */}
      <Transition show={!!selectedNonprofit} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={() => setSelectedNonprofit(null)}>
          <Transition.Child
            as={Fragment}
            enter="transition-opacity duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/25" aria-hidden="true" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Transition.Child
                as={Fragment}
                enter="transition ease-out duration-200"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="transition ease-in duration-150"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-lg bg-white p-6 shadow-xl transition-all">
                  {selectedNonprofit && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <Dialog.Title className="text-lg font-medium text-gray-900">
                          {selectedNonprofit.name}
                        </Dialog.Title>
                        <Button
                          onClick={() => setSelectedNonprofit(null)}
                          variant="ghost"
                          size="icon"
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <span className="sr-only">Close</span>
                          <svg
                            className="h-5 w-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </Button>
                      </div>

                      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
                        {selectedNonprofit.ein && (
                          <>
                            <span className="text-gray-500">EIN:</span>
                            <span className="font-medium">
                              {selectedNonprofit.ein.substring(0, 2) +
                                '-' +
                                selectedNonprofit.ein.substring(2)}
                            </span>
                          </>
                        )}

                        {formatNonprofitAddress(selectedNonprofit.address) && (
                          <>
                            <span className="text-gray-500">Location:</span>
                            <span>{formatNonprofitAddress(selectedNonprofit.address)}</span>
                          </>
                        )}

                        <span className="text-gray-500">Category:</span>
                        <span className="break-words">
                          {selectedNonprofit.nteeCode} - {selectedNonprofit.nteeDescription}
                        </span>

                        <span className="text-gray-500">Endaoment ID:</span>
                        <span className="font-medium break-words">
                          {selectedNonprofit.endaomentOrgId}
                        </span>
                      </div>

                      {selectedNonprofit.description && (
                        <div className="pt-3 border-t border-gray-100">
                          <h4 className="text-sm font-medium text-gray-700 mb-1">Description</h4>
                          <p className="text-sm text-gray-600">{selectedNonprofit.description}</p>
                        </div>
                      )}
                    </div>
                  )}
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>

      {/* Endaoment Info Dialog */}
      <Transition show={showEndaomentInfo} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={() => setShowEndaomentInfo(false)}>
          <Transition.Child
            as={Fragment}
            enter="transition-opacity duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/25" aria-hidden="true" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Transition.Child
                as={Fragment}
                enter="transition ease-out duration-200"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="transition ease-in duration-150"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-lg bg-white p-6 shadow-xl transition-all">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <Dialog.Title className="text-lg font-medium text-gray-900">
                        Supporting Research Institutions
                      </Dialog.Title>
                      <Button
                        onClick={() => setShowEndaomentInfo(false)}
                        variant="ghost"
                        size="icon"
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <span className="sr-only">Close</span>
                        <svg
                          className="h-5 w-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </Button>
                    </div>

                    <div className="text-sm text-gray-600 space-y-4">
                      <p>
                        Donations to this project are tax-deductible and will be processed as a
                        grant to the nonprofit organization listed. Donors who contribute $500 or
                        more will automatically receive a tax receipt from our grant-making partner,
                        Endaoment, upon the successful completion of this fundraiser.
                      </p>

                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-1">Benefits:</h4>
                        <ul className="list-disc pl-5 space-y-1">
                          <li>Grants are sent directly to the researcher's account or lab</li>
                          <li>Endaoment handles all processing and conversion of RSC</li>
                          <li>Donors receive tax relief for their contribution to science</li>
                        </ul>
                      </div>

                      <div className="pt-2">
                        <a
                          href="https://app.endaoment.org/researchhub"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary-600 hover:underline flex items-center gap-1"
                        >
                          Learn more about Endaoment
                          <svg
                            className="h-3 w-3"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                          >
                            <path
                              d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M15 3h6v6"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M10 14L21 3"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </a>
                      </div>
                    </div>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </>
  );

  if (asChip) {
    return (
      <>
        {chip}
        {dialogs}
      </>
    );
  }

  return (
    <SidebarCard
      title="Nonprofit Recipient"
      action={
        <Button
          className="text-gray-400 hover:text-gray-600"
          onClick={() => setShowEndaomentInfo(true)}
          variant="ghost"
          size="icon"
        >
          <HelpCircle className="h-4 w-4" />
        </Button>
      }
      className={className}
    >
      <div className="mt-2">
        <NonprofitDisplay
          nonprofit={nonprofit}
          note={departmentLabName || ''}
          onNoteChange={() => {}}
          onInfoClick={() => setSelectedNonprofit(nonprofit)}
          onClear={() => {}}
          isInfoOpen={selectedNonprofit?.id === nonprofit.id}
          readOnly={true}
          allowClear={false}
        />
      </div>

      {dialogs}
    </SidebarCard>
  );
}
