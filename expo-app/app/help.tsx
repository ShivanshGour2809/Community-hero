import React from 'react';
import { useTranslation } from 'react-i18next';
import { DocumentArticle } from '../src/components/DocumentArticle';

export default function HelpScreen() {
  const { t } = useTranslation();

  return (
    <DocumentArticle
      title={t('help.title')}
      subtitle={t('help.subtitle')}
      showOrganizationFooter
      sections={[
        { title: t('help.guideCitizenTitle'), body: t('help.guideCitizenBody') },
        { title: t('help.guideWorkerTitle'), body: t('help.guideWorkerBody') },
        { title: t('help.guideAuthorityTitle'), body: t('help.guideAuthorityBody') },
      ]}
    />
  );
}
