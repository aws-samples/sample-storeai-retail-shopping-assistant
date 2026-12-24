"use client";
import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";
import type { Customer } from "@/lib/types";
import * as api from "@/lib/api";

interface AuthState {
  sessionId: string | null;
  customer: Customer | null;
  setCustomer: (c: Customer | null) => void;
  cartCount: number;
  tryonCount: number;
  refreshCounts: () => void;
  selectCustomer: (phone?: string, customerId?: string) => Promise<void>;
  clearCustomer: () => void;
}

const AuthContext = createContext<AuthState>({
  sessionId: null, customer: null, setCustomer: () => {},
  cartCount: 0, tryonCount: 0, refreshCounts: () => {},
  selectCustomer: async () => {}, clearCustomer: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [customer, setCustomerRaw] = useState<Customer | null>(null);

  // Keep the operator-selected customer only for this browser tab.
  const setCustomer = useCallback((c: Customer | null) => {
    setCustomerRaw(c);
    if (typeof window !== "undefined") {
      if (c?.customer_id) sessionStorage.setItem("storeai_cid", c.customer_id);
      else sessionStorage.removeItem("storeai_cid");
    }
  }, []);

  // Restore this tab's selected customer and fetch a fresh profile.
  useEffect(() => {
    const cid = sessionStorage.getItem("storeai_cid");
    if (!cid) return;
    api.selectCustomer({ customer_id: cid }).then((c) => {
      if (c?.customer_id) setCustomerRaw(c);
      else sessionStorage.removeItem("storeai_cid");
    }).catch(() => sessionStorage.removeItem("storeai_cid"));
  }, []);
  const [cartCount, setCartCount] = useState(0);
  const [tryonCount, setTryonCount] = useState(0);

  const refreshCounts = useCallback(() => {
    if (!customer) { setCartCount(0); setTryonCount(0); return; }
    api.getCart(customer.customer_id).then((r) => setCartCount((r.items || []).length)).catch(() => {});
    api.getTryOnRoom(customer.customer_id).then((r) => setTryonCount((r.items || []).length)).catch(() => {});
  }, [customer]);

  // Refresh counts when customer changes
  useEffect(() => { refreshCounts(); }, [refreshCounts]);

  const selectCustomer = useCallback(async (phone?: string, customerId?: string) => {
    const res = await api.selectCustomer({ phone, customer_id: customerId });
    if (res?.customer_id) {
      setCustomer(res);
    } else if (res?.customer) {
      setSessionId(res.session_id);
      setCustomer(res.customer);
    }
  }, []);

  const clearCustomer = useCallback(() => {
    if (sessionId) api.clearCustomerSession(sessionId).catch(() => {});
    setSessionId(null);
    setCustomerRaw(null);
    if (typeof window !== "undefined") sessionStorage.removeItem("storeai_cid");
  }, [sessionId]);

  return (
    <AuthContext.Provider value={{ sessionId, customer, setCustomer, cartCount, tryonCount, refreshCounts, selectCustomer, clearCustomer }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
