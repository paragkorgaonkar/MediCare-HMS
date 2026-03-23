const primary = "#0D6EFD";
const primaryDark = "#0A58CA";
const primaryLight = "#EBF2FF";
const success = "#198754";
const warning = "#FFC107";
const danger = "#DC3545";
const info = "#0DCAF0";
const muted = "#6C757D";

export const Colors = {
  primary,
  primaryDark,
  primaryLight,
  success,
  warning,
  danger,
  info,
  muted,

  light: {
    text: "#0D1117",
    textSecondary: "#6C757D",
    textTertiary: "#ADB5BD",
    background: "#FFFFFF",
    backgroundSecondary: "#F8F9FA",
    backgroundTertiary: "#E9ECEF",
    card: "#FFFFFF",
    border: "#DEE2E6",
    borderLight: "#F0F0F0",
    tint: primary,
    tabIconDefault: "#ADB5BD",
    tabIconSelected: primary,
    shadow: "rgba(0,0,0,0.08)",
  },

  dark: {
    text: "#F8F9FA",
    textSecondary: "#ADB5BD",
    textTertiary: "#6C757D",
    background: "#0D1117",
    backgroundSecondary: "#161B22",
    backgroundTertiary: "#21262D",
    card: "#161B22",
    border: "#30363D",
    borderLight: "#21262D",
    tint: "#4D9BFF",
    tabIconDefault: "#6C757D",
    tabIconSelected: "#4D9BFF",
    shadow: "rgba(0,0,0,0.3)",
  },

  status: {
    pending: { bg: "#FFF3CD", text: "#856404", border: "#FFECB5" },
    confirmed: { bg: "#D1E7DD", text: "#0F5132", border: "#A3CFBB" },
    cancelled: { bg: "#F8D7DA", text: "#842029", border: "#F1AEB5" },
    completed: { bg: "#D1ECF1", text: "#0C525E", border: "#A6D8E0" },
  },
};

export default Colors;
