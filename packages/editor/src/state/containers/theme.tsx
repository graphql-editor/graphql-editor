import { createContainer } from "unstated-next";
import { useState } from "react";
import { defaultEditorTheme, EditorTheme } from "@/gshared/theme/MainTheme";
const useThemeContainer = createContainer(
  (theme: EditorTheme = defaultEditorTheme("dark")) => {
    const [currentTheme, setCurrentTheme] = useState(theme);
    return {
      theme: currentTheme,
      setTheme: setCurrentTheme,
    };
  }
);

export const useTheme = useThemeContainer.useContainer;
export const ThemeProvider = useThemeContainer.Provider;
