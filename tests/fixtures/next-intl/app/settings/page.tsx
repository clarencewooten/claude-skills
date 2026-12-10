import { useTranslations } from 'next-intl';
import { NotificationsCard } from '@/components/NotificationsCard';
import { Button } from '@/components/ui/button';

export default function SettingsPage() {
  const t = useTranslations('settings');
  return (
    <main>
      <h1>{t('title')}</h1>
      <p>{t('intro')}</p>
      <NotificationsCard />
      <Button>{t('save')}</Button>
      <p>{t('plan.renews', { date: 'Jan 1' })}</p>
    </main>
  );
}
