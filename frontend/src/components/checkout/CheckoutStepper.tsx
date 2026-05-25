"use client";

import { CheckCircle2 } from "lucide-react";
import styles from "@/app/(public)/carrito/checkout.module.css";

type Step = 1 | 2 | 3 | 4;

interface Props {
  step: Step;
}

const stepLabels: Record<Step, string> = {
  1: "Carrito",
  2: "Datos",
  3: "Pago",
  4: "Confirmación",
};

const progressWidths: Record<Step, string> = {
  1: "0%",
  2: "33.3%",
  3: "66.6%",
  4: "100%",
};

export default function CheckoutStepper({ step }: Props) {
  return (
    <div className={styles.stepsWrapper}>
      <div className={styles.stepsList}>
        <div
          className={styles.stepProgressLine}
          style={{ width: progressWidths[step] }}
        />

        {([1, 2, 3, 4] as Step[]).map((s) => (
          <div
            key={s}
            className={`${styles.stepItem} ${
              step === s
                ? styles.active
                : step > s
                ? styles.completed
                : ""
            }`}
          >
            <div className={styles.stepCircle}>
              {step > s ? <CheckCircle2 size={18} /> : s}
            </div>

            <span className={styles.stepLabel}>
              {stepLabels[s]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}