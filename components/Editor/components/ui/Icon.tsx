import { cn } from '@/components/Editor/lib/utils';
import {
  AlignCenter,
  AlignHorizontalDistributeCenter,
  AlignHorizontalDistributeEnd,
  AlignHorizontalDistributeStart,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  ArrowLeftToLine,
  ArrowRightToLine,
  ArrowUpToLine,
  Bold,
  Book,
  Calculator,
  ChevronDown,
  Clipboard,
  Code,
  Columns2,
  Copy,
  EllipsisVertical,
  FileCode,
  GripVertical,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Image,
  Italic,
  Link,
  List,
  ListCollapse,
  ListOrdered,
  ListTodo,
  Minus,
  Palette,
  PanelLeft,
  PanelRight,
  Pen,
  Pilcrow,
  Plus,
  Quote,
  RefreshCw,
  RemoveFormatting,
  SquareCode,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  Trash,
  Trash2,
  Underline,
  Undo,
  Upload,
} from 'lucide-react';
import { memo } from 'react';

/**
 * The icons the editor's menus name. A new one is added here: lucide's own
 * `icons` holds all 1,563 of them, and would bring every one to the page.
 */
export const editorIcons = {
  AlignCenter,
  AlignHorizontalDistributeCenter,
  AlignHorizontalDistributeEnd,
  AlignHorizontalDistributeStart,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  ArrowLeftToLine,
  ArrowRightToLine,
  ArrowUpToLine,
  Bold,
  Book,
  Calculator,
  ChevronDown,
  Clipboard,
  Code,
  Columns2,
  Copy,
  EllipsisVertical,
  FileCode,
  GripVertical,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Image,
  Italic,
  Link,
  List,
  ListCollapse,
  ListOrdered,
  ListTodo,
  Minus,
  Palette,
  PanelLeft,
  PanelRight,
  Pen,
  Pilcrow,
  Plus,
  Quote,
  RefreshCw,
  RemoveFormatting,
  SquareCode,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  Trash,
  Trash2,
  Underline,
  Undo,
  Upload,
};

export type EditorIconName = keyof typeof editorIcons;

export type IconProps = {
  name: EditorIconName;
  className?: string;
  strokeWidth?: number;
};

export const Icon = memo(({ name, className, strokeWidth }: IconProps) => {
  const IconComponent = editorIcons[name];

  if (!IconComponent) {
    return null;
  }

  return <IconComponent className={cn('w-4 h-4', className)} strokeWidth={strokeWidth || 2.5} />;
});

Icon.displayName = 'Icon';
