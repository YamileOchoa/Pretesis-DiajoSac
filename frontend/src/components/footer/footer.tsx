import React from "react";
import Link from "next/link";
import { MapPin, Phone, Mail } from "lucide-react";

const Footer: React.FC = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#1c1d1c] text-[#a1a1a1] text-base w-full">
      <div className="max-w-[1200px] mx-auto px-[clamp(1.5rem,5vw,3rem)]">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[2fr_3fr] gap-12 py-16">
          <section className="flex flex-col gap-6">
            <h2 className="text-[#dddddd] text-2xl font-bold m-0">DIAJO SAC</h2>
            <p className="leading-relaxed max-w-[35ch] m-0">
              Especialistas en proporcionar equipos de seguridad industrial. Somos
              un socio confiable para empresas en todo Perú, comprometidos con la
              seguridad y el bienestar laboral.
            </p>
          </section>

          <nav className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="flex flex-col">
              <h3 className="text-[#dddddd] text-[1.125rem] font-semibold mb-6 relative after:content-[''] after:absolute after:left-0 after:-bottom-2 after:w-8 after:h-[2px] after:bg-[var(--primary-color-500)]">
                NOSOTROS
              </h3>
              <ul className="list-none p-0 m-0 flex flex-col gap-3">
                <li><Link href="/nosotros" className="text-[#a1a1a1] hover:text-[var(--primary-color-500)] hover:translate-x-1 transition-all">Sobre Nosotros</Link></li>
                <li><Link href="/contacto" className="text-[#a1a1a1] hover:text-[var(--primary-color-500)] hover:translate-x-1 transition-all">Contacto</Link></li>
                <li><Link href="/#servicios" className="text-[#a1a1a1] hover:text-[var(--primary-color-500)] hover:translate-x-1 transition-all">Servicios</Link></li>
                <li><Link href="/productos" className="text-[#a1a1a1] hover:text-[var(--primary-color-500)] hover:translate-x-1 transition-all">Productos</Link></li>
                <li><Link href="/guias" className="text-[#a1a1a1] hover:text-[var(--primary-color-500)] hover:translate-x-1 transition-all">Blog de Seguridad</Link></li>
              </ul>
            </div>

            <div className="flex flex-col">
              <h3 className="text-[#dddddd] text-[1.125rem] font-semibold mb-6 relative after:content-[''] after:absolute after:left-0 after:-bottom-2 after:w-8 after:h-[2px] after:bg-[var(--primary-color-500)]">
                CONTACTO
              </h3>
              <address className="not-italic flex flex-col gap-4">
                <p className="flex items-start gap-3 m-0">
                  <MapPin className="w-5 h-5 flex-shrink-0 text-[var(--primary-color-500)]" />
                  <span>Av. El Sauce 567, Surquillo, Lima</span>
                </p>
                <p className="flex items-start gap-3 m-0">
                  <Phone className="w-5 h-5 flex-shrink-0 text-[var(--primary-color-500)]" />
                  <span>987-246-440</span>
                </p>
                <p className="flex items-start gap-3 m-0">
                  <Mail className="w-5 h-5 flex-shrink-0 text-[var(--primary-color-500)]" />
                  <a href="mailto:jmercado@diajosac.com" className="text-[#a1a1a1] hover:text-[var(--primary-color-500)] transition-colors">jmercado@diajosac.com</a>
                </p>
              </address>
            </div>
          </nav>
        </div>
      </div>

      <div className="bg-[#161716] py-6 border-t border-[rgba(221,221,221,0.2)]">
        <div className="max-w-[1200px] mx-auto px-[clamp(1.5rem,5vw,3rem)] flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="m-0 text-center md:text-left">
            &copy; {year} DIAJO SAC. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
