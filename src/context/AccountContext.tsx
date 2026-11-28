import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export interface ShippingAddress {
  recipientName: string;
  phone: string;
  street: string;
  postalCode: string;
  city: string;
  province: string;
  country: string;
  preferredDelivery: 'shipping' | 'fair';
  preferredFair: string;
  courierNotes: string;
}

export interface AccountPreferences {
  newsletterHatchings: boolean;
  fairReminders: boolean;
  whatsappUpdates: boolean;
}

export interface CustomerOrderItem {
  productId: string;
  name: string;
  scientificName: string;
  variantLabel?: string;
  quantity: number;
  unitPrice: number;
  image: string;
}

export type OrderStatus = 'in_attesa' | 'confermato' | 'in_spedizione' | 'consegnato' | 'annullato';

export interface CustomerOrder {
  id: string;
  code: string;
  createdAt: string;
  status: OrderStatus;
  deliveryMethod: 'shipping' | 'fair';
  fairChoice?: string;
  shippingAddressSummary?: string;
  items: CustomerOrderItem[];
  subtotal: number;
  shippingCost: number;
  total: number;
  depositAmount?: number;
  notes?: string;
}

export interface CustomerAccount {
  id: string;
  email: string;
  passwordDigest: string;
  firstName: string;
  lastName: string;
  phone: string;
  createdAt: string;
  shipping: ShippingAddress;
  preferences: AccountPreferences;
  orders: CustomerOrder[];
}

interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface AccountContextValue {
  currentUser: CustomerAccount | null;
  register: (input: RegisterInput) => ActionResult;
  login: (email: string, password: string) => ActionResult;
  loginDemoAccount: () => void;
  logout: () => void;
  updateProfile: (patch: { firstName: string; lastName: string; email: string; phone: string }) => ActionResult;
  updateShipping: (shipping: ShippingAddress) => void;
  updatePreferences: (prefs: AccountPreferences) => void;
  changePassword: (currentPassword: string, newPassword: string) => ActionResult;
  deleteAccount: () => void;
  recordOrder: (order: Omit<CustomerOrder, 'id' | 'createdAt' | 'status'>) => CustomerOrder;
  cancelOrder: (orderId: string) => void;
}

const ACCOUNTS_KEY = 'castros_exotics_v2_accounts';
const SESSION_KEY = 'castros_exotics_v2_session_uid';
const PENDING_GUEST_ORDERS_KEY = 'castros_exotics_v2_guest_orders';

function hashPassword(email: string, password: string): string {
  const normalized = `${email.trim().toLowerCase()}::ce-v2::${password}`;
  let h = 5381;
  for (let i = 0; i < normalized.length; i++) {
    h = (h * 33) ^ normalized.charCodeAt(i);
  }
  return `h_${(h >>> 0).toString(16)}`;
}

function emptyShipping(fullName = '', phone = ''): ShippingAddress {
  return {
    recipientName: fullName,
    phone,
    street: '',
    postalCode: '',
    city: '',
    province: '',
    country: 'Italia',
    preferredDelivery: 'shipping',
    preferredFair: 'Verona Reptiles (04 Ottobre 2026)',
    courierNotes: '',
  };
}

function defaultPrefs(): AccountPreferences {
  return {
    newsletterHatchings: true,
    fairReminders: true,
    whatsappUpdates: true,
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const AccountContext = createContext<AccountContextValue | null>(null);

export const AccountProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [accounts, setAccounts] = useState<CustomerAccount[]>(() =>
    readJson<CustomerAccount[]>(ACCOUNTS_KEY, []),
  );
  const [activeUserId, setActiveUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [guestOrders, setGuestOrders] = useState<CustomerOrder[]>(() =>
    readJson<CustomerOrder[]>(PENDING_GUEST_ORDERS_KEY, []),
  );

  useEffect(() => {
    try {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
      /* ignore */
    }
  }, [accounts]);

  useEffect(() => {
    try {
      if (activeUserId) localStorage.setItem(SESSION_KEY, activeUserId);
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
  }, [activeUserId]);

  useEffect(() => {
    try {
      localStorage.setItem(PENDING_GUEST_ORDERS_KEY, JSON.stringify(guestOrders));
    } catch {
      /* ignore */
    }
  }, [guestOrders]);

  const currentUser = useMemo(
    () => (activeUserId ? accounts.find((a) => a.id === activeUserId) ?? null : null),
    [accounts, activeUserId],
  );

  const register = useCallback(
    (input: RegisterInput): ActionResult => {
      const email = input.email.trim().toLowerCase();
      const firstName = input.firstName.trim();
      const lastName = input.lastName.trim();
      const phone = (input.phone ?? '').trim();

      if (!firstName || !lastName) {
        return { ok: false, error: 'Inserisci nome e cognome.' };
      }
      if (!email || !email.includes('@')) {
        return { ok: false, error: 'Inserisci un indirizzo email valido.' };
      }
      if (input.password.length < 6) {
        return { ok: false, error: 'La password deve contenere almeno 6 caratteri.' };
      }
      if (accounts.some((a) => a.email.toLowerCase() === email)) {
        return { ok: false, error: 'Esiste già un account con questa email. Prova ad accedere.' };
      }

      const fullName = `${firstName} ${lastName}`.trim();
      const freshAccount: CustomerAccount = {
        id: `usr-${Date.now().toString(36)}`,
        email,
        passwordDigest: hashPassword(email, input.password),
        firstName,
        lastName,
        phone,
        createdAt: new Date().toISOString(),
        shipping: emptyShipping(fullName, phone),
        preferences: defaultPrefs(),
        orders: [...guestOrders],
      };

      setAccounts((prev) => [...prev, freshAccount]);
      setActiveUserId(freshAccount.id);
      if (guestOrders.length > 0) setGuestOrders([]);
      return { ok: true };
    },
    [accounts, guestOrders],
  );

  const login = useCallback(
    (rawEmail: string, password: string): ActionResult => {
      const email = rawEmail.trim().toLowerCase();
      const found = accounts.find((a) => a.email.toLowerCase() === email);
      if (!found) {
        return { ok: false, error: 'Nessun account trovato con questa email.' };
      }
      if (found.passwordDigest !== hashPassword(email, password)) {
        return { ok: false, error: 'Password non corretta. Riprova.' };
      }
      setActiveUserId(found.id);
      return { ok: true };
    },
    [accounts],
  );

  const loginDemoAccount = useCallback(() => {
    const demoEmail = 'cliente@castrosexotics.demo';
    const existing = accounts.find((a) => a.email === demoEmail);
    if (existing) {
      setActiveUserId(existing.id);
      return;
    }
    const demoAccount: CustomerAccount = {
      id: 'usr-demo-ce',
      email: demoEmail,
      passwordDigest: hashPassword(demoEmail, 'demo1234'),
      firstName: 'Luca',
      lastName: 'Rossi',
      phone: '+39 333 456 7890',
      createdAt: new Date().toISOString(),
      shipping: {
        recipientName: 'Luca Rossi',
        phone: '+39 333 456 7890',
        street: 'Via Emilia Centro 42',
        postalCode: '41121',
        city: 'Modena',
        province: 'MO',
        country: 'Italia',
        preferredDelivery: 'shipping',
        preferredFair: 'Verona Reptiles (04 Ottobre 2026)',
        courierNotes: 'Citofono Rossi · Consegnare preferibilmente al mattino',
      },
      preferences: defaultPrefs(),
      orders: [
        ...guestOrders,
        {
          id: 'ord-demo-1',
          code: 'CE-2026-4108',
          createdAt: new Date(Date.now() - 86400000 * 6).toISOString(),
          status: 'confermato',
          deliveryMethod: 'shipping',
          shippingAddressSummary: 'Via Emilia Centro 42, 41121 Modena (MO)',
          items: [
            {
              productId: 'grammostola-pulchripes-3fh',
              name: 'Grammostola pulchripes 3fh',
              scientificName: 'Grammostola pulchripes',
              quantity: 1,
              unitPrice: 20,
              image: '/assets/products/grammostola.jpg',
            },
            {
              productId: 'substrato-aracnidi-1kg',
              name: 'Substrato Professionale per Aracnidi (1 kg)',
              scientificName: "Castro's Professional Blend",
              quantity: 1,
              unitPrice: 8,
              image: '/assets/products/sub-aracnidi.png',
            },
          ],
          subtotal: 28,
          shippingCost: 15,
          total: 43,
          notes: 'Box termico con heatpack incluso',
        },
      ],
    };
    setAccounts((prev) => [...prev, demoAccount]);
    setActiveUserId(demoAccount.id);
    if (guestOrders.length > 0) setGuestOrders([]);
  }, [accounts, guestOrders]);

  const logout = useCallback(() => {
    setActiveUserId(null);
  }, []);

  const updateProfile = useCallback(
    (patch: { firstName: string; lastName: string; email: string; phone: string }): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Non autenticato.' };
      const nextEmail = patch.email.trim().toLowerCase();
      if (!patch.firstName.trim() || !patch.lastName.trim()) {
        return { ok: false, error: 'Nome e cognome sono obbligatori.' };
      }
      if (!nextEmail || !nextEmail.includes('@')) {
        return { ok: false, error: 'Inserisci un indirizzo email valido.' };
      }
      if (
        nextEmail !== currentUser.email.toLowerCase() &&
        accounts.some((a) => a.id !== currentUser.id && a.email.toLowerCase() === nextEmail)
      ) {
        return { ok: false, error: 'Questa email è già usata da un altro account.' };
      }

      setAccounts((prev) =>
        prev.map((a) =>
          a.id === currentUser.id
            ? {
                ...a,
                firstName: patch.firstName.trim(),
                lastName: patch.lastName.trim(),
                email: nextEmail,
                phone: patch.phone.trim(),
              }
            : a,
        ),
      );
      return { ok: true };
    },
    [accounts, currentUser],
  );

  const updateShipping = useCallback(
    (shipping: ShippingAddress) => {
      if (!currentUser) return;
      setAccounts((prev) =>
        prev.map((a) => (a.id === currentUser.id ? { ...a, shipping } : a)),
      );
    },
    [currentUser],
  );

  const updatePreferences = useCallback(
    (preferences: AccountPreferences) => {
      if (!currentUser) return;
      setAccounts((prev) =>
        prev.map((a) => (a.id === currentUser.id ? { ...a, preferences } : a)),
      );
    },
    [currentUser],
  );

  const changePassword = useCallback(
    (currentPassword: string, newPassword: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Non autenticato.' };
      if (currentUser.passwordDigest !== hashPassword(currentUser.email, currentPassword)) {
        return { ok: false, error: 'La password attuale non è corretta.' };
      }
      if (newPassword.length < 6) {
        return { ok: false, error: 'La nuova password deve avere almeno 6 caratteri.' };
      }
      const nextDigest = hashPassword(currentUser.email, newPassword);
      setAccounts((prev) =>
        prev.map((a) => (a.id === currentUser.id ? { ...a, passwordDigest: nextDigest } : a)),
      );
      return { ok: true };
    },
    [currentUser],
  );

  const deleteAccount = useCallback(() => {
    if (!currentUser) return;
    setAccounts((prev) => prev.filter((a) => a.id !== currentUser.id));
    setActiveUserId(null);
  }, [currentUser]);

  const recordOrder = useCallback(
    (orderData: Omit<CustomerOrder, 'id' | 'createdAt' | 'status'>): CustomerOrder => {
      const fresh: CustomerOrder = {
        ...orderData,
        id: `ord-${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
        status: 'in_attesa',
      };
      if (currentUser) {
        setAccounts((prev) =>
          prev.map((a) =>
            a.id === currentUser.id ? { ...a, orders: [fresh, ...a.orders] } : a,
          ),
        );
      } else {
        setGuestOrders((prev) => [fresh, ...prev]);
      }
      return fresh;
    },
    [currentUser],
  );

  const cancelOrder = useCallback(
    (orderId: string) => {
      if (!currentUser) return;
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === currentUser.id
            ? {
                ...a,
                orders: a.orders.map((o) =>
                  o.id === orderId && o.status === 'in_attesa' ? { ...o, status: 'annullato' } : o,
                ),
              }
            : a,
        ),
      );
    },
    [currentUser],
  );

  const value = useMemo<AccountContextValue>(
    () => ({
      currentUser,
      register,
      login,
      loginDemoAccount,
      logout,
      updateProfile,
      updateShipping,
      updatePreferences,
      changePassword,
      deleteAccount,
      recordOrder,
      cancelOrder,
    }),
    [
      currentUser,
      register,
      login,
      loginDemoAccount,
      logout,
      updateProfile,
      updateShipping,
      updatePreferences,
      changePassword,
      deleteAccount,
      recordOrder,
      cancelOrder,
    ],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
};

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) {
    throw new Error('useAccount must be used inside AccountProvider');
  }
  return ctx;
}
