import "./globals.css";
import Navbar from "@/components/Navbar";
import StatsTracker from "@/components/StatsTracker";
import { AuthProvider } from "@/lib/auth";
import { ThemeProvider } from "@/lib/theme";

// Runs before paint to apply the saved theme, preventing a flash of the
// default theme on reload.
const themeBootScript = `try{var t=localStorage.getItem('apush-theme')||'parchment';document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','parchment');}`;

export const metadata = {
  title: "APUSH Interactive Atlas — Time, Place & Theme in U.S. History",
  description:
    "An interactive, College-Board-aligned AP U.S. History study atlas: a timeline-driven U.S. map of events, period overviews, key terms, flashcards, LEQ/DBQ/SAQ practice, and quizzes across all nine APUSH periods.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="bg-topo min-h-screen font-sans text-ink-900">
        <ThemeProvider>
          <AuthProvider>
            <StatsTracker />
            <Navbar />
            <main className="mx-auto w-full max-w-7xl px-4 py-6">{children}</main>
            <footer className="mx-auto w-full max-w-7xl px-4 pb-10 pt-6 text-center text-xs text-ink-500">
              <p>
                APUSH Interactive Atlas · Built for AP U.S. History students ·
                Content is seed data aligned to the College Board APUSH framework.
              </p>
              <p className="mt-1">
                Not affiliated with or endorsed by the College Board. AP and
                Advanced Placement are trademarks of the College Board.
              </p>
            </footer>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
