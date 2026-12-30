import type { Config } from "tailwindcss";
import forms from "@tailwindcss/forms";

// Storefront: white ground, deep teal for actions, gulabi pink (the colour of
// Varanasi's own pink meenakari enamel) for small highlights. Gold is left to the jewellery.
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#004149", soft: "#0E5A64" }, // primary, primary-container
        mist: "#D1F8FF", // on-primary-container
        gulabi: { DEFAULT: "#B8285E", soft: "#F8EEEC" }, // sale notes and counts; soft is the photo ground
        accent: { DEFAULT: "#D49B35", ink: "#281900" }, // accent, on-accent
        gold: "#7F5700", // secondary
        amber: "#FCBF55", // secondary-container
        success: "#1B6B46",
        warning: "#9A5B00",
        danger: { DEFAULT: "#BA1A1A", soft: "#FFDAD6", ink: "#410002" },
        surface: "#FAF9F8",
        bright: "#FFFFFF", // surface-container-lowest
        low: "#F6F4F3", // surface-container-low
        tint: "#E6EFEF", // surface-variant
        ink: "#181C1D", // on-surface
        muted: "#5B6163", // on-surface-variant
        line: "#E4E0DE", // outline-variant
        outline: "#6F797A",
      },
      borderRadius: { sm: "4px", DEFAULT: "6px", md: "8px", lg: "12px", xl: "20px" },
      // One family, drawn in Mumbai by Ek Type. Headings use its wider cut.
      fontFamily: {
        sans: ['"Anek Latin Variable"', "system-ui", "sans-serif"],
        display: ['"Anek Latin Variable", system-ui, sans-serif', { fontVariationSettings: '"wdth" 112' }],
      },
      fontSize: {
        "display-lg": ["60px", { lineHeight: "62px", letterSpacing: "-1.2px", fontWeight: "500" }],
        "display-sm": ["36px", { lineHeight: "39px", letterSpacing: "-0.6px", fontWeight: "500" }],
        "headline-lg": ["34px", { lineHeight: "40px", letterSpacing: "-0.5px", fontWeight: "500" }],
        "headline-md": ["25px", { lineHeight: "30px", letterSpacing: "-0.3px", fontWeight: "500" }],
        "title-lg": ["19px", { lineHeight: "24px", fontWeight: "600" }],
        "title-md": ["16px", { lineHeight: "21px", fontWeight: "500" }],
        "body-lg": ["18px", { lineHeight: "27px", fontWeight: "400" }],
        "body-md": ["15px", { lineHeight: "22px", fontWeight: "400" }],
        "label-lg": ["16px", { lineHeight: "20px", fontWeight: "550" }],
        "label-md": ["14px", { lineHeight: "18px", fontWeight: "550" }],
        "label-sm": ["13px", { lineHeight: "16px", fontWeight: "500" }],
        "num-md": ["15px", { lineHeight: "20px", fontWeight: "500" }],
        "num-sm": ["13px", { lineHeight: "17px", fontWeight: "400" }],
      },
      transitionDuration: { DEFAULT: "120ms", enter: "220ms" },
      transitionTimingFunction: { DEFAULT: "ease-out", enter: "cubic-bezier(0.2, 0, 0, 1)" },
    },
  },
  plugins: [forms],
} satisfies Config;
