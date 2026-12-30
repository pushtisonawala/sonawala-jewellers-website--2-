import type { Config } from "tailwindcss";
import forms from "@tailwindcss/forms";

// Tokens come from the Banarasi Alankar design system. Short names are used in
// markup; the design-system name is noted where it differs.
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#004149", soft: "#0E5A64" }, // primary, primary-container
        mist: "#D1F8FF", // on-primary-container
        accent: { DEFAULT: "#D49B35", ink: "#281900" }, // accent, on-accent
        gold: "#7F5700", // secondary
        amber: "#FCBF55", // secondary-container
        success: "#1B6B46",
        warning: "#9A5B00",
        danger: { DEFAULT: "#BA1A1A", soft: "#FFDAD6", ink: "#410002" },
        surface: "#F7FAFA",
        bright: "#FFFFFF", // surface-container-lowest
        low: "#F1F4F4", // surface-container-low
        tint: "#DBE4E6", // surface-variant
        ink: "#181C1D", // on-surface
        muted: "#3F484A", // on-surface-variant
        line: "#BFC8CA", // outline-variant
        outline: "#6F797A",
      },
      borderRadius: { sm: "6px", DEFAULT: "10px", md: "12px", lg: "16px", xl: "24px" },
      fontFamily: {
        // Lining figures: the default old-style ones make "22K" and prices look uneven.
        serif: ['"Cormorant Garamond", Georgia, serif', { fontFeatureSettings: '"lnum" 1' }],
        sans: ["Lato", "system-ui", "sans-serif"],
        mono: ['"Spline Sans Mono"', "ui-monospace", "monospace"],
      },
      fontSize: {
        "display-lg": ["52px", { lineHeight: "58px", letterSpacing: "-0.5px", fontWeight: "600" }],
        "display-sm": ["32px", { lineHeight: "38px", letterSpacing: "-0.25px", fontWeight: "600" }],
        "headline-lg": ["36px", { lineHeight: "42px", letterSpacing: "-0.25px", fontWeight: "600" }],
        "headline-md": ["26px", { lineHeight: "32px", fontWeight: "600" }],
        "title-lg": ["18px", { lineHeight: "24px", fontWeight: "700" }],
        "title-md": ["15px", { lineHeight: "20px", letterSpacing: "0.1px", fontWeight: "700" }],
        "body-lg": ["16px", { lineHeight: "24px", letterSpacing: "0.1px", fontWeight: "400" }],
        "body-md": ["14px", { lineHeight: "20px", letterSpacing: "0.15px", fontWeight: "400" }],
        "label-lg": ["14px", { lineHeight: "18px", letterSpacing: "0.25px", fontWeight: "700" }],
        "label-md": ["12px", { lineHeight: "16px", letterSpacing: "0.3px", fontWeight: "700" }],
        "label-sm": ["12px", { lineHeight: "14px", letterSpacing: "0.4px", fontWeight: "700" }],
        "mono-md": ["13px", { lineHeight: "18px", fontWeight: "500" }],
        "mono-sm": ["12px", { lineHeight: "16px", letterSpacing: "0.2px", fontWeight: "500" }],
      },
      transitionDuration: { DEFAULT: "120ms", enter: "220ms" },
      transitionTimingFunction: { DEFAULT: "ease-out", enter: "cubic-bezier(0.2, 0, 0, 1)" },
    },
  },
  plugins: [forms],
} satisfies Config;
