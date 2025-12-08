import React, { createContext, useState, useContext, useMemo } from 'react';
import { Appearance } from 'react-native';

// 1. Definicioni i Context-it
const ThemeContext = createContext();

// Definicioni i Paletave të Ngjyrave
export const THEMES = {
  light: {
    background: '#F2F4F7', // Sfond i përgjithshëm i hapur
    cardBackground: '#FFFFFF', // Sfond i kartave
    text: '#101828', // Teksti kryesor (Dark)
    secondaryText: '#667085', // Tekst sekondar/Placeholder
    primary: '#7F56D9', // Vjollcë kryesore
    danger: '#B42318', // Kuq për shpenzime
    borderColor: '#EAECF0',
    shadowColor: '#000000',
    categoryColors: {
      Food: '#2ECC71',        // Jeshile
      Transport: '#3498DB',   // Blu e ndezur
      Entertainment: '#9B59B6', // Vjollcë
      Shopping: '#E67E22',    // Portokalli
      Bills: '#C0392B',       // Kuq
      Drinks: '#17A2B8',       // Pije (Cyan)
      'Të ndryshme': '#7F8C8D', // Gri
    },
  },
  dark: {
    background: '#121212', // Sfond i përgjithshëm i errët
    cardBackground: '#1E1E1E', // Sfond i kartave
    text: '#FFFFFF', // Teksti kryesor (White)
    secondaryText: '#B0B0B0', // Tekst sekondar/Placeholder
    primary: '#BB86FC', // Vjollcë kryesore (Dark Mode version)
    danger: '#CF6679', // Kuq për shpenzime (Dark Mode version)
    borderColor: '#303030',
    shadowColor: '#FFFFFF',
    categoryColors: {
      Food: '#27AE60',
      Transport: '#2980B9',
      Entertainment: '#8E44AD',
      Shopping: '#D35400',
      Bills: '#943126',
      Drinks: '#00BCD4',       // Pije (Brighter Cyan)
      'Të ndryshme': '#566573',
    },
  },
};

// 2. Komponenti Provider
export const ThemeProvider = ({ children }) => {
  const colorScheme = Appearance.getColorScheme();
  const [themeMode, setThemeMode] = useState(colorScheme === 'dark' ? 'dark' : 'light');

  const toggleTheme = () => {
    setThemeMode(prevMode => (prevMode === 'light' ? 'dark' : 'light'));
  };

  const theme = useMemo(() => {
    return {
      mode: themeMode,
      colors: THEMES[themeMode],
      toggleTheme: toggleTheme,
    };
  }, [themeMode]);

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
};

// 3. Custom Hook për Theme
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme duhet të përdoret brenda një ThemeProvider');
  }
  return context;
};