"use client";

import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import type { ReactNode } from "react";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#1f5eff"
    },
    secondary: {
      main: "#ff8c42"
    },
    background: {
      default: "#f4f7fb",
      paper: "#ffffff"
    },
    text: {
      primary: "#10213a",
      secondary: "#51617d"
    }
  },
  shape: {
    borderRadius: 18
  },
  typography: {
    fontFamily: '"Avenir Next", "Trebuchet MS", "Segoe UI", sans-serif',
    h1: {
      fontFamily: '"Georgia", "Times New Roman", serif',
      fontWeight: 700
    },
    h2: {
      fontFamily: '"Georgia", "Times New Roman", serif',
      fontWeight: 700
    },
    h3: {
      fontFamily: '"Georgia", "Times New Roman", serif',
      fontWeight: 700
    }
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          border: "1px solid rgba(16, 33, 58, 0.08)",
          boxShadow: "0 18px 45px rgba(16, 33, 58, 0.08)"
        }
      }
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 700
        }
      }
    }
  }
});

export default function ThemeRegistry({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
