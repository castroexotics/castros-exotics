import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  MessageCircle,
  Minus,
  Package,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import type { Product, ProductVariant } from '../data/catalog';
import type { AccountTab } from './AccountModal';
import { useSiteContent } from '../context/SiteContentContext';
import { useAccount } from '../context/AccountContext';
import { getNextShippingWindowLabel } from './ShippingLagSection';
import { PriceDisplay } from './PriceDisplay';
import {
  buildFormattedShippingAddress,
  buildOrderEmailSubject,
  dispatchOrderToBot,
  formatOrderForEmailText,
  formatOrderForWhatsApp,
  type OrderDispatchPayload,
  type OrderDispatchResponse,
} from '../utils/orderFormatter';

export interface CartItem {
  key: string;
  product: Product;
  variant?: ProductVariant;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  allProducts: Product[];
  preselectedFair: string;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClearCart: () => void;
  onQuickAdd: (product: Product) => void;
  onOpenAccount: (tab?: AccountTab) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  allProducts,
  preselectedFair,
  onClose,
  onUpdateQty,
  onRemove,
  onClearCart,
  onQuickAdd,
  onOpenAccount,
}) => {
  const { content } = useSiteContent();
  const { currentUser, recordOrder } = useAccount();
  const { brand, fairs } = content;
  const defaultFair = fairs[0] ? `${fairs[0].name} (${fairs[0].date})` : 'Ritiro in Sede';

  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [deliveryMethod, setDeliveryMethod] = useState<'shipping' | 'fair'>('shipping');
  const [fairChoice, setFairChoice] = useState(preselectedFair || defaultFair);

  // Structured customer & shipping fields so orders are always crystal clear
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shipStreet, setShipStreet] = useState('');
  const [shipPostalCode, setShipPostalCode] = useState('');
  const [shipCity, setShipCity] = useState('');
  const [shipProvince, setShipProvince] = useState('');
  const [notes, setNotes] = useState('');

  // Order dispatch channel preferences
  const [sendViaWhatsApp, setSendViaWhatsApp] = useState(true);
  const [sendViaEmail, setSendViaEmail] = useState(true);
  const [channelError, setChannelError] = useState('');

  // Dispatch state
  const [isDispatching, setIsDispatching] = useState(false);
  const [orderCode, setOrderCode] = useState('');
  const [lastOrderPayload, setLastOrderPayload] = useState<OrderDispatchPayload | null>(null);
  const [dispatchResult, setDispatchResult] = useState<OrderDispatchResponse | null>(null);
  const [copiedPreview, setCopiedPreview] = useState(false);

  const nextDeparture = useMemo(() => getNextShippingWindowLabel(), []);
  const hasVertebrate = items.some((i) => i.product.isVertebrate);

  // Suggest lightweight bioactive add-ons not already in cart to reach min order / free shipping
  const cartUpsells = useMemo(() => {
    const inCart = new Set(items.map((i) => i.product.id));
    return allProducts
      .filter((p) => p.shippable && !p.variants?.length && p.price <= 15 && !inCart.has(p.id))
      .sort((a, b) => a.price - b.price)
      .slice(0, 2);
  }, [items, allProducts]);

  useEffect(() => {
    if (preselectedFair) {
      setFairChoice(preselectedFair);
      setDeliveryMethod('fair');
    }
  }, [preselectedFair]);

  useEffect(() => {
    if (hasVertebrate) {
      setDeliveryMethod('fair');
    }
  }, [hasVertebrate]);

  // Auto-fill structured customer & shipping fields from signed-in account
  useEffect(() => {
    if (!open || !currentUser) return;
    if (currentUser.firstName) setFirstName((prev) => prev || currentUser.firstName);
    if (currentUser.lastName) setLastName((prev) => prev || currentUser.lastName);
    if (currentUser.email) setCustomerEmail((prev) => prev || currentUser.email);
    const savedPhone = currentUser.shipping.phone || currentUser.phone;
    if (savedPhone) setCustomerPhone((prev) => prev || savedPhone);

    if (currentUser.shipping.street) setShipStreet((prev) => prev || currentUser.shipping.street);
    if (currentUser.shipping.postalCode) setShipPostalCode((prev) => prev || currentUser.shipping.postalCode);
    if (currentUser.shipping.city) setShipCity((prev) => prev || currentUser.shipping.city);
    if (currentUser.shipping.province) setShipProvince((prev) => prev || currentUser.shipping.province);
    if (currentUser.shipping.courierNotes) {
      setNotes((prev) => prev || currentUser.shipping.courierNotes);
    }
    if (!preselectedFair && !hasVertebrate && currentUser.shipping.preferredDelivery) {
      setDeliveryMethod(currentUser.shipping.preferredDelivery);
    }
    if (!preselectedFair && currentUser.shipping.preferredFair) {
      setFairChoice(currentUser.shipping.preferredFair);
    }
  }, [open, currentUser, preselectedFair, hasVertebrate]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => {
    const unit = item.variant ? item.variant.price : item.product.price;
    return sum + unit * item.quantity;
  }, 0);

  const freeShippingRemaining = Math.max(0, brand.shipping.freeThreshold - subtotal);
  const freeProgress = Math.min(100, (subtotal / brand.shipping.freeThreshold) * 100);
  const shippingCost =
    deliveryMethod === 'fair'
      ? 0
      : subtotal >= brand.shipping.freeThreshold || subtotal === 0
      ? 0
      : brand.shipping.flatRate;

  const grandTotal = subtotal + shippingCost;
  const depositAmount = subtotal * (brand.shipping.depositPercent / 100);
  const balanceAtPickup = Math.max(0, grandTotal - depositAmount);
  const belowMinShipping = deliveryMethod === 'shipping' && subtotal > 0 && subtotal < brand.shipping.minOrder;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sendViaWhatsApp && !sendViaEmail) {
      setChannelError('Seleziona almeno un canale di invio (WhatsApp Bot oppure Email).');
      return;
    }
    setChannelError('');
    setIsDispatching(true);

    const code = `CE-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    const shippingObj =
      deliveryMethod === 'shipping'
        ? {
            street: shipStreet.trim(),
            postalCode: shipPostalCode.trim(),
            city: shipCity.trim(),
            province: shipProvince.trim().toUpperCase(),
            country: 'Italia',
          }
        : undefined;
    const fullAddressSummary = shippingObj ? buildFormattedShippingAddress(shippingObj) : undefined;

    const payload: OrderDispatchPayload = {
      code,
      createdAt: new Date().toISOString(),
      brandName: brand.name,
      brandEmail: brand.emailOrders,
      brandWhatsappNumber: brand.whatsappNumber,
      brandWhatsappDigits: brand.whatsappDigits,
      customer: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        fullName,
        email: customerEmail.trim(),
        phone: customerPhone.trim(),
      },
      delivery: {
        method: deliveryMethod,
        methodLabel:
          deliveryMethod === 'fair'
            ? `Ritiro a Mano / Fiera (${fairChoice})`
            : 'Corriere Termico 24/48h (Box + Heat/Icepack)',
        fairChoice: deliveryMethod === 'fair' ? fairChoice : undefined,
        shipping: shippingObj
          ? {
              ...shippingObj,
              fullAddress: fullAddressSummary,
            }
          : undefined,
        nextDepartureLabel: deliveryMethod === 'shipping' ? nextDeparture : undefined,
      },
      items: items.map((i) => {
        const unit = i.variant ? i.variant.price : i.product.price;
        return {
          productId: i.product.id,
          name: i.product.name,
          scientificName: i.product.scientificName,
          variantLabel: i.variant?.label,
          quantity: i.quantity,
          unitPrice: unit,
          lineTotal: unit * i.quantity,
        };
      }),
      totals: {
        subtotal,
        shippingCost,
        total: grandTotal,
        depositPercent: deliveryMethod === 'fair' ? brand.shipping.depositPercent : undefined,
        depositAmount: deliveryMethod === 'fair' ? depositAmount : undefined,
        balanceAtPickup: deliveryMethod === 'fair' ? balanceAtPickup : undefined,
      },
      notes: notes.trim() || undefined,
      channels: {
        whatsapp: sendViaWhatsApp,
        email: sendViaEmail,
      },
    };

    // Always record in customer's account order history immediately
    recordOrder({
      code,
      deliveryMethod,
      fairChoice: deliveryMethod === 'fair' ? fairChoice : undefined,
      shippingAddressSummary: fullAddressSummary,
      items: items.map((i) => ({
        productId: i.product.id,
        name: i.product.name,
        scientificName: i.product.scientificName,
        variantLabel: i.variant?.label,
        quantity: i.quantity,
        unitPrice: i.variant ? i.variant.price : i.product.price,
        image: i.product.image,
      })),
      subtotal,
      shippingCost,
      total: grandTotal,
      depositAmount: deliveryMethod === 'fair' ? depositAmount : undefined,
      notes: notes.trim() || undefined,
    });

    setOrderCode(code);
    setLastOrderPayload(payload);

    // Attempt 1-click server-side dispatch to WhatsApp "ORDINI" Group Bot & SMTP Email
    try {
      const response = await dispatchOrderToBot(payload);
      setDispatchResult(response);
    } catch {
      setDispatchResult({
        ok: false,
        orderCode: code,
        savedOnServer: false,
        whatsapp: sendViaWhatsApp
          ? {
              requested: true,
              sent: false,
              mode: 'fallback_manual',
              detail:
                'Server Bot WhatsApp offline al momento (avvia "npm run bot" per l\'invio automatico nel gruppo ORDINI). Puoi comunque inviare subito il riepilogo ordinato qui sotto.',
            }
          : { requested: false, sent: false, mode: 'skipped', detail: 'Non selezionato.' },
        email: sendViaEmail
          ? {
              requested: true,
              sent: false,
              mode: 'fallback_manual',
              target: brand.emailOrders,
              detail: 'Usa il pulsante Email qui sotto per aprire il messaggio già formattato.',
            }
          : { requested: false, sent: false, mode: 'skipped', detail: 'Non selezionata.' },
        formattedWhatsApp: formatOrderForWhatsApp(payload),
        formattedEmailText: formatOrderForEmailText(payload),
      });
    } finally {
      setIsDispatching(false);
      setStep('confirmed');
    }
  };

  const resetAndClose = () => {
    if (step === 'confirmed') {
      onClearCart();
      setStep('cart');
      setDispatchResult(null);
      setLastOrderPayload(null);
      setCopiedPreview(false);
    }
    onClose();
  };

  const previewText = lastOrderPayload
    ? dispatchResult?.formattedWhatsApp || formatOrderForWhatsApp(lastOrderPayload)
    : '';
  const emailPlainText = lastOrderPayload
    ? dispatchResult?.formattedEmailText || formatOrderForEmailText(lastOrderPayload)
    : '';
  const emailSubject = lastOrderPayload ? buildOrderEmailSubject(lastOrderPayload) : `Ordine ${brand.name} ${orderCode}`;

  const submitCtaLabel = isDispatching
    ? 'Invio Ordine in corso...'
    : sendViaWhatsApp && sendViaEmail
    ? 'Invia Ordine (WhatsApp + Email)'
    : sendViaWhatsApp
    ? 'Invia Ordine al Bot WhatsApp'
    : 'Invia Ordine via Email';

  const handleCopyPreview = async () => {
    if (!previewText) return;
    try {
      await navigator.clipboard.writeText(previewText);
      setCopiedPreview(true);
      window.setTimeout(() => setCopiedPreview(false), 2400);
    } catch {
      // ignore clipboard errors
    }
  };

  const waSentAutomatically = Boolean(dispatchResult?.whatsapp?.sent);
  const emailSentAutomatically = Boolean(dispatchResult?.email?.sent);

  return (
    <div className="drawer-backdrop" onClick={resetAndClose} role="dialog" aria-modal="true" aria-label="Carrello">
      <div className="drawer-panel v2-drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShoppingBag size={19} color="var(--crimson-bright)" />
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.25rem' }}>
              {step === 'cart'
                ? 'Il Tuo Carrello'
                : step === 'checkout'
                ? 'Conferma & Invio Ordine'
                : waSentAutomatically || emailSentAutomatically
                ? 'Ordine Inviato!'
                : 'Ordine Registrato'}
            </h2>
          </div>
          <button type="button" className="icon-btn v2-modal-icon-btn" onClick={resetAndClose} aria-label="Chiudi carrello">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {items.length === 0 && step !== 'confirmed' ? (
            <div style={{ textAlign: 'center', padding: '56px 16px' }}>
              <ShoppingBag size={42} color="var(--text-muted)" style={{ margin: '0 auto 14px' }} />
              <h3 className="font-display" style={{ margin: '0 0 8px', fontSize: '1.3rem' }}>
                Il carrello è vuoto
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '0 0 22px' }}>
                Aggiungi artropodi, gechi selezionati o substrati professionali dal catalogo.
              </p>
              <button type="button" className="btn btn-primary btn-sm v2-btn-rounded" onClick={onClose}>
                Torna al Catalogo
              </button>
            </div>
          ) : step === 'cart' ? (
            <>
              {!hasVertebrate && (
                <div className="info-panel v2-cart-banner" style={{ padding: '14px 16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Truck size={15} color="var(--crimson-bright)" />
                      {freeShippingRemaining > 0 ? (
                        <>
                          Aggiungi <strong>€{freeShippingRemaining.toFixed(2).replace('.', ',')}</strong> per spedizione
                          gratuita
                        </>
                      ) : (
                        <strong style={{ color: '#10b981' }}>Spedizione Termica 24/48h GRATUITA sbloccata!</strong>
                      )}
                    </span>
                  </div>
                  <div className="progress-track v2-progress-track">
                    <div className="progress-fill" style={{ width: `${freeProgress}%` }} />
                  </div>
                  <div className="v2-cart-departure">
                    <Calendar size={12} color="#10b981" />
                    <span>Prossima partenza termica: {nextDeparture}</span>
                  </div>
                </div>
              )}

              {hasVertebrate && (
                <div className="v2-delivery-notice fair">
                  <AlertTriangle size={17} color="#f5a300" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>
                    <strong>Vertebrati nel carrello:</strong> consegna selezionata su{' '}
                    <strong>Ritiro in Fiera / Sede Rimini</strong> (caparra {brand.shipping.depositPercent}%).
                  </span>
                </div>
              )}

              {items.map((item) => {
                const unitPrice = item.variant ? item.variant.price : item.product.price;
                return (
                  <div key={item.key} className="cart-item">
                    <img src={item.product.image} alt={item.product.name} loading="lazy" decoding="async" className="cart-item-img v2-cart-img" />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                        <h4 className="font-display" style={{ margin: 0, fontSize: '0.96rem', lineHeight: 1.2 }}>
                          {item.product.name}
                        </h4>
                        <button
                          type="button"
                          onClick={() => onRemove(item.key)}
                          aria-label="Rimuovi articolo"
                          style={{ background: 'none', border: 0, cursor: 'pointer', color: 'var(--text-muted)' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      {item.variant && (
                        <div className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--crimson-bright)' }}>
                          {item.variant.label}
                        </div>
                      )}
                      <div
                        style={{
                          marginTop: '10px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div className="qty-control v2-qty-control">
                          <button
                            type="button"
                            className="qty-btn"
                            onClick={() => onUpdateQty(item.key, -1)}
                            aria-label="Diminuisci quantità"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="qty-val">{item.quantity}</span>
                          <button
                            type="button"
                            className="qty-btn"
                            onClick={() => onUpdateQty(item.key, 1)}
                            aria-label="Aumenta quantità"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                        <PriceDisplay amount={unitPrice * item.quantity} size="sm" />
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Smart Cart Add-on Upsell for Shipping Threshold */}
              {deliveryMethod === 'shipping' && freeShippingRemaining > 0 && cartUpsells.length > 0 && (
                <div className="v2-pairing-box">
                  <div className="v2-pairing-head">
                    <Sparkles size={12} color="var(--crimson-bright)" />
                    <span className="font-mono">AGGIUNTE RAPIDE PER IL TERRARIO</span>
                  </div>
                  <div className="v2-pairing-list">
                    {cartUpsells.map((u) => (
                      <div key={u.id} className="v2-pairing-row">
                        <img src={u.image} alt={u.name} loading="lazy" decoding="async" className="v2-pairing-thumb" />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="v2-pairing-name">{u.name}</div>
                          <PriceDisplay amount={u.price} size="sm" />
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm v2-btn-rounded"
                          style={{ padding: '5px 9px', fontSize: '0.72rem' }}
                          onClick={() => onQuickAdd(u)}
                        >
                          <Plus size={12} /> Aggiungi
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="info-panel v2-cart-banner" style={{ padding: '14px 16px' }}>
                <div className="care-label" style={{ marginBottom: '8px' }}>
                  Modalità di Consegna
                </div>
                <div style={{ display: 'flex', gap: '8px', marginBottom: deliveryMethod === 'fair' ? '12px' : 0 }}>
                  <button
                    type="button"
                    disabled={hasVertebrate}
                    className={`variant-btn v2-variant-btn ${deliveryMethod === 'shipping' ? 'active' : ''}`}
                    style={{ flex: 1, opacity: hasVertebrate ? 0.45 : 1 }}
                    onClick={() => setDeliveryMethod('shipping')}
                  >
                    Corriere 24/48h
                  </button>
                  <button
                    type="button"
                    className={`variant-btn v2-variant-btn ${deliveryMethod === 'fair' ? 'active' : ''}`}
                    style={{ flex: 1 }}
                    onClick={() => setDeliveryMethod('fair')}
                  >
                    Ritiro Fiera / Sede
                  </button>
                </div>

                {deliveryMethod === 'fair' && (
                  <select
                    className="field-select v2-input"
                    style={{ width: '100%' }}
                    value={fairChoice}
                    onChange={(e) => setFairChoice(e.target.value)}
                    aria-label="Seleziona fiera o sede di ritiro"
                  >
                    {fairs.map((fair) => {
                      const val = `${fair.name} (${fair.date})`;
                      return (
                        <option key={fair.id} value={val}>
                          {fair.name} — {fair.date} ({fair.location})
                        </option>
                      );
                    })}
                    <option value={`Ritiro in Sede — ${brand.address}`}>Ritiro in Sede — Rimini (su appuntamento)</option>
                  </select>
                )}
              </div>

              {belowMinShipping && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: 'rgba(217, 4, 4, 0.14)',
                    border: '1px solid var(--crimson-bright)',
                    fontSize: '0.78rem',
                  }}
                >
                  Ordine minimo per spedizione: <strong>€{brand.shipping.minOrder.toFixed(2).replace('.', ',')}</strong>{' '}
                  (esclusa spedizione). Aggiungi €{(brand.shipping.minOrder - subtotal).toFixed(2).replace('.', ',')}{' '}
                  oppure scegli il ritiro in fiera/sede.
                </div>
              )}
            </>
          ) : step === 'checkout' ? (
            <form
              id="ce-checkout-form"
              onSubmit={(e) => void handleSubmitOrder(e)}
              style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              {currentUser ? (
                <div className="v2-cart-account-pill">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <User size={13} color="#10b981" />
                    Dati precompilati da{' '}
                    <strong>
                      {currentUser.firstName} {currentUser.lastName}
                    </strong>
                  </span>
                  <button
                    type="button"
                    className="v2-console-reset-link"
                    onClick={() => {
                      onClose();
                      onOpenAccount('shipping');
                    }}
                  >
                    Modifica
                  </button>
                </div>
              ) : (
                <div className="v2-cart-account-pill guest">
                  <span>Hai già un account? Precompila i dati di spedizione.</span>
                  <button
                    type="button"
                    className="v2-console-reset-link"
                    onClick={() => {
                      onClose();
                      onOpenAccount('orders');
                    }}
                  >
                    Accedi
                  </button>
                </div>
              )}

              {/* Customer Name & Surname */}
              <div className="v2-checkout-grid-2">
                <div>
                  <label className="care-label" htmlFor="ce-fname">
                    Nome *
                  </label>
                  <input
                    id="ce-fname"
                    required
                    className="field-input v2-input"
                    style={{ width: '100%', marginTop: '5px' }}
                    placeholder="es. Luca"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="care-label" htmlFor="ce-lname">
                    Cognome *
                  </label>
                  <input
                    id="ce-lname"
                    required
                    className="field-input v2-input"
                    style={{ width: '100%', marginTop: '5px' }}
                    placeholder="es. Rossi"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>

              <div className="v2-checkout-grid-2">
                <div>
                  <label className="care-label" htmlFor="ce-phone">
                    WhatsApp / Telefono *
                  </label>
                  <input
                    id="ce-phone"
                    required
                    className="field-input v2-input"
                    style={{ width: '100%', marginTop: '5px' }}
                    placeholder="+39 333 ..."
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="care-label" htmlFor="ce-email">
                    Email *
                  </label>
                  <input
                    id="ce-email"
                    type="email"
                    required
                    className="field-input v2-input"
                    style={{ width: '100%', marginTop: '5px' }}
                    placeholder="luca@email.it"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Structured Shipping Address when Courier is selected */}
              {deliveryMethod === 'shipping' ? (
                <div className="v2-checkout-ship-box">
                  <div className="care-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                    <Truck size={13} color="var(--crimson-bright)" />
                    Indirizzo di Spedizione — Corriere Termico 24/48h
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                    <input
                      id="ce-street"
                      required
                      aria-label="Via e numero civico"
                      className="field-input v2-input"
                      style={{ width: '100%' }}
                      placeholder="Via e numero civico * (es. Via Emilia 42)"
                      value={shipStreet}
                      onChange={(e) => setShipStreet(e.target.value)}
                    />
                    <div className="v2-checkout-addr-row">
                      <input
                        id="ce-cap"
                        required
                        aria-label="CAP"
                        className="field-input v2-input"
                        placeholder="CAP *"
                        maxLength={6}
                        value={shipPostalCode}
                        onChange={(e) => setShipPostalCode(e.target.value)}
                      />
                      <input
                        id="ce-city"
                        required
                        aria-label="Città"
                        className="field-input v2-input"
                        placeholder="Città *"
                        value={shipCity}
                        onChange={(e) => setShipCity(e.target.value)}
                      />
                      <input
                        id="ce-prov"
                        required
                        aria-label="Provincia"
                        className="field-input v2-input"
                        placeholder="PR *"
                        maxLength={3}
                        value={shipProvince}
                        onChange={(e) => setShipProvince(e.target.value.toUpperCase())}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="v2-checkout-ship-box fair">
                  <div className="care-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <Calendar size={13} color="var(--gold)" />
                    Modalità selezionata: Ritiro a Mano / Fiera
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#ffffff', fontWeight: 600 }}>{fairChoice}</div>
                </div>
              )}

              <div>
                <label className="care-label" htmlFor="ce-notes">
                  Note aggiuntive (citofono, orari, richieste particolari)
                </label>
                <textarea
                  id="ce-notes"
                  rows={2}
                  className="field-input v2-input"
                  style={{ width: '100%', height: 'auto', padding: '9px 12px', marginTop: '5px' }}
                  placeholder="Eventuali preferenze di consegna o orario ritiro in fiera..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {/* Channel Selector: WhatsApp Bot ("ORDINI") and/or Email */}
              <div className="v2-channel-section">
                <div className="care-label" style={{ marginBottom: '8px' }}>
                  Come vuoi inviare l&apos;ordine? *
                </div>
                <div className="v2-channel-grid">
                  <label className={`v2-channel-card ${sendViaWhatsApp ? 'active wa' : ''}`}>
                    <input
                      type="checkbox"
                      checked={sendViaWhatsApp}
                      onChange={(e) => {
                        setSendViaWhatsApp(e.target.checked);
                        setChannelError('');
                      }}
                    />
                    <div className="v2-channel-content">
                      <div className="v2-channel-head">
                        <span className="v2-channel-title">
                          <Bot size={14} color="#10b981" />
                          Invia al Bot WhatsApp
                        </span>
                        <span className="v2-channel-tag wa">1 CLIC • AUTO</span>
                      </div>
                      <p className="v2-channel-desc">
                        Il Bot inoltra automaticamente il tuo ordine al nostro reparto ordini su WhatsApp (senza aprire la tua chat).
                      </p>
                    </div>
                  </label>

                  <label className={`v2-channel-card ${sendViaEmail ? 'active mail' : ''}`}>
                    <input
                      type="checkbox"
                      checked={sendViaEmail}
                      onChange={(e) => {
                        setSendViaEmail(e.target.checked);
                        setChannelError('');
                      }}
                    />
                    <div className="v2-channel-content">
                      <div className="v2-channel-head">
                        <span className="v2-channel-title">
                          <Mail size={14} color="#f87171" />
                          Invia anche via Email
                        </span>
                        <span className="v2-channel-tag">RIEPILOGO</span>
                      </div>
                      <p className="v2-channel-desc">
                        Scheda ordine ordinata inviata a <span className="font-mono">{brand.emailOrders}</span>.
                      </p>
                    </div>
                  </label>
                </div>
                {channelError && <div className="v2-acc-alert err" style={{ marginTop: '8px' }}>{channelError}</div>}
              </div>
            </form>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '4px' }}>
              <div
                style={{
                  padding: '18px',
                  borderRadius: '14px',
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.45)',
                  textAlign: 'center',
                }}
              >
                <CheckCircle2 size={32} color="#10b981" style={{ margin: '0 auto 6px' }} />
                <div className="font-mono" style={{ fontSize: '0.72rem', color: '#10b981' }}>
                  CODICE ORDINE {orderCode}
                </div>
                <h3 className="font-display" style={{ margin: '5px 0 5px', fontSize: '1.35rem' }}>
                  {waSentAutomatically
                    ? 'Ordine Inviato su WhatsApp!'
                    : emailSentAutomatically
                    ? 'Ordine Inviato via Email!'
                    : 'Ordine Registrato e Pronto'}
                </h3>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {waSentAutomatically
                    ? 'Il nostro Bot ha appena consegnato il tuo ordine al team Castro\'s Exotics. Ti risponderemo al più presto!'
                    : 'Il riepilogo completo e ordinato del tuo ordine è stato generato qui sotto.'}
                </p>
              </div>

              {/* Per-Channel Live Status Pills */}
              {dispatchResult && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {dispatchResult.whatsapp.requested && (
                    <div className={`v2-dispatch-status ${dispatchResult.whatsapp.sent ? 'ok' : 'warn'}`}>
                      <Bot size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
                      <div>
                        <div className="v2-dispatch-title">
                          {dispatchResult.whatsapp.sent
                            ? `WhatsApp Bot — Consegnato (${dispatchResult.whatsapp.target || 'ORDINI'})`
                            : 'WhatsApp Bot — In attesa collegamento'}
                        </div>
                        <div className="v2-dispatch-desc">{dispatchResult.whatsapp.detail}</div>
                      </div>
                    </div>
                  )}

                  {dispatchResult.email.requested && (
                    <div className={`v2-dispatch-status ${dispatchResult.email.sent ? 'ok' : 'warn'}`}>
                      <Mail size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
                      <div>
                        <div className="v2-dispatch-title">
                          {dispatchResult.email.sent
                            ? `Email Automatica — Inviata a ${dispatchResult.email.target}`
                            : `Email — Pronta per ${brand.emailOrders}`}
                        </div>
                        <div className="v2-dispatch-desc">{dispatchResult.email.detail}</div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Clean Formatted Order Summary Preview */}
              {previewText && (
                <div className="v2-order-preview-box">
                  <div className="v2-order-preview-head">
                    <span className="font-mono">RIEPILOGO ORDINATO ({orderCode})</span>
                    <button type="button" className="v2-console-reset-link" onClick={() => void handleCopyPreview()}>
                      {copiedPreview ? (
                        <>
                          <Check size={12} /> Copiato
                        </>
                      ) : (
                        <>
                          <Copy size={12} /> Copia
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="v2-order-preview-pre">{previewText}</pre>
                </div>
              )}

              {/* Account Order History Shortcut */}
              {currentUser ? (
                <button
                  type="button"
                  className="btn btn-outline btn-sm btn-full v2-btn-rounded"
                  onClick={() => {
                    resetAndClose();
                    onOpenAccount('orders');
                  }}
                >
                  <Package size={15} color="#10b981" /> Salvato nell&apos;Account — Vedi Storico
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline btn-sm btn-full v2-btn-rounded"
                  onClick={() => {
                    resetAndClose();
                    onOpenAccount('orders');
                  }}
                >
                  <User size={15} /> Crea Account per Salvare l&apos;Ordine
                </button>
              )}

              {/* Fallback manual buttons only shown when automatic server dispatch didn't complete for that channel */}
              {dispatchResult?.whatsapp.requested && !dispatchResult.whatsapp.sent && (
                <a
                  href={`https://wa.me/${brand.whatsappDigits}?text=${encodeURIComponent(previewText)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-full v2-btn-rounded"
                >
                  <MessageCircle size={17} />
                  Invia Copia Manuale su WhatsApp ({brand.whatsappNumber})
                </a>
              )}

              {dispatchResult?.email.requested && !dispatchResult.email.sent && (
                <a
                  href={`mailto:${brand.emailOrders}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(
                    emailPlainText,
                  )}`}
                  className="btn btn-outline btn-full v2-btn-rounded"
                >
                  <Mail size={17} />
                  Apri Email Precompilata ({brand.emailOrders})
                </a>
              )}

              <button type="button" className="btn btn-ghost btn-full v2-btn-rounded" onClick={resetAndClose}>
                Svuota Carrello e Continua
              </button>
            </div>
          )}
        </div>

        {items.length > 0 && step !== 'confirmed' && (
          <div className="drawer-footer">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px', fontSize: '0.88rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Subtotale</span>
                <PriceDisplay amount={subtotal} size="sm" />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>{deliveryMethod === 'fair' ? 'Ritiro a mano / Fiera' : 'Corriere Termico 24/48h'}</span>
                {shippingCost === 0 ? (
                  <span className="font-mono" style={{ color: '#10b981', fontWeight: 600 }}>
                    GRATIS
                  </span>
                ) : (
                  <PriceDisplay amount={shippingCost} size="sm" />
                )}
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  fontSize: '1.08rem',
                  fontWeight: 700,
                  paddingTop: '8px',
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <span className="font-display">Totale Stimato</span>
                <PriceDisplay amount={grandTotal} size="md" />
              </div>
              {deliveryMethod === 'fair' && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    fontSize: '0.78rem',
                    color: 'var(--gold)',
                  }}
                >
                  <span>Caparra prenotazione ({brand.shipping.depositPercent}%)</span>
                  <PriceDisplay amount={depositAmount} size="sm" />
                </div>
              )}
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                disabled={belowMinShipping}
                className="btn btn-primary btn-full v2-btn-rounded"
                style={{ opacity: belowMinShipping ? 0.5 : 1 }}
                onClick={() => setStep('checkout')}
              >
                Procedi all&apos;Ordine / Prenotazione
              </button>
            ) : (
              <div className="v2-checkout-footer-actions">
                <button
                  type="button"
                  disabled={isDispatching}
                  className="btn btn-ghost v2-btn-rounded v2-checkout-back-btn"
                  onClick={() => setStep('cart')}
                >
                  Indietro
                </button>
                <button
                  type="submit"
                  form="ce-checkout-form"
                  disabled={isDispatching || (!sendViaWhatsApp && !sendViaEmail)}
                  className="btn btn-primary v2-btn-rounded v2-checkout-submit-btn"
                  style={{ opacity: isDispatching || (!sendViaWhatsApp && !sendViaEmail) ? 0.65 : 1 }}
                >
                  {isDispatching ? <Loader2 size={15} className="dev-spin" /> : <Send size={15} />}
                  <span>{submitCtaLabel}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
