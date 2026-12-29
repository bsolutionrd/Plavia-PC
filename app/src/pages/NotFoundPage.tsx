import { PageHeader } from '@/components/PageHeader';
import { PrefetchLink } from '@/components/PrefetchLink';
import { useT } from '@/i18n';

export default function NotFoundPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('notFound.title')} />
      <p className="mx-(--body-gutter) my-2 type-title-3 text-secondary">
        {t('notFound.detail')}{' '}
        <PrefetchLink to="/home" className="text-key hover:underline">
          {t('notFound.goHome')}
        </PrefetchLink>
      </p>
    </>
  );
}
