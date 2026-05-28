"use client";

import React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

interface ButtonProps {
  tag?: "a" | "button";
  href?: string;
  target?: string;
  variant?: "normal" | "outline" | "ghost";
  color?: "primary" | "danger" | "neutral";
  size?: "sm" | "md" | "lg";
  type?: "button" | "submit" | "reset";
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  children?: React.ReactNode;
  onClick?: () => void;
}

const Button: React.FC<ButtonProps> = ({
  tag = "button",
  href,
  target,
  variant = "normal",
  color = "primary",
  size = "md",
  type = "button",
  icon,
  iconPosition = "left",
  fullWidth = false,
  loading = false,
  disabled = false,
  className = "",
  children,
  onClick,
}) => {
  const baseStyles =
    "relative inline-flex items-center justify-center font-semibold transition-all duration-300 outline-none overflow-hidden z-1 rounded-lg";

  const sizeStyles = {
    sm: "h-8 px-3 text-sm gap-1.5",
    md: "h-10 px-5 text-base gap-2",
    lg: "h-12 px-6 text-lg gap-2.5",
  };

  const variantStyles = {
    normal: {
      primary:
        "bg-[var(--primary-color-500)] hover:bg-[var(--primary-color-600)] active:bg-[var(--primary-color-700)] text-white shadow-[0_0_0_0_rgba(1,176,81,0.25)] hover:shadow-[0_0_20px_10px_rgba(1,176,81,0.25)]",
      danger:
        "bg-[var(--danger-color-500)] hover:bg-[var(--danger-color-600)] active:bg-[var(--danger-color-700)] text-white",
      neutral: "bg-slate-500 hover:bg-slate-600 active:bg-slate-700 text-white",
    },
    outline: {
      primary:
        "border-2 border-[var(--primary-color-500)] text-[var(--primary-color-500)] hover:bg-[var(--primary-color-500)]/10",
      danger:
        "border-2 border-[var(--danger-color-500)] text-[var(--danger-color-500)] hover:bg-[var(--danger-color-500)]/10",
      neutral:
        "border-2 border-slate-500 text-slate-500 hover:bg-slate-500/10",
    },
    ghost: {
      primary:
        "text-[var(--primary-color-500)] hover:bg-[var(--primary-color-500)]/10",
      danger:
        "text-[var(--danger-color-500)] hover:bg-[var(--danger-color-500)]/10",
      neutral: "text-slate-500 hover:bg-slate-500/10",
    },
  };

  const widthStyles = fullWidth ? "w-full flex" : "";
  const disabledStyles =
    disabled || loading ? "opacity-65 pointer-events-none" : "cursor-pointer";

  const combinedClasses = `${baseStyles} ${sizeStyles[size]} ${variantStyles[variant][color]} ${widthStyles} ${disabledStyles} ${className}`;

  const content = (
    <span className="relative flex items-center justify-center gap-2 z-2">
      {loading && <Loader2 className="animate-spin" size={20} />}
      {!loading && icon && iconPosition === "left" && icon}
      {children}
      {!loading && icon && iconPosition === "right" && icon}
    </span>
  );

  if (tag === "a" && href) {
    return (
      <Link href={href} className={combinedClasses} onClick={onClick} target={target}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={combinedClasses}
      disabled={disabled || loading}
      onClick={onClick}
    >
      {content}
    </button>
  );
};

export default Button;
