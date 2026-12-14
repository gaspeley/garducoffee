"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Pencil } from "lucide-react";
import { useAuthRole } from "./AuthRoleProvider";

interface EditTriggerButtonProps {
  label: string;
  onClick: () => void;
  /** Optional pill label next to Pencil icon on larger blocks (Hero / Banner / Footer) */
  pillText?: string;
  className?: string;
}

/**
 * Top-Right Corner Frosted Dark Glass Edit Button (Instagram "Edit Post" Style)
 * Automatically unmounts when customer is browsing or when Admin activates "Preview as Customer".
 */
export function EditTriggerButton({
  label,
  onClick,
  pillText,
  className = "right-2.5 top-2.5",
}: EditTriggerButtonProps) {
  const { canEdit } = useAuthRole();
  const shouldReduceMotion = useReducedMotion();

  if (!canEdit) return null;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onClick();
  };

  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      onClick={handleClick}
      className={`absolute z-20 inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-content-light/25 bg-black/65 text-content-light backdrop-blur-md transition-colors hover:border-brand-accent hover:bg-brand-accent ${
        pillText
          ? "max-w-[calc(100%-1rem)] px-3 py-1.5 text-[11px] font-medium"
          : "p-2"
      } ${className}`}
    >
      <Pencil className="h-3.5 w-3.5 shrink-0" />
      {pillText && <span>{pillText}</span>}
    </motion.button>
  );
}
