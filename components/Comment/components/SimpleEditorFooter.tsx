import { ImageIcon, Link2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface SimpleEditorFooterProps {
  onImageAdd: () => void;
  onLinkAdd: () => void;
  onCancel: () => void;
  onSubmit: () => void;
  submitLabel?: string;
  isSubmitting: boolean;
}

/** One row under a short post: add an image or a link, then Cancel and Submit. */
export const SimpleEditorFooter = ({
  onImageAdd,
  onLinkAdd,
  onCancel,
  onSubmit,
  submitLabel = 'Submit',
  isSubmitting,
}: SimpleEditorFooterProps) => (
  <div className="flex items-center justify-between gap-2 px-2 pb-3 pr-4">
    <div className="flex">
      <Button variant="ghost" size="icon" onClick={onImageAdd} aria-label="Add an image">
        <ImageIcon className="h-5 w-5 text-gray-600" />
      </Button>
      <Button variant="ghost" size="icon" onClick={onLinkAdd} aria-label="Add a link">
        <Link2 className="h-5 w-5 text-gray-600" />
      </Button>
    </div>
    <div className="flex gap-1.5">
      <Button variant="ghost" className="px-3" onClick={onCancel} disabled={isSubmitting}>
        Cancel
      </Button>
      <Button
        className="px-5 font-semibold"
        onClick={onSubmit}
        disabled={isSubmitting}
        data-testid="comment-editor-submit"
      >
        {submitLabel}
      </Button>
    </div>
  </div>
);
