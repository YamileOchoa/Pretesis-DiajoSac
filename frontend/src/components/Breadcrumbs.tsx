import React from "react";
import Link from "next/link";
import { Home, ChevronRight } from "lucide-react";
import styles from "./breadcrumbs.module.css";

interface BreadcrumbItem {
  label: string;
  href: string;
  current?: boolean;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items }) => {
  return (
    <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
      <div className={styles.container}>
        <ol className={styles.breadcrumbList}>
          <li className={styles.breadcrumbItem}>
            <Link href="/" className={styles.breadcrumbLink}>
              <Home size={16} />
              <span className="sr-only">Inicio</span>
            </Link>
          </li>

          {items.map((item, index) => (
            <li key={index} className={styles.breadcrumbItem}>
              <ChevronRight className={styles.chevronIcon} size={16} />

              {item.current ? (
                <span className={styles.breadcrumbCurrent} aria-current="page">
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className={styles.breadcrumbLink}>
                  {item.label}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
};

export default Breadcrumbs;
