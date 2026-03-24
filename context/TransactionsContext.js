import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState } from "react";

const TransactionsContext = createContext();

const STORAGE_KEY = "@crypto_transactions";

export function TransactionsProvider({ children }) {
  const [transactions, setTransactionsState] = useState([]);

  // Load from storage on mount
  useEffect(() => {
    const loadTransactions = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          setTransactionsState(JSON.parse(stored));
        }
      } catch (err) {
        console.warn("Failed to load transactions:", err);
      }
    };
    loadTransactions();
  }, []);

  // Persist to storage whenever transactions change
  const setTransactions = (valueOrFn) => {
    setTransactionsState((prev) => {
      const next = typeof valueOrFn === "function" ? valueOrFn(prev) : valueOrFn;
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch((err) =>
        console.warn("Failed to save transactions:", err)
      );
      return next;
    });
  };

  return (
    <TransactionsContext.Provider value={{ transactions, setTransactions }}>
      {children}
    </TransactionsContext.Provider>
  );
}

export const useTransactions = () => useContext(TransactionsContext);
