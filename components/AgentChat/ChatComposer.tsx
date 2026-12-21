'use client';

import {
  useEffect,
  useId,
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { ArrowRight, ArrowUp, Paperclip, Square } from 'lucide-react';
import { pastedFiles } from '@/utils/pastedFiles';
import { cn } from '@/utils/styles';
import { useAgentFileLimits, type ChatAttachments } from '@/hooks/useChatAttachments';
import { useFileDrop } from '@/hooks/useFileDrop';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { MAX_CHAT_MESSAGE_LENGTH } from '@/types/agentChat';
import { agentFileExtensions, maxFileMegabytes } from '@/types/agentFile';
import { insertSpokenText } from './insertSpokenText';
import { ComposerAttachmentList } from './ChatAttachments';
import { VoiceInputControls } from './VoiceInputControls';

export interface ComposerNotice {
  tone: 'warning' | 'error';
  text: string;
  /** A control shown after the text, such as a host's own offer; none by default. */
  action?: ReactNode;
  /** The server's code for the refusal behind it, for a host that words it its own way. */
  code?: string;
}

interface ChatComposerProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onSend: () => void;
  readonly onStop: () => void;
  /** A turn is running: send is disabled and the action button becomes Stop. */
  readonly busy: boolean;
  /**
   * Something cancellable exists server-side. Busy without this (message POST
   * still in flight, chat being created) keeps the disabled send button —
   * offering Stop then would no-op and the turn would start anyway.
   */
  readonly canStop: boolean;
  /** Hard-disable everything (chat unavailable). */
  readonly disabled: boolean;
  readonly sendDisabled?: boolean;
  readonly footer?: ReactNode;
  readonly notice: ComposerNotice | null;
  readonly placeholder?: string;
  /**
   * The textarea itself, owned by the parent: a preset drops its text into the
   * draft and then has to hand the caret over to the box the user edits.
   */
  readonly textareaRef: RefObject<HTMLTextAreaElement | null>;
  /**
   * Controls seated on the action row, left of the send button — the model
   * picker today. A slot rather than props so the composer stays ignorant of
   * what is being configured and owns only where it sits.
   */
  readonly toolbar?: ReactNode;
  /** Extra classes for the outer wrapper — a host can drop the top border it already draws. */
  readonly className?: string;
  /** Files to send with the message; left out, the composer takes none. */
  readonly attachments?: Pick<
    ChatAttachments,
    | 'items'
    | 'notice'
    | 'ready'
    | 'sendableAlone'
    | 'waitingElsewhere'
    | 'add'
    | 'remove'
    | 'makeRoom'
  >;
  /** What takes file drops for this composer: the whole pane, say. Itself by default. */
  readonly dropTargetRef?: RefObject<HTMLElement | null>;
  /** Extra classes for the box itself: a host can round it more, pad it more, give it a shadow. */
  readonly boxClassName?: string;
  /** Lines the empty box shows; it still grows with the text from there. */
  readonly minRows?: number;
  /**
   * The open chat, for speaking into it: a recording is dropped when this
   * changes. Left out, the composer offers no microphone.
   */
  readonly voiceSessionKey?: string;
  /** Classes for the send button while a message can go, in place of the brand blue. */
  readonly sendClassName?: string;
  /**
   * The message's opening words, on a line of their own above the text that
   * finishes them. They label the box; the host sends the two together.
   */
  readonly stem?: string;
  /** Extra classes around the words in the box, the text and its `stem`: their size, say. */
  readonly textClassName?: string;
  /**
   * What the send button says, in place of the round arrow. It takes more of
   * the row, so on a phone the toolbar gets a row of its own above it.
   */
  readonly sendLabel?: string;
  /**
   * Sending with nothing in the box, for a host that asks for words then.
   * The send button stays lit for it; left out, it waits for a message.
   */
  readonly onSendEmpty?: () => void;
}

/** The count of characters shows once this few are left. */
const COUNTER_ROOM = 1000;

interface SendButtonProps {
  /** Left out, it can't be pressed. */
  readonly onPress?: () => void;
  readonly onStop: () => void;
  readonly busy: boolean;
  readonly canStop: boolean;
  readonly voiceActive: boolean;
  readonly filesReady: boolean;
  /** What it says, in place of the round arrow. */
  readonly label?: string;
  /** Its colours while it can be pressed. */
  readonly className?: string;
}

/** The button at the end of the row: Stop while there is a turn to stop, else Send. */
function SendButton({
  onPress,
  onStop,
  busy,
  canStop,
  voiceActive,
  filesReady,
  label,
  className = 'bg-primary-500 text-white hover:bg-primary-600',
}: SendButtonProps) {
  if (busy && canStop) {
    return (
      <button
        type="button"
        onClick={onStop}
        title="Stop the assistant"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-300 text-gray-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-600"
      >
        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
        <span className="sr-only">Stop</span>
      </button>
    );
  }

  let title = label ? undefined : 'Send message';
  if (voiceActive) title = 'Finish your recording first';
  else if (!filesReady) title = 'Waiting for attached files';

  return (
    <button
      type="button"
      onClick={onPress}
      disabled={!onPress}
      title={title}
      className={cn(
        'flex shrink-0 items-center justify-center transition-colors',
        label
          ? 'h-10 gap-2 whitespace-nowrap rounded-xl px-4 text-[14.5px] font-semibold disabled:opacity-50'
          : 'h-8 w-8 rounded-full',
        // In words, it keeps its colour, paler, while it can't be pressed.
        onPress || label ? className : 'bg-gray-100 text-gray-400',
        !onPress && 'cursor-not-allowed'
      )}
    >
      {label ?? <span className="sr-only">Send</span>}
      {!label && <ArrowUp className="h-4 w-4" aria-hidden="true" />}
      {label && !busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
    </button>
  );
}

/**
 * Message input. The draft is owned by the parent so it survives failed sends
 * (409 races, validation errors) and chat switches.
 */
export function ChatComposer({
  value,
  onChange,
  onSend,
  onStop,
  busy,
  canStop,
  disabled,
  sendDisabled = false,
  footer,
  notice,
  placeholder = 'Ask the assistant…',
  textareaRef,
  toolbar,
  className,
  attachments,
  dropTargetRef,
  boxClassName,
  minRows = 1,
  voiceSessionKey,
  sendClassName,
  stem,
  textClassName,
  sendLabel,
  onSendEmpty,
}: ChatComposerProps) {
  const fieldId = useId();
  // The message is its stem and a space too, where it has one.
  const maxLength = MAX_CHAT_MESSAGE_LENGTH - (stem ? stem.length + 1 : 0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileLimits = useAgentFileLimits();
  const addFiles = attachments?.add ?? null;
  const dragging = useFileDrop(dropTargetRef ?? wrapperRef, disabled ? null : addFiles);

  // Until the box has had focus its caret sits at the start, where no one put it.
  const caretPlacedRef = useRef(false);
  const handleSpokenText = (spoken: string) => {
    const textarea = textareaRef.current;
    const caret =
      textarea && caretPlacedRef.current
        ? { start: textarea.selectionStart, end: textarea.selectionEnd }
        : { start: value.length, end: value.length };
    const next = insertSpokenText(value, spoken, caret, maxLength);
    onChange(next.value);
    // After React has put the text in the box.
    requestAnimationFrame(() => {
      textarea?.focus();
      textarea?.setSelectionRange(next.caret, next.caret);
    });
  };
  const voice = useVoiceInput({ sessionKey: voiceSessionKey ?? null, onText: handleSpokenText });
  const voiceActive = voice.phase !== 'idle';

  // Grow with content up to the text's maximum height, then scroll.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [value]);

  // The server refuses the whole message if any of its files cannot be sent.
  const filesReady = attachments?.ready ?? true;
  const hasContent = value.trim().length > 0 || (attachments?.sendableAlone ?? false);
  // Sending mid-recording would leave the spoken words behind.
  const free = !disabled && !busy && !voiceActive && filesReady;
  const send = sendDisabled ? undefined : onSend;
  const action = hasContent ? send : onSendEmpty;
  const press = free ? action : undefined;
  const waitingElsewhere = attachments?.waitingElsewhere ?? 0;

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // An Enter that confirms composed text (Japanese, Chinese) does not send it.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      press?.();
    }
  };

  // Escape anywhere in the composer drops the recording.
  const cancelVoice = voice.cancel;
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || !voiceActive) return;
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      cancelVoice();
      textareaRef.current?.focus();
    };
    wrapper.addEventListener('keydown', handleEscape);
    return () => wrapper.removeEventListener('keydown', handleEscape);
  }, [voiceActive, cancelVoice, textareaRef]);

  const handleFilesPicked = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    // Cleared so picking the same file again still fires a change.
    event.target.value = '';
    if (picked.length > 0) addFiles?.(picked);
    textareaRef.current?.focus();
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    if (!addFiles) return;
    const pasted = pastedFiles(event.clipboardData);
    // Anything else, text above all, is left for the browser to paste.
    if (pasted.length === 0) return;
    event.preventDefault();
    addFiles(pasted);
  };

  const handleRemoveFile = (key: string) => {
    attachments?.remove(key);
    // The chip's button is gone; keep focus in the composer.
    textareaRef.current?.focus();
  };

  const handleMakeRoom = () => {
    attachments?.makeRoom();
    textareaRef.current?.focus();
  };

  return (
    <div
      ref={wrapperRef}
      className={cn('border-t border-gray-100 bg-white px-3 pb-3 pt-2', className)}
    >
      {notice && (
        // <output> carries an implicit status role (polite live region).
        <output
          className={cn(
            'mb-1.5 block text-xs',
            notice.tone === 'warning' ? 'text-amber-600' : 'text-red-600'
          )}
        >
          {notice.text}
          {notice.action && <> {notice.action}</>}
        </output>
      )}
      {attachments?.notice && (
        <output className="mb-1.5 block text-xs text-red-600">{attachments.notice}</output>
      )}
      {voice.notice && (
        <output className="mb-1.5 block text-xs text-amber-600">{voice.notice}</output>
      )}
      {waitingElsewhere > 0 && (
        <output className="mb-1.5 block text-xs text-gray-600">
          {waitingElsewhere === 1
            ? '1 file is waiting to be sent in another chat or tab.'
            : `${waitingElsewhere} files are waiting to be sent in other chats or tabs.`}
          <button type="button" onClick={handleMakeRoom} className="ml-2 underline">
            {waitingElsewhere === 1 ? 'Remove it' : 'Remove them'}
          </button>
        </output>
      )}
      {/* Two rows rather than one: the message sits above its own controls, so
          the toolbar can grow without the send button drifting off the text.
          Positioned, because the toolbar's menus open against this box —
          anchored to their own buttons they would run off a 360px panel. */}
      <div
        className={cn(
          'relative rounded-lg border border-gray-200 bg-white px-3 py-2 transition-all',
          'focus-within:border-gray-400',
          disabled && 'opacity-60',
          boxClassName
        )}
      >
        {dragging && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg border-2 border-dashed border-primary-400 bg-primary-50/95 text-sm font-medium text-primary-700">
            Drop files to attach
          </div>
        )}
        {attachments && (
          <ComposerAttachmentList items={attachments.items} onRemove={handleRemoveFile} />
        )}
        {/* The text takes its size from here, so a `stem` above it matches. */}
        <div className={cn('text-md', textClassName)}>
          {stem && (
            <label htmlFor={fieldId} className="block cursor-text font-medium text-gray-900">
              {stem}
            </label>
          )}
          <textarea
            ref={textareaRef}
            id={fieldId}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onFocus={() => {
              caretPlacedRef.current = true;
            }}
            rows={minRows}
            maxLength={maxLength}
            disabled={disabled}
            placeholder={placeholder}
            aria-label={stem ? undefined : 'Message the assistant'}
            className="block max-h-40 min-h-[24px] w-full resize-none bg-transparent text-gray-800 placeholder:text-gray-500 focus:outline-none disabled:cursor-not-allowed"
          />
        </div>
        <div className={cn('mt-1.5 flex items-center gap-2', sendLabel && 'mt-2.5 flex-wrap')}>
          {attachments && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={agentFileExtensions(fileLimits).join(',')}
                onChange={handleFilesPicked}
                disabled={disabled}
                tabIndex={-1}
                aria-hidden="true"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled}
                title={`Attach files: PDF, Word, text, or images, up to ${maxFileMegabytes(fileLimits)} MB each`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
              >
                <Paperclip className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Attach files</span>
              </button>
            </>
          )}
          <div
            className={cn(
              'min-w-0 flex-1',
              sendLabel &&
                toolbar &&
                '-order-1 basis-full tablet:!order-none tablet:!flex-1 tablet:!basis-0'
            )}
          >
            {toolbar}
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {voiceSessionKey != null && (
              <VoiceInputControls
                voice={voice}
                // A chat being created is about to change the session under it.
                disabled={disabled || (busy && !canStop)}
              />
            )}
            <SendButton
              onPress={press}
              onStop={onStop}
              busy={busy}
              canStop={canStop}
              voiceActive={voiceActive}
              filesReady={filesReady}
              label={sendLabel}
              className={sendClassName}
            />
          </div>
        </div>
      </div>
      {footer}
      {value.length >= maxLength - COUNTER_ROOM && (
        <p className="mt-1 text-right text-[11px] text-gray-400">
          {value.length.toLocaleString()} / {maxLength.toLocaleString()}
        </p>
      )}
    </div>
  );
}
