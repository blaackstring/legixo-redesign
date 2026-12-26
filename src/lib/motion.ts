import type { Transition, Variants } from 'framer-motion';

/* ==========================================================================
   Legixo Motion System — Operate Mode (Calm, Fast, Authoritative)
   ========================================================================== */

export const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_IN_OUT_SMOOTH: [number, number, number, number] = [0.4, 0, 0.2, 1];

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.8,
};

export const SPRING_DRAWER: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 38,
  mass: 0.9,
};

export const TRANSITION_FAST: Transition = {
  duration: 0.14,
  ease: EASE_OUT_EXPO,
};

export const TRANSITION_BASE: Transition = {
  duration: 0.2,
  ease: EASE_OUT_EXPO,
};

export const TRANSITION_DRAWER: Transition = {
  duration: 0.3,
  ease: EASE_OUT_EXPO,
};

export const pageTransitionVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.11, ease: EASE_IN_OUT_SMOOTH },
  },
};

export const drawerBackdropVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.18, ease: EASE_IN_OUT_SMOOTH } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: EASE_IN_OUT_SMOOTH } },
};

export const drawerPanelVariants: Variants = {
  initial: { x: '100%' },
  animate: { x: 0, transition: TRANSITION_DRAWER },
  exit: { x: '100%', transition: { duration: 0.2, ease: EASE_IN_OUT_SMOOTH } },
};

export const drawerLeftPanelVariants: Variants = {
  initial: { x: '-100%' },
  animate: { x: 0, transition: TRANSITION_DRAWER },
  exit: { x: '-100%', transition: { duration: 0.2, ease: EASE_IN_OUT_SMOOTH } },
};

export const modalVariants: Variants = {
  initial: { opacity: 0, scale: 0.97, y: 8 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.18, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    y: 4,
    transition: { duration: 0.12, ease: EASE_IN_OUT_SMOOTH },
  },
};

export const popoverVariants: Variants = {
  initial: { opacity: 0, scale: 0.97, y: -4 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.14, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: -4,
    transition: { duration: 0.1, ease: EASE_IN_OUT_SMOOTH },
  },
};

export const accordionVariants: Variants = {
  initial: { opacity: 0, height: 0 },
  animate: {
    opacity: 1,
    height: 'auto',
    transition: { duration: 0.22, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    height: 0,
    transition: { duration: 0.16, ease: EASE_IN_OUT_SMOOTH },
  },
};

export const listContainerVariants: Variants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { staggerChildren: 0.03, delayChildren: 0.02 },
  },
};

export const listItemVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: EASE_OUT_EXPO },
  },
};

export const toastVariants: Variants = {
  initial: { opacity: 0, y: 12, scale: 0.96 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: SPRING_SNAPPY,
  },
  exit: {
    opacity: 0,
    x: 24,
    scale: 0.96,
    transition: { duration: 0.14, ease: EASE_IN_OUT_SMOOTH },
  },
};
