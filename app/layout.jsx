import "./globals.css";

export const metadata = {
  title: "Mentor Chat",
  description: "Persona-based AI chatbot assignment",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-body">{children}</body>
    </html>
  );
}
