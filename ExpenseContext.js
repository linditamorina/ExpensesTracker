import React, { createContext, useState, useContext } from 'react';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

const ExpenseContext = createContext();

const initialExpenses = [
    { id: uuidv4(), title: 'Qera e Mujore', amount: 300, category: 'Bills' },
    { id: uuidv4(), title: 'Kafe', amount: 2.50, category: 'Drinks' },
    { id: uuidv4(), title: 'Pizza', amount: 10.00, category: 'Food' },
    { id: uuidv4(), title: 'Karburant', amount: 25.00, category: 'Transport' },
];

export const ExpenseProvider = ({ children }) => {
  const [expenses, setExpenses] = useState(initialExpenses);

  const addExpense = (expense) => {
    const newExpense = {
      ...expense,
      id: uuidv4(),
      amount: parseFloat(expense.amount),
    };
    setExpenses(prevExpenses => [newExpense, ...prevExpenses]);
  };

  const deleteExpense = (id) => {
    setExpenses(prevExpenses => prevExpenses.filter(expense => expense.id !== id));
  };

  const updateExpense = (id, updatedData) => {
    setExpenses(prevExpenses => 
      prevExpenses.map(expense => 
        expense.id === id ? { ...expense, ...updatedData, amount: parseFloat(updatedData.amount) } : expense
      )
    );
  };

  return (
    <ExpenseContext.Provider value={{ expenses, addExpense, deleteExpense, updateExpense }}>
      {children}
    </ExpenseContext.Provider>
  );
};

export const useExpenses = () => useContext(ExpenseContext);