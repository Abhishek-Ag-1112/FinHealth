import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MSME FinHealth — Financial Health Score',
  description:
    'AI-powered financial health scoring for MSMEs. Get your creditworthiness score with explainable AI insights.',
  keywords: ['MSME', 'financial health', 'credit score', 'AI', 'lending'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-black min-h-screen">
        {children}
      </body>
    </html>
  );
}
