import { Work } from '@/types/work';
import { useUser } from '@/contexts/UserContext';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { isHubEditorOrModerator } from '@/utils/permissions';

export function useWorkPermissions(work: Work) {
  const { user } = useUser();
  const { selectedOrg } = useOrganizationContext();

  const isModerator = !!user?.isModerator;
  const isHubEditor = !!user?.authorProfile?.isHubEditor;
  const isPrivilegedEditor = isHubEditorOrModerator(user);
  const isRegisteredReport = work.postType === 'REGISTERED_REPORT';
  const isAuthor =
    !isRegisteredReport &&
    user?.authorProfile != null &&
    work.authors?.some((a) => a.authorProfile.id === user.authorProfile?.id);
  const isGrantContact =
    user?.authorProfile != null &&
    work.contentType === 'funding_request' &&
    work.grant?.contacts?.some((contact) => contact.authorProfile?.id === user.authorProfile?.id);

  const canEdit = (() => {
    if (isRegisteredReport) {
      return false;
    }

    switch (work.contentType) {
      case 'paper':
        return false;
      case 'funding_request': {
        const isNaturalEditor = isGrantContact || isAuthor;
        return isNaturalEditor || isPrivilegedEditor;
      }
      case 'post':
        return isAuthor;
      case 'preregistration':
        return isAuthor || isPrivilegedEditor;
      default:
        return !!(selectedOrg && work.noteId);
    }
  })();

  const isNaturalEditor =
    work.contentType === 'funding_request' ? isGrantContact || isAuthor : isAuthor;
  const isEditingOnBehalf = canEdit && isPrivilegedEditor && !isNaturalEditor;

  return {
    user,
    selectedOrg,
    isModerator,
    isHubEditor,
    isAuthor,
    canEdit,
    isEditingOnBehalf,
  };
}
