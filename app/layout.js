import './globals.css';

export const metadata = {
  title: 'Timer',
  description: 'Simple, elegant timer that runs in your browser.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
