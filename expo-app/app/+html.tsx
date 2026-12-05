import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();

  const structuredData = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: 'Community Hero',
        url: 'https://communityhero.site/',
        description:
          'Citizen Civic Accountability Platform connecting residents, municipal officers, and field engineers to report and verify neighborhood street repairs.',
      },
      {
        '@type': 'Organization',
        name: 'Community Hero',
        url: 'https://communityhero.site/',
        founder: {
          '@type': 'Person',
          name: 'Shivansh Gour',
        },
        email: 'shivanshgour1999@gmail.com',
        telephone: '9098495584',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Pardesipura',
          addressLocality: 'Indore',
          addressRegion: 'MP',
          addressCountry: 'IN',
        },
      },
    ],
  });

  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no"
        />
        <title>Community Hero — Citizen Civic Accountability Platform</title>
        <meta
          name="description"
          content="Community Hero by Shivansh Gour — report potholes, broken streetlights, garbage dumps, and water leaks with GPS proof, AI triage, and transparent municipal repair tracking."
        />
        <meta name="robots" content="index, follow" />
        <meta name="author" content="Shivansh Gour" />
        <link rel="canonical" href="https://communityhero.site/" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Community Hero" />
        <meta property="og:title" content="Community Hero — Citizen Civic Accountability Platform" />
        <meta
          property="og:description"
          content="Turn neighborhood street issues into verified municipal repairs with GPS evidence, Gemini AI triage, duplicate clustering, and SLA tracking."
        />
        <meta property="og:url" content="https://communityhero.site/" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content="Community Hero — Citizen Civic Accountability Platform" />
        <meta
          name="twitter:description"
          content="Report civic issues, track repair timelines, and collaborate with municipal authorities."
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: structuredData }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Gujarati:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
