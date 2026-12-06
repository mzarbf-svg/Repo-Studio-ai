import type { Metadata } from 'next';
import {
  Plus_Jakarta_Sans,
  JetBrains_Mono,
  Archivo,
  Playfair_Display,
} from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
});

const archivo = Archivo({
  subsets: ['latin'],
  weight: ['700', '800', '900'],
  variable: '--font-reel-sans',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  style: ['italic'],
  variable: '--font-reel-serif',
});

export const metadata: Metadata = {
  title: 'RepoReel Studio — GitHub Chaptered Reel Generator',
  description:
    'Turn any GitHub repository into a 7-chapter 9:16 promo video with Gemini AI scripting, voiceover narration, and animated mock-UI scenes.',
  openGraph: {
    title: 'RepoReel Studio — GitHub Chaptered Reel Generator',
    description:
      'Turn any GitHub repository into a 7-chapter 9:16 promo video with Gemini AI scripting, voiceover narration, and animated mock-UI scenes.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RepoReel Studio — GitHub Chaptered Reel Generator',
    description:
      'Turn any GitHub repository into a 7-chapter 9:16 promo video with Gemini AI scripting, voiceover narration, and animated mock-UI scenes.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} ${archivo.variable} ${playfair.variable}`}
    >
      <body
        className="font-sans bg-slate-50 text-slate-900 antialiased selection:bg-red-100 selection:text-red-900"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
