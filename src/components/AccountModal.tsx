import React, { useEffect, useState } from 'react';
import {
  Check,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type { Product } from '../data/catalog';
import {
  useAccount,
  type CustomerOrder,
  type OrderStatus,
  type ShippingAddress,
} from '../context/AccountContext';
import { useSiteContent } from '../context/SiteContentContext';
import { PriceDisplay } from './PriceDisplay';

export type AccountTab = 'orders' | 'shipping' | 'wishlist' | 'profile';

interface AccountModalProps {
  open: boolean;
  initialTab?: AccountTab;
  wishlistProducts: Product[];
  allProducts: Product[];
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
}

const ORDER_STATUS_META: Record<OrderStatus, { label: string; tone: string }> = {
  in_attesa: { label: 'In Attesa di Conferma', tone: 'amber' },
  confermato: { label: 'Confermato', tone: 'emerald' },
  in_spedizione: { label: 'In Spedizione 24/48h', tone: 'blue' },
  consegnato: { label: 'Consegnato', tone: 'emerald' },
  annullato: { label: 'Annullato', tone: 'muted' },
};

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  initialTab = 'orders',
  wishlistProducts,
  allProducts,
  onClose,
  onAddToCart,
  onOpenProduct,
  onToggleWishlist,
}) => {
  const { content } = useSiteContent();
  const {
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
    cancelOrder,
  } = useAccount();

  const [authMode, setAuthMode] = useState<'register' | 'login'>('login');
  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Auth form fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Editable profile & shipping state when signed in
  const [profFirst, setProfFirst] = useState('');
  const [profLast, setProfLast] = useState('');
  const [profEmail, setProfEmail] = useState('');
  const [profPhone, setProfPhone] = useState('');

  const [shipForm, setShipForm] = useState<ShippingAddress>({
    recipientName: '',
    phone: '',
    street: '',
    postalCode: '',
    city: '',
    province: '',
    country: 'Italia',
    preferredDelivery: 'shipping',
    preferredFair: content.fairs[0] ? `${content.fairs[0].name} (${content.fairs[0].date})` : 'Ritiro in Sede',
    courierNotes: '',
  });

  const [currPwd, setCurrPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setFeedback(null);
      setConfirmDelete(false);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!currentUser) return;
    setProfFirst(currentUser.firstName);
    setProfLast(currentUser.lastName);
    setProfEmail(currentUser.email);
    setProfPhone(currentUser.phone);
    setShipForm(currentUser.shipping);
  }, [currentUser]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const notify = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    if (type === 'ok') {
      window.setTimeout(() => {
        setFeedback((cur) => (cur?.text === text ? null : cur));
      }, 3200);
    }
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingForm) return;
    setIsSubmittingForm(true);
    setFeedback(null);

    try {
      if (authMode === 'register') {
        if (password !== confirmPassword) {
          notify('err', 'Le due password non coincidono.');
          return;
        }
        const res = register({ firstName, lastName, email, password, phone });
        if (!res.ok) {
          notify('err', res.error || 'Errore registrazione.');
          return;
        }
        setPassword('');
        setConfirmPassword('');
        notify('ok', 'Account creato! Benvenuto in Castro’s Exotics.');
        return;
      }

      const res = login(email, password);
      if (!res.ok) {
        notify('err', res.error || 'Credenziali non valide.');
        return;
      }
      setPassword('');
      notify('ok', 'Accesso effettuato!');
    } finally {
      window.setTimeout(() => setIsSubmittingForm(false), 350);
    }
  };

  const handleSaveShipping = (e: React.FormEvent) => {
    e.preventDefault();
    updateShipping(shipForm);
    notify('ok', 'Dati di spedizione salvati: verranno precompilati nel carrello.');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateProfile({
      firstName: profFirst,
      lastName: profLast,
      email: profEmail,
      phone: profPhone,
    });
    if (!res.ok) {
      notify('err', res.error || 'Errore salvataggio profilo.');
      return;
    }
    notify('ok', 'Dati profilo aggiornati correttamente.');
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    const res = changePassword(currPwd, newPwd);
    if (!res.ok) {
      notify('err', res.error || 'Impossibile aggiornare la password.');
      return;
    }
    setCurrPwd('');
    setNewPwd('');
    notify('ok', 'Password aggiornata con successo.');
  };

  const handleReorder = (order: CustomerOrder) => {
    let added = 0;
    for (const item of order.items) {
      const prod = allProducts.find((p) => p.id === item.productId);
      if (prod) {
        onAddToCart(prod);
        added++;
      }
    }
    if (added > 0) {
      notify('ok', `${added} articol${added > 1 ? 'i aggiunti' : 'o aggiunto'} al carrello.`);
    }
  };

  const initials = currentUser
    ? `${currentUser.firstName[0] ?? ''}${currentUser.lastName[0] ?? ''}`.toUpperCase() || 'CE'
    : 'CE';

  return (
    <div className="backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Area Account">
      <div
        className={`modal-panel v2-modal-panel v2-account-modal ${currentUser ? 'is-dashboard' : 'is-auth'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {!currentUser ? (
          /* ================= AUTH VIEW (LOGIN / REGISTER) ================= */
          <div className="v2-auth-shell">
            <div className="v2-account-head">
              <div>
                <span className="eyebrow" style={{ marginBottom: '4px' }}>AREA PERSONALE</span>
                <h2 className="font-display" style={{ margin: 0, fontSize: '1.5rem' }}>
                  {authMode === 'register' ? 'Crea il Tuo Account' : 'Accedi al Tuo Account'}
                </h2>
              </div>
              <button type="button" className="icon-btn v2-modal-icon-btn" onClick={onClose} aria-label="Chiudi area account">
                <X size={18} />
              </button>
            </div>

            <div className="v2-auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'login'}
                className={`v2-auth-tab ${authMode === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setAuthMode('login');
                  setFeedback(null);
                }}
              >
                <User size={14} /> Accedi
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'register'}
                className={`v2-auth-tab ${authMode === 'register' ? 'active' : ''}`}
                onClick={() => {
                  setAuthMode('register');
                  setFeedback(null);
                }}
              >
                <UserPlus size={14} /> Crea Account
              </button>
            </div>

            {feedback && (
              <div className={`v2-acc-alert ${feedback.type}`}>{feedback.text}</div>
            )}

            <form className="v2-acc-form" onSubmit={handleAuthSubmit}>
              {authMode === 'register' && (
                <div className="v2-acc-grid-2">
                  <div className="v2-acc-field">
                    <label htmlFor="acc-first">Nome *</label>
                    <input
                      id="acc-first"
                      required
                      className="field-input v2-input"
                      placeholder="es. Marco"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                  </div>
                  <div className="v2-acc-field">
                    <label htmlFor="acc-last">Cognome *</label>
                    <input
                      id="acc-last"
                      required
                      className="field-input v2-input"
                      placeholder="es. Bianchi"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="v2-acc-field">
                <label htmlFor="acc-email">Email *</label>
                <input
                  id="acc-email"
                  type="email"
                  required
                  className="field-input v2-input"
                  placeholder="nome@email.it"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              {authMode === 'register' && (
                <div className="v2-acc-field">
                  <label htmlFor="acc-phone">WhatsApp / Telefono</label>
                  <input
                    id="acc-phone"
                    className="field-input v2-input"
                    placeholder="+39 333 ..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              )}

              <div className={authMode === 'register' ? 'v2-acc-grid-2' : undefined}>
                <div className="v2-acc-field">
                  <label htmlFor="acc-pwd">Password *</label>
                  <input
                    id="acc-pwd"
                    type="password"
                    required
                    minLength={6}
                    className="field-input v2-input"
                    placeholder="Min. 6 caratteri"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                {authMode === 'register' && (
                  <div className="v2-acc-field">
                    <label htmlFor="acc-pwd2">Conferma Password *</label>
                    <input
                      id="acc-pwd2"
                      type="password"
                      required
                      minLength={6}
                      className="field-input v2-input"
                      placeholder="Ripeti password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmittingForm}
                className="btn btn-primary btn-full v2-btn-rounded"
                style={{ marginTop: '4px', opacity: isSubmittingForm ? 0.65 : 1 }}
              >
                {authMode === 'register' ? (
                  <>
                    <UserPlus size={16} /> Registrati e Accedi
                  </>
                ) : (
                  <>
                    <User size={16} /> Accedi all&apos;Area Personale
                  </>
                )}
              </button>
            </form>

            <div className="v2-auth-perks">
              <div><Package size={13} color="var(--crimson-bright)" /> Storico ordini e prenotazioni fiere</div>
              <div><Truck size={13} color="#10b981" /> Indirizzo di spedizione salvato per checkout rapido</div>
              <div><Heart size={13} color="var(--gold)" /> Lista preferiti sincronizzata ({wishlistProducts.length})</div>
            </div>

            <div className="v2-auth-demo-row">
              <span>Vuoi provare subito la dashboard?</span>
              <button
                type="button"
                className="v2-demo-link-btn"
                onClick={() => {
                  loginDemoAccount();
                  notify('ok', 'Accesso demo effettuato (Luca Rossi).');
                }}
              >
                <Sparkles size={12} /> Entra con Account Demo
              </button>
            </div>
          </div>
        ) : (
          /* ================= LOGGED-IN ACCOUNT DASHBOARD ================= */
          <div className="v2-dashboard-shell">
            <div className="v2-dashboard-topbar">
              <div className="v2-user-summary">
                <div className="v2-user-avatar">{initials}</div>
                <div style={{ minWidth: 0 }}>
                  <div className="v2-user-name">
                    {currentUser.firstName} {currentUser.lastName}
                  </div>
                  <div className="v2-user-email font-mono">{currentUser.email}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm v2-btn-rounded"
                  onClick={() => {
                    logout();
                    setFeedback(null);
                  }}
                >
                  <LogOut size={13} /> Esci
                </button>
                <button type="button" className="icon-btn v2-modal-icon-btn" onClick={onClose} aria-label="Chiudi account">
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Dashboard Tabs */}
            <div className="v2-dash-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'orders'}
                className={`v2-dash-tab ${activeTab === 'orders' ? 'active' : ''}`}
                onClick={() => setActiveTab('orders')}
              >
                <Package size={14} />
                <span>I Miei Ordini</span>
                <span className="v2-dash-badge">{currentUser.orders.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'shipping'}
                className={`v2-dash-tab ${activeTab === 'shipping' ? 'active' : ''}`}
                onClick={() => setActiveTab('shipping')}
              >
                <MapPin size={14} />
                <span>Dati Spedizione</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'wishlist'}
                className={`v2-dash-tab ${activeTab === 'wishlist' ? 'active' : ''}`}
                onClick={() => setActiveTab('wishlist')}
              >
                <Heart size={14} />
                <span>Preferiti</span>
                <span className="v2-dash-badge">{wishlistProducts.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'profile'}
                className={`v2-dash-tab ${activeTab === 'profile' ? 'active' : ''}`}
                onClick={() => setActiveTab('profile')}
              >
                <ShieldCheck size={14} />
                <span>Profilo &amp; Sicurezza</span>
              </button>
            </div>

            <div className="v2-dash-body">
              {feedback && (
                <div className={`v2-acc-alert ${feedback.type}`} style={{ marginBottom: '14px' }}>
                  {feedback.type === 'ok' && <Check size={14} />}
                  <span>{feedback.text}</span>
                </div>
              )}

              {/* TAB 1: ORDERS */}
              {activeTab === 'orders' && (
                <div className="v2-dash-stack">
                  {currentUser.orders.length === 0 ? (
                    <div className="v2-empty-panel compact">
                      <Package size={32} color="var(--text-muted)" />
                      <h3 className="font-display" style={{ margin: '10px 0 6px', fontSize: '1.15rem' }}>
                        Nessun ordine ancora registrato
                      </h3>
                      <p style={{ margin: '0 0 16px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        Ogni ordine o prenotazione fiera effettuato dal carrello apparirà automaticamente qui.
                      </p>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm v2-btn-rounded"
                        onClick={() => {
                          onClose();
                          document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                      >
                        Vai al Catalogo
                      </button>
                    </div>
                  ) : (
                    currentUser.orders.map((order) => {
                      const st = ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.in_attesa;
                      const formattedDate = new Date(order.createdAt).toLocaleDateString('it-IT', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      });
                      const waText = encodeURIComponent(
                        `Ciao Alessandro! Ti scrivo per l'ordine ${order.code} effettuato dal mio account (${currentUser.firstName} ${currentUser.lastName}).`,
                      );

                      return (
                        <article key={order.id} className="v2-order-card">
                          <div className="v2-order-head">
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span className="v2-pair-code font-mono">{order.code}</span>
                                <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                  {formattedDate}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                                {order.deliveryMethod === 'fair'
                                  ? `Ritiro Fiera / Sede: ${order.fairChoice || 'Da concordare'}`
                                  : `Corriere Termico 24/48h${
                                      order.shippingAddressSummary ? ` • ${order.shippingAddressSummary}` : ''
                                    }`}
                              </div>
                            </div>

                            <span className={`v2-order-status tone-${st.tone}`}>{st.label}</span>
                          </div>

                          <div className="v2-order-items">
                            {order.items.map((item, iIdx) => (
                              <div key={`${order.id}-${iIdx}`} className="v2-order-item-row">
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  width={48}
                                  height={48}
                                  loading="lazy"
                                  decoding="async"
                                  className="v2-order-thumb"
                                />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div className="v2-order-item-name">
                                    {item.quantity}× {item.name}
                                  </div>
                                  {item.variantLabel && (
                                    <div className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--crimson-bright)' }}>
                                      {item.variantLabel}
                                    </div>
                                  )}
                                </div>
                                <PriceDisplay amount={item.unitPrice * item.quantity} size="sm" />
                              </div>
                            ))}
                          </div>

                          <div className="v2-order-foot">
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Totale:</span>
                              <PriceDisplay amount={order.total} size="md" />
                              {order.depositAmount && order.deliveryMethod === 'fair' && (
                                <span className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--gold)' }}>
                                  (Caparra €{order.depositAmount.toFixed(2).replace('.', ',')})
                                </span>
                              )}
                            </div>

                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm v2-btn-rounded"
                                onClick={() => handleReorder(order)}
                              >
                                <RotateCcw size={13} /> Riordina
                              </button>
                              <a
                                href={`https://wa.me/${content.brand.whatsappDigits}?text=${waText}`}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-outline btn-sm v2-btn-rounded"
                              >
                                <MessageCircle size={13} /> Assistenza
                              </a>
                              {order.status === 'in_attesa' && (
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm v2-btn-rounded dev-btn-danger"
                                  onClick={() => {
                                    cancelOrder(order.id);
                                    notify('ok', `Ordine ${order.code} contrassegnato come annullato.`);
                                  }}
                                >
                                  Annulla
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB 2: SHIPPING ADDRESS & DELIVERY PREFERENCES */}
              {activeTab === 'shipping' && (
                <form className="v2-acc-form" onSubmit={handleSaveShipping}>
                  <div className="v2-acc-section-note">
                    I dati salvati qui vengono precompilati automaticamente nel carrello per velocizzare i tuoi ordini e le spedizioni termiche 24/48h.
                  </div>

                  <div className="v2-acc-grid-2">
                    <div className="v2-acc-field">
                      <label htmlFor="ship-name">Nome e Cognome Destinatario *</label>
                      <input
                        id="ship-name"
                        required
                        className="field-input v2-input"
                        value={shipForm.recipientName}
                        onChange={(e) => setShipForm((s) => ({ ...s, recipientName: e.target.value }))}
                      />
                    </div>
                    <div className="v2-acc-field">
                      <label htmlFor="ship-phone">Telefono / WhatsApp Corriere *</label>
                      <input
                        id="ship-phone"
                        required
                        className="field-input v2-input"
                        placeholder="+39 333 ..."
                        value={shipForm.phone}
                        onChange={(e) => setShipForm((s) => ({ ...s, phone: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="v2-acc-field">
                    <label htmlFor="ship-street">Via / Piazza e Numero Civico</label>
                    <input
                      id="ship-street"
                      className="field-input v2-input"
                      placeholder="es. Via Garibaldi 18"
                      value={shipForm.street}
                      onChange={(e) => setShipForm((s) => ({ ...s, street: e.target.value }))}
                    />
                  </div>

                  <div className="v2-acc-grid-3">
                    <div className="v2-acc-field">
                      <label htmlFor="ship-cap">CAP</label>
                      <input
                        id="ship-cap"
                        className="field-input v2-input"
                        placeholder="47921"
                        value={shipForm.postalCode}
                        onChange={(e) => setShipForm((s) => ({ ...s, postalCode: e.target.value }))}
                      />
                    </div>
                    <div className="v2-acc-field">
                      <label htmlFor="ship-city">Città</label>
                      <input
                        id="ship-city"
                        className="field-input v2-input"
                        placeholder="es. Milano"
                        value={shipForm.city}
                        onChange={(e) => setShipForm((s) => ({ ...s, city: e.target.value }))}
                      />
                    </div>
                    <div className="v2-acc-field">
                      <label htmlFor="ship-prov">Provincia</label>
                      <input
                        id="ship-prov"
                        className="field-input v2-input"
                        placeholder="es. MI"
                        maxLength={4}
                        value={shipForm.province}
                        onChange={(e) => setShipForm((s) => ({ ...s, province: e.target.value.toUpperCase() }))}
                      />
                    </div>
                  </div>

                  <div className="v2-acc-grid-2">
                    <div className="v2-acc-field">
                      <label htmlFor="ship-method">Modalità Preferita</label>
                      <select
                        id="ship-method"
                        className="field-select v2-input"
                        value={shipForm.preferredDelivery}
                        onChange={(e) =>
                          setShipForm((s) => ({
                            ...s,
                            preferredDelivery: e.target.value as 'shipping' | 'fair',
                          }))
                        }
                      >
                        <option value="shipping">Corriere Termico 24/48h (Lun/Mar)</option>
                        <option value="fair">Ritiro a Mano in Fiera / Sede Rimini</option>
                      </select>
                    </div>
                    <div className="v2-acc-field">
                      <label htmlFor="ship-fair">Fiera di Riferimento</label>
                      <select
                        id="ship-fair"
                        className="field-select v2-input"
                        value={shipForm.preferredFair}
                        onChange={(e) => setShipForm((s) => ({ ...s, preferredFair: e.target.value }))}
                      >
                        {content.fairs.map((f) => {
                          const val = `${f.name} (${f.date})`;
                          return (
                            <option key={f.id} value={val}>
                              {f.name} — {f.date}
                            </option>
                          );
                        })}
                        <option value={`Ritiro in Sede — ${content.brand.address}`}>
                          Ritiro in Sede — Rimini
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="v2-acc-field">
                    <label htmlFor="ship-notes">Note per il Corriere / Consegna Termica</label>
                    <textarea
                      id="ship-notes"
                      rows={2}
                      className="field-input v2-input"
                      style={{ height: 'auto', padding: '10px 12px' }}
                      placeholder="es. Citofono, fascia oraria preferita, fermo deposito..."
                      value={shipForm.courierNotes}
                      onChange={(e) => setShipForm((s) => ({ ...s, courierNotes: e.target.value }))}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn btn-primary btn-sm v2-btn-rounded">
                      <Check size={15} /> Salva Dati di Spedizione
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: WISHLIST SYNCED */}
              {activeTab === 'wishlist' && (
                <div className="v2-dash-stack">
                  {wishlistProducts.length === 0 ? (
                    <div className="v2-empty-panel compact">
                      <Heart size={30} color="var(--crimson-bright)" />
                      <h3 className="font-display" style={{ margin: '10px 0 6px', fontSize: '1.15rem' }}>
                        La tua lista preferiti è vuota
                      </h3>
                      <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        Aggiungi un esemplare o un substrato cliccando il cuore nel catalogo.
                      </p>
                    </div>
                  ) : (
                    <div className="v2-acc-wish-grid">
                      {wishlistProducts.map((p) => (
                        <div key={p.id} className="v2-wish-item">
                          <img
                            src={p.image}
                            alt={p.name}
                            width={68}
                            height={68}
                            loading="lazy"
                            decoding="async"
                            className="v2-wish-thumb"
                            onClick={() => {
                              onClose();
                              onOpenProduct(p);
                            }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
                              <h4
                                className="v2-wish-title"
                                onClick={() => {
                                  onClose();
                                  onOpenProduct(p);
                                }}
                              >
                                {p.name}
                              </h4>
                              <button
                                type="button"
                                className="v2-wish-remove-btn"
                                onClick={() => onToggleWishlist(p)}
                                aria-label="Rimuovi dai preferiti"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <div className="v2-wish-actions" style={{ marginTop: '8px' }}>
                              <PriceDisplay amount={p.price} size="sm" />
                              <button
                                type="button"
                                className="btn btn-primary btn-sm v2-btn-rounded"
                                style={{ padding: '5px 10px', fontSize: '0.72rem' }}
                                onClick={() => onAddToCart(p)}
                              >
                                <ShoppingBag size={12} /> Aggiungi
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: PROFILE, NOTIFICATIONS & SECURITY */}
              {activeTab === 'profile' && (
                <div className="v2-dash-stack">
                  <form className="v2-acc-card" onSubmit={handleSaveProfile}>
                    <h3 className="v2-acc-card-title">Dati Personali</h3>
                    <div className="v2-acc-grid-2">
                      <div className="v2-acc-field">
                        <label htmlFor="pf-first">Nome *</label>
                        <input
                          id="pf-first"
                          required
                          className="field-input v2-input"
                          value={profFirst}
                          onChange={(e) => setProfFirst(e.target.value)}
                        />
                      </div>
                      <div className="v2-acc-field">
                        <label htmlFor="pf-last">Cognome *</label>
                        <input
                          id="pf-last"
                          required
                          className="field-input v2-input"
                          value={profLast}
                          onChange={(e) => setProfLast(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="v2-acc-grid-2">
                      <div className="v2-acc-field">
                        <label htmlFor="pf-email">Email *</label>
                        <input
                          id="pf-email"
                          type="email"
                          required
                          className="field-input v2-input"
                          value={profEmail}
                          onChange={(e) => setProfEmail(e.target.value)}
                        />
                      </div>
                      <div className="v2-acc-field">
                        <label htmlFor="pf-phone">WhatsApp / Telefono</label>
                        <input
                          id="pf-phone"
                          className="field-input v2-input"
                          value={profPhone}
                          onChange={(e) => setProfPhone(e.target.value)}
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="submit" className="btn btn-primary btn-sm v2-btn-rounded">
                        Salva Profilo
                      </button>
                    </div>
                  </form>

                  <div className="v2-acc-card">
                    <h3 className="v2-acc-card-title">Preferenze Comunicazioni</h3>
                    <label className="v2-acc-toggle">
                      <input
                        type="checkbox"
                        checked={currentUser.preferences.newsletterHatchings}
                        onChange={(e) =>
                          updatePreferences({ ...currentUser.preferences, newsletterHatchings: e.target.checked })
                        }
                      />
                      <span>Avvisi nuove schiuse CB 2026 &amp; esemplari holdback</span>
                    </label>
                    <label className="v2-acc-toggle">
                      <input
                        type="checkbox"
                        checked={currentUser.preferences.fairReminders}
                        onChange={(e) =>
                          updatePreferences({ ...currentUser.preferences, fairReminders: e.target.checked })
                        }
                      />
                      <span>Promemoria apertura prenotazioni fiere (Verona, Squamata, Brixia)</span>
                    </label>
                    <label className="v2-acc-toggle">
                      <input
                        type="checkbox"
                        checked={currentUser.preferences.whatsappUpdates}
                        onChange={(e) =>
                          updatePreferences({ ...currentUser.preferences, whatsappUpdates: e.target.checked })
                        }
                      />
                      <span>Aggiornamenti tracking e finestra meteo spedizione su WhatsApp</span>
                    </label>
                  </div>

                  <form className="v2-acc-card" onSubmit={handlePasswordChange}>
                    <h3 className="v2-acc-card-title">
                      <KeyRound size={14} style={{ verticalAlign: '-2px', marginRight: '6px' }} />
                      Cambia Password
                    </h3>
                    <div className="v2-acc-grid-2">
                      <div className="v2-acc-field">
                        <label htmlFor="pw-curr">Password Attuale</label>
                        <input
                          id="pw-curr"
                          type="password"
                          required
                          className="field-input v2-input"
                          value={currPwd}
                          onChange={(e) => setCurrPwd(e.target.value)}
                        />
                      </div>
                      <div className="v2-acc-field">
                        <label htmlFor="pw-new">Nuova Password</label>
                        <input
                          id="pw-new"
                          type="password"
                          required
                          minLength={6}
                          className="field-input v2-input"
                          placeholder="Min. 6 caratteri"
                          value={newPwd}
                          onChange={(e) => setNewPwd(e.target.value)}
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="submit" className="btn btn-outline btn-sm v2-btn-rounded">
                        Aggiorna Password
                      </button>
                    </div>
                  </form>

                  <div className="v2-acc-card danger">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                      <div>
                        <h3 className="v2-acc-card-title" style={{ color: '#fca5a5', marginBottom: '2px' }}>
                          Elimina Account
                        </h3>
                        <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          Rimuove definitivamente il profilo, gli indirizzi salvati e lo storico ordini da questo browser.
                        </p>
                      </div>
                      {!confirmDelete ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm v2-btn-rounded dev-btn-danger"
                          onClick={() => setConfirmDelete(true)}
                        >
                          <Trash2 size={13} /> Elimina Account
                        </button>
                      ) : (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm v2-btn-rounded"
                            onClick={() => setConfirmDelete(false)}
                          >
                            Annulla
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm v2-btn-rounded"
                            onClick={() => {
                              deleteAccount();
                              setConfirmDelete(false);
                            }}
                          >
                            Conferma Eliminazione
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
