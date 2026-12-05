import type { Metadata } from 'next';
import './globals.css';

const appName = process.env.NEXT_PUBLIC_APP_NAME || 'LectureMind AI';
const institution =
  process.env.NEXT_PUBLIC_INSTITUTION_NAME || 'University of Ibadan Distance Learning Centre';

export const metadata: Metadata = {
  title: `${appName} — ${institution}`,
  description:
    'AI-Powered Learning Companion transforming recorded university lectures into searchable, structured, timestamp-grounded academic resources.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
