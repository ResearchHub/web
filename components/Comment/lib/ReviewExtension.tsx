import { Node, Extension, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import React from 'react';
import { ReviewStars } from '../components/ReviewStars';

// Section Header Node
interface SectionHeaderAttributes {
  sectionId: string;
  title: string;
  description: string;
  rating: number;
}

const SectionHeaderComponent = ({ node, updateAttributes }: any) => {
  return (
    <NodeViewWrapper>
      <div className="mb-2" data-section-id={node.attrs.sectionId}>
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-semibold">{node.attrs.title}</h3>
          <div className="ml-4">
            <ReviewStars
              rating={node.attrs.rating}
              onRatingChange={(newRating) => updateAttributes({ rating: newRating })}
              isRequired={true}
              label=""
            />
          </div>
        </div>
      </div>
    </NodeViewWrapper>
  );
};

export const SectionHeaderNode = Node.create({
  name: 'sectionHeader',
  group: 'block',
  atom: true,
  draggable: false,
  selectable: false,

  addAttributes() {
    return {
      sectionId: { default: null },
      title: { default: null },
      description: { default: null },
      rating: { default: 0 },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-section-header]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-section-header': '' }, HTMLAttributes), 0];
  },

  addNodeView() {
    return ReactNodeViewRenderer(SectionHeaderComponent);
  },
});

// Main Review Extension
interface ReviewOptions {
  rating: number;
  onRatingChange: (rating: number) => void;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    review: {
      setRating: (rating: number) => ReturnType;
      setSectionHeader: (attributes: SectionHeaderAttributes) => ReturnType;
    };
  }
}

export const ReviewExtension = Extension.create<ReviewOptions>({
  name: 'review',

  addOptions() {
    return {
      rating: 0,
      onRatingChange: () => {},
    };
  },

  addExtensions() {
    return [SectionHeaderNode];
  },

  addCommands() {
    return {
      setRating:
        (rating: number) =>
        ({ tr, dispatch }) => {
          if (dispatch) {
            this.options.onRatingChange(rating);
          }
          return true;
        },
      setSectionHeader:
        (attributes: SectionHeaderAttributes) =>
        ({ commands }) => {
          return commands.insertContent({
            type: 'sectionHeader',
            attrs: attributes,
          });
        },
    };
  },
});
