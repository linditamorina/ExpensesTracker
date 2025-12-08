import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { ExpenseProvider } from './ExpenseContext';
import { ThemeProvider } from './ThemeContext';
import ExpensesScreen from './ExpensesScreen';
import { GestureHandlerRootView } from 'react-native-gesture-handler'; 

export default function App() {
  return (
    // Mbështjellësi kryesor për Swipeable
    <GestureHandlerRootView style={{ flex: 1 }}> 
      <ThemeProvider> 
        <ExpenseProvider>
          {/* Status Bar ndërron ngjyrën automatikisht me temën */}
          <StatusBar style="auto" /> 
          <ExpensesScreen />
        </ExpenseProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}