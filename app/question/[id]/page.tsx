import { notFound } from 'next/navigation';
import { PostService } from '@/services/post.service';
import { handleMissingSlugRedirect, notFoundOrThrow } from '@/utils/navigation';

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export default async function QuestionRedirectPage({ params }: Props) {
  const resolvedParams = await params;
  const id = resolvedParams.id;

  if (!id.match(/^\d+$/)) {
    notFound();
  }

  let question;
  try {
    question = await PostService.get(id);
  } catch (error) {
    notFoundOrThrow(error);
  }

  // Redirect to the full URL with slug (outside try-catch)
  handleMissingSlugRedirect(question, id, 'question');
}
