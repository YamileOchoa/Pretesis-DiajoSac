import React from "react";
import { MapPin, Home, ExternalLink, Clock, Phone, Mail } from "lucide-react";
import styles from "./location.module.css";

const LocationInfo: React.FC = () => {
  return (
    <div className={styles.locationWrapper}>
      <div className={styles.locationCard}>
        <div className={styles.locationHeader}>
          <MapPin className={styles.locationIcon} size={24} />
          <h3 className={styles.locationTitle}>Nuestra Ubicación</h3>
        </div>

        <div className={styles.addressCard}>
          <div className={styles.addressIcon}>
            <Home size={24} color="white" />
          </div>
          <div className={styles.addressContent}>
            <p className={styles.addressLabel}>DIRECCIÓN</p>
            <p className={styles.addressText}>Av. El Sauce 567, Surquillo, Lima</p>
          </div>
        </div>

        <a
          href="https://www.google.com/maps/search/?api=1&query=Av.+El+Sauce+567,+Surquillo,+Lima"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.mapsButton}
        >
          <ExternalLink size={20} />
          Abrir en Google Maps
        </a>

        <div className={styles.contactInfo}>
          <div className={styles.contactItem}>
            <Clock className={styles.contactIcon} size={20} />
            <span>Lunes a Viernes: 8:00 AM - 5:00 PM</span>
          </div>

          <div className={styles.contactItem}>
            <Phone className={styles.contactIcon} size={20} />
            <span>987-246-440</span>
          </div>

          <div className={styles.contactItem}>
            <Mail className={styles.contactIcon} size={20} />
            <span>jmercado@diajosac.com</span>
          </div>
        </div>
      </div>

      <div className={styles.mapContainer}>
        <iframe
          title="Ubicación de Diajo SAC"
          src="https://www.google.com/maps/embed/v1/place?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8&q=Av.+El+Sauce+567,+Surquillo,+Lima&zoom=16"
          style={{ border: 0, width: "100%", height: "100%" }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        ></iframe>
      </div>
    </div>
  );
};

export default LocationInfo;
