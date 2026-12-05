import React from 'react';
import { useTranslation } from 'react-i18next';
import { DocumentArticle } from '../src/components/DocumentArticle';

export default function PrivacyPolicyScreen() {
  const { t } = useTranslation();

  return (
    <DocumentArticle
      title={t('privacy.title')}
      subtitle={t('privacy.subtitle')}
      warningNotice={t('privacy.legalReviewNotice')}
      showOrganizationFooter
      sections={[
        { title: t('privacy.s1Title'), body: t('privacy.s1Body') },
        { title: t('privacy.s2Title'), body: t('privacy.s2Body') },
        { title: t('privacy.s3Title'), body: t('privacy.s3Body') },
        { title: t('privacy.s4Title'), body: t('privacy.s4Body') },
        { title: t('privacy.s5Title'), body: t('privacy.s5Body') },
      ]}
    />
  );
}
