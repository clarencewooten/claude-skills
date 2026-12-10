import { useTranslation } from 'react-i18next';
import i18n from '../i18n';

export default function Billing({ items }) {
  const { t } = useTranslation('billing');
  const { t: tc } = useTranslation();
  return (
    <div>
      <h2>{t('title')}</h2>
      <p>{t('items', { count: items })}</p>
      <button>{t('common:cancel')}</button>
      <a>{tc('learnMore')}</a>
      <p>{i18n.t('billing:footer')}</p>
    </div>
  );
}
