import "./globals.css";
import { Inter, JetBrains_Mono } from "next/font/google";
import Background from "./_components/Background";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata = {
  title: "Codeflow AI — Pipeline de Producción Visual",
  description:
    "De la descripción al contenido cinematográfico listo para publicar. Diseño SVG, video con identidad 3D y distribución automática.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${inter.variable} ${mono.variable}`}>
      <body className="font-sans antialiased">
        <Background />
        {children}
      </body>
    </html>
  );
}
