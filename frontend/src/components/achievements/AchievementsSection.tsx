import React from "react";
import { Clock, Lightbulb, Package } from "lucide-react";
import styles from "./achievements-section.module.css";

interface Achievement {
  icon: React.ReactNode;
  title: string;
  description: string;
}

interface AchievementsSectionProps {
  achievements?: { icon: string; title: string; description: string }[];
}

const iconMap: Record<string, React.ReactNode> = {
  clock: <Clock size={32} />,
  lightbulb: <Lightbulb size={32} />,
  package: <Package size={32} />,
};

const defaultAchievements = [
  {
    icon: "clock",
    title: "18 Años de Experiencia",
    description: "Sirviendo al sector industrial peruano con excelencia y dedicación.",
  },
  {
    icon: "lightbulb",
    title: "Adaptación e Innovación",
    description: "Expansión exitosa durante la pandemia, incluyendo productos de protección sanitaria.",
  },
  {
    icon: "package",
    title: "Soluciones Integrales",
    description: "Portafolio completo de productos de seguridad industrial y salud ocupacional.",
  },
];

const AchievementsSection: React.FC<AchievementsSectionProps> = ({ achievements = defaultAchievements }) => {
  return (
    <div className={styles.achievementsContainer}>
      {achievements.map((achievement, index) => (
        <div key={index} className={styles.achievementItem}>
          <div className={styles.iconWrapper}>
            <div className={styles.icon}>{iconMap[achievement.icon] || <Package size={32} />}</div>
          </div>
          <h3 className={styles.title}>{achievement.title}</h3>
          <p className={styles.description}>{achievement.description}</p>
        </div>
      ))}
    </div>
  );
};

export default AchievementsSection;
