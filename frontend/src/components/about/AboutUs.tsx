import React from "react";
import Image from "next/image";
import styles from "./about-us.module.css";

interface AboutUsProps {
  companyLogoSrc: string;
  workerImageSrc: string;
}

const AboutUs: React.FC<AboutUsProps> = ({ companyLogoSrc, workerImageSrc }) => {
  return (
    <div className={styles.aboutUsContainer}>
      <div className={styles.section}>
        <div className={styles.imageColumn}>
          <div className={styles.logoContainer}>
            <Image
              src={companyLogoSrc || "/placeholder.svg"}
              alt="DIAJO SAC Logo"
              width={300}
              height={200}
              className={styles.companyLogo}
            />
          </div>
        </div>

        <div className={styles.contentColumn}>
          <h3 className={styles.sectionTitle}>¿QUIÉNES SOMOS?</h3>
          <p className={styles.sectionText}>
            En DIAJO SAC, somos una empresa peruana comprometida con la seguridad
            industrial. Desde nuestro inicio, hemos trabajado para ser una
            referencia en la protección de los trabajadores y en el suministro de
            equipos de seguridad que marcan la diferencia. Con una visión clara de
            mejorar la calidad de los entornos laborales, nos dedicamos a ofrecer
            soluciones que no solo cumplen con los estándares, sino que también
            buscan un impacto positivo y duradero en la seguridad de cada persona.
          </p>
        </div>
      </div>

      <div className={styles.divider}></div>

      <div className={`${styles.section} ${styles.reversed}`}>
        <div className={styles.imageColumn}>
          <div className={styles.imageWrapper}>
            <Image
              src={workerImageSrc || "/placeholder.svg"}
              alt="Trabajador con equipo de seguridad"
              width={400}
              height={500}
              className={styles.workerImage}
            />
            <div className={styles.imageDecoration}></div>
          </div>
        </div>

        <div className={styles.contentColumn}>
          <h3 className={styles.sectionTitle}>LO QUE IMPULSA NUESTRO TRABAJO</h3>
          <p className={styles.sectionText}>
            En DIAJO SAC no solo nos dedicamos a ofrecer equipos de seguridad, nos
            impulsa la convicción de que un entorno laboral seguro es esencial para
            que las personas puedan dar lo mejor de sí mismas. Somos una empresa que
            cree firmemente en la importancia de la prevención, y lo que nos inspira
            cada día es saber que, gracias a nuestros productos, miles de
            trabajadores pueden regresar a casa al final del día con la tranquilidad
            de haber estado protegidos. Aquí, la seguridad no es solo un producto,
            es nuestra forma de hacer las cosas.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AboutUs;
