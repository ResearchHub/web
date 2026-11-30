'use client';

import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Edit, FileText, MoreHorizontal } from 'lucide-react';
import { BaseMenu, BaseMenuItem } from '@/components/ui/form/BaseMenu';
import { documentTarget, workspaceHref } from '@/components/AIMode/workspaceUrl';
import type { RfpEditing } from '@/components/RfpLanding/liveRfp';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { useUser } from '@/contexts/UserContext';
import { isHubEditorOrModerator } from '@/utils/permissions';

/**
 * The RFP's "More" menu, for those who may edit it, since the RFP's own page
 * (where that menu lives) redirects here. It shows to the same people that
 * page lets edit an RFP (`useWorkPermissions`): its authors and its grant's
 * contacts, hub editors and moderators. "Edit" opens the RFP's document in
 * the workspace, as it does there; the RFP's own page, with the rest of its
 * menu (invite experts, close the RFP), is one click further. Everyone else
 * sees nothing.
 */
export function AdminMenu({
  editing,
  rfpHref,
}: {
  editing: RfpEditing | null;
  rfpHref: string | null;
}) {
  const router = useRouter();
  const { user } = useUser();
  const { selectedOrg } = useOrganizationContext();

  const profileId = user?.authorProfile?.id;
  const canEdit =
    editing != null &&
    (isHubEditorOrModerator(user) ||
      (profileId != null && editing.editorProfileIds.includes(profileId)));
  if (!canEdit) return null;

  const edit = () => {
    if (selectedOrg && editing.noteId) {
      router.push(workspaceHref(documentTarget(editing.noteId)));
    } else {
      toast.error('Unable to edit');
    }
  };

  return (
    <BaseMenu
      align="end"
      trigger={
        <button
          type="button"
          aria-label="More options"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--k-text)] transition-colors hover:bg-[rgb(var(--k-text-rgb)/0.1)]"
        >
          <MoreHorizontal aria-hidden className="h-5 w-5" />
        </button>
      }
    >
      <BaseMenuItem onSelect={edit}>
        <Edit className="mr-2 h-4 w-4" />
        <span>Edit</span>
      </BaseMenuItem>
      {rfpHref && (
        <BaseMenuItem onSelect={() => router.push(rfpHref)}>
          <FileText className="mr-2 h-4 w-4" />
          <span>Open the RFP page</span>
        </BaseMenuItem>
      )}
    </BaseMenu>
  );
}
