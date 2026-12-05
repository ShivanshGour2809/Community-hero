import React from 'react';
import { useTranslation } from 'react-i18next';
import { DocumentArticle } from '../src/components/DocumentArticle';

export default function AccessibilityScreen() {
  const { t } = useTranslation();

  return (
    <DocumentArticle
      title={t('accessibility.title')}
      subtitle={t('accessibility.subtitle')}
      showOrganizationFooter
      sections={[
        { title: t('accessibility.commitment1Title'), body: t('accessibility.commitment1Body') },
        { title: t('accessibility.commitment2Title'), body: t('accessibility.commitment2Body') },
        { title: t('accessibility.commitment3Title'), body: t('accessibility.commitment3Body') },
        { title: t('contact.title'), body: t('accessibility.contactBody') },
      ]}
    />
  );
}
