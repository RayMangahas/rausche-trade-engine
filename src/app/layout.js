export const metadata = {
  title: "Rausche · Trade Engine",
  description: "Live multi-signal trading framework",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, background: "#050505" }}>
        {children}
      </body>
    </html>
  );
}
