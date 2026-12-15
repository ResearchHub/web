'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'react-hot-toast';
import { ChevronLeft, History } from 'lucide-react';
import { BlockEditorClientWrapper } from '@/components/Editor/components/BlockEditor/components/BlockEditorClientWrapper';
import { Button } from '@/components/ui/Button';
import { Loader } from '@/components/ui/Loader';
import { SidePanel } from '@/components/ui/SidePanel';
import { useUser } from '@/contexts/UserContext';
import { NoteService } from '@/services/note.service';
import type { NoteContent, NoteHistory, NoteHistoryEntry } from '@/types/note';
import type { ID } from '@/types/root';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/styles';

const TIME_FORMAT = 'MMM D, h:mm A';

interface VersionHistoryPanelProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly noteId: number;
  /** Why a version can't be restored right now (the assistant is writing, say); null when it can. */
  readonly restoreBlockedReason: string | null;
  /** Put this version back in the editor and save it as the newest; resolves with whether it saved. */
  readonly onRestore: (version: NoteContent) => Promise<boolean>;
}

/** Who wrote an entry, as the list names them. */
function authorLabel(entry: NoteHistoryEntry, currentUserId: ID | undefined): string {
  switch (entry.createdVia) {
    case 'agent':
      return 'Assistant';
    case 'mcp':
      return 'Assistant in a connected app';
    case 'editor':
    case null: {
      if (entry.createdBy == null) return 'Someone';
      if (String(entry.createdBy.id) === String(currentUserId)) return 'You';
      const name = `${entry.createdBy.firstName} ${entry.createdBy.lastName}`.trim();
      return name || 'Someone';
    }
    default:
      return 'ResearchHub';
  }
}

/**
 * The open document's version history, in a panel over the workspace: who
 * changed it and when, newest first, with a run of autosaves as one entry.
 * Choosing one shows that version read-only, with a button to restore it.
 * A restore is saved as a new version, so it can itself be undone from here.
 */
export function VersionHistoryPanel({
  isOpen,
  onClose,
  noteId,
  restoreBlockedReason,
  onRestore,
}: VersionHistoryPanelProps) {
  const { user } = useUser();
  const [history, setHistory] = useState<NoteHistory | null>(null);
  const [historyFailed, setHistoryFailed] = useState(false);
  const [selected, setSelected] = useState<NoteHistoryEntry | null>(null);
  const [version, setVersion] = useState<NoteContent | null>(null);
  const [versionFailed, setVersionFailed] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const loadHistory = useCallback(async () => {
    setHistoryFailed(false);
    try {
      setHistory(await NoteService.getNoteHistory(noteId));
    } catch {
      setHistoryFailed(true);
    }
  }, [noteId]);

  // Fetched afresh each time the panel opens: the assistant may have written since.
  useEffect(() => {
    if (!isOpen) return;
    setHistory(null);
    setSelected(null);
    void loadHistory();
  }, [isOpen, loadHistory]);

  useEffect(() => {
    setVersion(null);
    setVersionFailed(false);
    if (selected == null) return;
    let cancelled = false;
    NoteService.getNoteVersion(selected.versionId)
      .then((fetched) => {
        if (!cancelled) setVersion(fetched);
      })
      .catch(() => {
        if (!cancelled) setVersionFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const isCurrent = selected != null && selected.versionId === history?.latestVersionId;
  const isEmpty = version != null && !version.plain_text?.trim();

  const restore = async () => {
    if (version == null || selected == null) return;
    setRestoring(true);
    try {
      const restored = await onRestore(version);
      if (restored) {
        toast.success(`Restored the version from ${formatDate(selected.createdDate, TIME_FORMAT)}`);
        onClose();
      } else {
        toast.error('Couldn’t restore this version. Please try again.');
      }
    } finally {
      setRestoring(false);
    }
  };

  const title =
    selected == null ? (
      'Version history'
    ) : (
      <button
        type="button"
        onClick={() => setSelected(null)}
        className="-ml-1 flex items-center gap-1 rounded-md px-1 text-left hover:text-primary-700"
      >
        <ChevronLeft className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
        {formatDate(selected.createdDate, TIME_FORMAT)}
      </button>
    );

  const footer =
    selected == null ? null : (
      <RestoreFooter
        loaded={version != null}
        isCurrent={isCurrent}
        isEmpty={isEmpty}
        blockedReason={restoreBlockedReason}
        restoring={restoring}
        onRestore={() => void restore()}
      />
    );

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      footer={footer}
      widthClassName="w-full tablet:max-w-[640px]"
    >
      {selected == null ? (
        <HistoryList
          history={history}
          failed={historyFailed}
          onRetry={() => void loadHistory()}
          onSelect={setSelected}
          currentUserId={user?.id}
        />
      ) : (
        <VersionPreview
          version={version}
          failed={versionFailed}
          onRetry={() => setSelected({ ...selected })}
        />
      )}
    </SidePanel>
  );
}

interface RestoreFooterProps {
  /** The chosen version has loaded. */
  readonly loaded: boolean;
  readonly isCurrent: boolean;
  readonly isEmpty: boolean;
  readonly blockedReason: string | null;
  readonly restoring: boolean;
  readonly onRestore: () => void;
}

/** Why the chosen version can't be restored, when that needs saying. */
function restoreNote({
  isCurrent,
  isEmpty,
  blockedReason,
}: Pick<RestoreFooterProps, 'isCurrent' | 'isEmpty' | 'blockedReason'>): string | null {
  if (isCurrent) return null;
  if (blockedReason) return blockedReason;
  return isEmpty ? 'This version is empty.' : null;
}

/** Under a chosen version: the restore button, and why it can't be used when it can't. */
function RestoreFooter({
  loaded,
  isCurrent,
  isEmpty,
  blockedReason,
  restoring,
  onRestore,
}: RestoreFooterProps) {
  const note = restoreNote({ isCurrent, isEmpty, blockedReason });
  let label: ReactNode = 'Restore this version';
  if (restoring) label = <Loader size="sm" />;
  else if (isCurrent) label = 'Current version';

  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {note && <p className="mr-auto text-xs text-gray-500">{note}</p>}
      <Button
        size="sm"
        onClick={onRestore}
        disabled={!loaded || isCurrent || isEmpty || blockedReason != null || restoring}
      >
        {label}
      </Button>
    </div>
  );
}

interface VersionPreviewProps {
  readonly version: NoteContent | null;
  readonly failed: boolean;
  readonly onRetry: () => void;
}

/** One version, read-only, as the editor would show it. */
function VersionPreview({ version, failed, onRetry }: VersionPreviewProps) {
  if (failed) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="text-sm text-gray-600">Couldn’t load this version.</p>
        <Button variant="outlined" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  if (version == null) {
    return (
      <div className="flex justify-center py-16">
        <Loader size="md" />
      </div>
    );
  }
  return (
    <div className="ai-mode-document px-4 py-5 tablet:px-8">
      <BlockEditorClientWrapper
        key={version.id}
        contentJson={version.json || undefined}
        content={version.json ? undefined : version.src}
        editable={false}
      />
    </div>
  );
}

interface HistoryListProps {
  readonly history: NoteHistory | null;
  readonly failed: boolean;
  readonly onRetry: () => void;
  readonly onSelect: (entry: NoteHistoryEntry) => void;
  readonly currentUserId: ID | undefined;
}

function HistoryList({ history, failed, onRetry, onSelect, currentUserId }: HistoryListProps) {
  if (failed) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="text-sm text-gray-600">Couldn’t load the history.</p>
        <Button variant="outlined" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  if (history == null) {
    return (
      <div className="flex justify-center py-16">
        <Loader size="md" />
      </div>
    );
  }
  if (history.entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-center text-sm text-gray-500">
        <History className="h-6 w-6 text-gray-400" aria-hidden="true" />
        No earlier versions yet.
      </div>
    );
  }

  return (
    <ul className="divide-y divide-gray-100 py-1">
      {history.entries.map((entry) => {
        const isCurrent = entry.versionId === history.latestVersionId;
        const byAssistant = entry.createdVia === 'agent' || entry.createdVia === 'mcp';
        return (
          <li key={entry.versionId}>
            <button
              type="button"
              onClick={() => onSelect(entry)}
              className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 tablet:px-6"
            >
              <span
                className={cn(
                  'mt-1.5 h-2 w-2 flex-shrink-0 rounded-full',
                  byAssistant ? 'bg-primary-500' : 'bg-gray-300'
                )}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-medium text-gray-900">
                  {formatDate(entry.createdDate, TIME_FORMAT)}
                  {isCurrent && (
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                      Current
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-xs text-gray-500">
                  {authorLabel(entry, currentUserId)}
                  {entry.restoredFrom &&
                    (entry.restoredFrom.createdDate
                      ? ` · restored the version from ${formatDate(entry.restoredFrom.createdDate, TIME_FORMAT)}`
                      : ' · restored an earlier version')}
                  {entry.versionCount > 1 && ` · ${entry.versionCount} saves`}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
