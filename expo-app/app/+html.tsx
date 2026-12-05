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
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=JetBrains+Mono:wght@500;600&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Gujarati:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <style id="ch-web-polish">{`
          ::selection {
            background: #D8ECE2;
            color: #0E4230;
          }
          :focus-visible {
            outline: 2px solid #165B43;
            outline-offset: 2px;
            border-radius: 6px;
          }
          * {
            scrollbar-width: thin;
            scrollbar-color: #C5BEB0 transparent;
          }
          *::-webkit-scrollbar {
            width: 8px;
            height: 8px;
          }
          *::-webkit-scrollbar-track {
            background: transparent;
          }
          *::-webkit-scrollbar-thumb {
            background-color: #C5BEB0;
            border-radius: 999px;
          }
          *::-webkit-scrollbar-thumb:hover {
            background-color: #9A9384;
          }
          [role="button"], [role="link"] {
            transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1), background-color 150ms ease, border-color 150ms ease, box-shadow 180ms ease;
          }
          [role="button"]:hover {
            opacity: 0.96;
          }
          @keyframes chLivePulse {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.45; transform: scale(1.22); }
          }
          .ch-live-dot {
            animation: chLivePulse 2.2s ease-in-out infinite;
          }
          @media (prefers-reduced-motion: reduce) {
            .ch-live-dot { animation: none !important; }
            [role="button"], [role="link"] { transition: none !important; }
          }
        `}</style>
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
