import './globals.css';

export const metadata = {
  metadataBase: new URL('https://linkguardoffc.vercel.app'),
  title: 'LinkGuard — Phishing URL & Redirect Chain Analyzer',
  description:
    'Telusuri rantai redirect tersembunyi dan analisis keamanan tautan secara aman oleh Dzaki Mulya Widianto.',
  authors: [{ name: 'Dzaki Mulya Widianto', url: 'https://portofolio-dzaki-2026.vercel.app' }],
  keywords: [
    'LinkGuard',
    'Phishing URL Analyzer',
    'Redirect Chain Checker',
    'URL Security Inspector',
    'Dzaki Mulya Widianto',
  ],
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 36 36' fill='none' stroke='%232563eb' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='11 11 5 18 11 25'/%3E%3Cline x1='20.5' y1='9' x2='15.5' y2='27'/%3E%3Cpolyline points='25 11 31 18 25 25'/%3E%3C/svg%3E",
  },
  verification: {
    google: 'BjtRtowwAResnsyf6NUIK3z-u2JtXV-PmjqREp-UiUc',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}