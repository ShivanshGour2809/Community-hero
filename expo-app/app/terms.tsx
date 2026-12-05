import React from 'react';
import { useTranslation } from 'react-i18next';
import { DocumentArticle } from '../src/components/DocumentArticle';

export default function TermsScreen() {
  const { t } = useTranslation();

  return (
    <DocumentArticle
      title={t('terms.title')}
      subtitle={t('terms.subtitle')}
      warningNotice={t('terms.legalReviewNotice')}
      showOrganizationFooter
      sections={[
        { title: t('terms.s1Title'), body: t('terms.s1Body') },
        { title: t('terms.s2Title'), body: t('terms.s2Body') },
        { title: t('terms.s3Title'), body: t('terms.s3Body') },
        { title: t('terms.s4Title'), body: t('terms.s4Body') },
        { title: t('terms.s5Title'), body: t('terms.s5Body') },
      ]}
    />
  );
}
