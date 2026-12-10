import { useTranslations } from 'next-intl';

export function NotificationsCard() {
  const t = useTranslations('settings.notifications');
  const kind = 'email';
  return (
    <section>
      <h2>{t('heading')}</h2>
      <p>{t('description')}</p>
      <label>{t('digest.label')}</label>
      <p>{t('digest.hint')}</p>
      <p>{t(`channel.${kind}`)}</p>
      <input placeholder="Please enter the email address where you would like to receive updates" />
      <span>{t('count', { count: 3 })}</span>
    </section>
  );
}
