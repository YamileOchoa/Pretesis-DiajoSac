import React from "react";
import ContactCard from "../cards/contact-card/ContactCard";
import styles from "./contact-list.module.css";

const teamMembers = [
  {
    img: "https://res.cloudinary.com/diajosac/image/upload/v1741193692/assets/team-images/v9tg0pg3lvvvpoaawgm7.webp",
    name: "Ricardo Mendoza Indacochea",
    position: "Gerente General",
    tel: "949-078-288",
    email: "rmendoza@diajosac.com",
  },
  {
    img: "https://res.cloudinary.com/diajosac/image/upload/v1741193760/assets/team-images/guqw6zd35b3rzquuqdmj.webp",
    name: "DIAJO SAC",
    position: "La Empresa",
    tel: "(511) 623-4526",
    email: "rmendoza@diajosac.com",
  },
  {
    img: "https://res.cloudinary.com/diajosac/image/upload/v1741193748/assets/team-images/wa97c7com90a01ylmjfi.webp",
    name: "Jimena Mercado Neumann",
    position: "Gerente de Ventas",
    email: "jmercado@diajosac.com",
    tel: "987-246-440",
  },
];

const ContactList: React.FC = () => {
  return (
    <div className={styles.container}>
      {teamMembers.map((member, index) => (
        <ContactCard
          key={index}
          img={member.img}
          name={member.name}
          position={member.position}
          email={member.email}
          tel={member.tel}
        />
      ))}
    </div>
  );
};

export default ContactList;
