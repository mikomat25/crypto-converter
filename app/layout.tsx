import '../styles/globals.css';

export const metadata = {
  title: 'Crypto Converter',
  description: 'Convert cryptocurrencies to fiat using live rates'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        <div className="min-h-screen flex items-center justify-center p-4 bg-gray-900">
          <div className="w-full max-w-2xl">{children}</div>
        </div>
      </body>
    </html>
  );
}
