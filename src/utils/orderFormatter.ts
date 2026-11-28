export interface OrderLineItemPayload {
  productId: string;
  name: string;
  scientificName?: string;
  variantLabel?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderShippingDetails {
  street?: string;
  postalCode?: string;
  city?: string;
  province?: string;
  country?: string;
  fullAddress?: string;
}

export interface OrderDispatchPayload {
  code: string;
  createdAt: string;
  brandName: string;
  brandEmail: string;
  brandWhatsappNumber: string;
  brandWhatsappDigits: string;
  customer: {
    firstName: string;
    lastName: string;
    fullName: string;
    email: string;
    phone: string;
  };
  delivery: {
    method: 'shipping' | 'fair';
    methodLabel: string;
    fairChoice?: string;
    shipping?: OrderShippingDetails;
    nextDepartureLabel?: string;
  };
  items: OrderLineItemPayload[];
  totals: {
    subtotal: number;
    shippingCost: number;
    total: number;
    depositPercent?: number;
    depositAmount?: number;
    balanceAtPickup?: number;
  };
  notes?: string;
  channels: {
    whatsapp: boolean;
    email: boolean;
  };
}

export interface ChannelDispatchResult {
  requested: boolean;
  sent: boolean;
  mode: 'group' | 'self_chat' | 'smtp' | 'queued' | 'fallback_manual' | 'skipped' | 'error';
  target?: string;
  detail: string;
}

export interface OrderDispatchResponse {
  ok: boolean;
  orderCode: string;
  savedOnServer: boolean;
  whatsapp: ChannelDispatchResult;
  email: ChannelDispatchResult;
  formattedWhatsApp?: string;
  formattedEmailText?: string;
  error?: string;
}

export function formatEuro(amount: number): string {
  return `€${amount.toFixed(2).replace('.', ',')}`;
}

export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.length === 10 && digits.startsWith('3')) return `39${digits}`;
  return digits;
}

export function formatItalianDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function buildFormattedShippingAddress(shipping?: OrderShippingDetails): string {
  if (!shipping) return '';
  if (shipping.fullAddress?.trim()) return shipping.fullAddress.trim();
  const cityLine = [
    shipping.postalCode?.trim(),
    shipping.city?.trim(),
    shipping.province?.trim() ? `(${shipping.province.trim().toUpperCase()})` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const parts = [shipping.street?.trim(), cityLine, shipping.country?.trim() && shipping.country.trim() !== 'Italia' ? shipping.country.trim() : ''].filter(Boolean);
  return parts.join(', ');
}

/**
 * Structured, scannable WhatsApp order message (native WhatsApp bold/italic/mono).
 */
export function formatOrderForWhatsApp(order: OrderDispatchPayload): string {
  const dateStr = formatItalianDateTime(order.createdAt);
  const fullAddr = buildFormattedShippingAddress(order.delivery.shipping);
  const customerWaDigits = normalizePhoneDigits(order.customer.phone);
  const totalQty = order.items.reduce((acc, i) => acc + i.quantity, 0);

  const itemLines = order.items.map((item, idx) => {
    const variantPart = item.variantLabel ? ` [${item.variantLabel}]` : '';
    const unitHint = item.quantity > 1 ? ` (${formatEuro(item.unitPrice)} cad.)` : '';
    const sciLine = item.scientificName ? `\n   _${item.scientificName}_` : '';
    return `${idx + 1}. *${item.quantity}× ${item.name}${variantPart}*${sciLine}\n   Subtotale: *${formatEuro(item.lineTotal)}*${unitHint}`;
  });

  const deliveryLines =
    order.delivery.method === 'fair'
      ? [
          `• *Metodo:* Ritiro a Mano / Fiera`,
          `• *Evento / Sede:* ${order.delivery.fairChoice || 'Ritiro in Sede — Rimini'}`,
        ]
      : [
          `• *Metodo:* Corriere Termico 24/48h (Box + Heat/Icepack)`,
          `• *Indirizzo Spedizione:* ${fullAddr || 'Da confermare con il cliente'}`,
          ...(order.delivery.nextDepartureLabel ? [`• *Finestra Partenza:* ${order.delivery.nextDepartureLabel}`] : []),
        ];

  const economicLines = [
    `• Subtotale articoli: ${formatEuro(order.totals.subtotal)}`,
    `• Spedizione: ${order.totals.shippingCost === 0 ? '*GRATUITA*' : formatEuro(order.totals.shippingCost)}`,
    `• *TOTALE ORDINE: ${formatEuro(order.totals.total)}*`,
  ];

  if (order.delivery.method === 'fair' && order.totals.depositAmount && order.totals.depositAmount > 0) {
    economicLines.push(
      `• Caparra prenotazione (${order.totals.depositPercent ?? 50}%): *${formatEuro(order.totals.depositAmount)}*`,
    );
    if (order.totals.balanceAtPickup !== undefined) {
      economicLines.push(`• Saldo al ritiro: ${formatEuro(order.totals.balanceAtPickup)}`);
    }
  }

  const sections: string[] = [
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `🦎 *NUOVO ORDINE — ${order.brandName.toUpperCase()}*`,
    `📋 Codice: \`${order.code}\``,
    `🕒 Data: ${dateStr}`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    '',
    `👤 *DATI CLIENTE*`,
    `• *Nome e Cognome:* ${order.customer.fullName || 'Non indicato'}`,
    `• *Telefono / WA:* ${order.customer.phone || 'Non indicato'}`,
    `• *Email:* ${order.customer.email || 'Non indicata'}`,
    '',
    `📦 *SPEDIZIONE & CONSEGNA*`,
    ...deliveryLines,
    '',
    `🛒 *ARTICOLI ORDINATI (${totalQty})*`,
    ...itemLines,
    '',
    `💰 *RIEPILOGO ECONOMICO*`,
    ...economicLines,
  ];

  if (order.notes?.trim()) {
    sections.push('', `📝 *NOTE DEL CLIENTE*`, order.notes.trim());
  }

  if (customerWaDigits) {
    sections.push('', `⚡ *RISPONDI AL CLIENTE SU WHATSAPP*`, `https://wa.me/${customerWaDigits}`);
  }

  sections.push(`━━━━━━━━━━━━━━━━━━━━━━`);
  return sections.join('\n');
}

/**
 * Clean, well-structured plain-text order summary for Email (and mailto: fallback).
 */
export function formatOrderForEmailText(order: OrderDispatchPayload): string {
  const dateStr = formatItalianDateTime(order.createdAt);
  const fullAddr = buildFormattedShippingAddress(order.delivery.shipping);
  const totalQty = order.items.reduce((acc, i) => acc + i.quantity, 0);

  const itemLines = order.items.map((item, idx) => {
    const variantPart = item.variantLabel ? ` (${item.variantLabel})` : '';
    const sciPart = item.scientificName ? ` [${item.scientificName}]` : '';
    const unitPart = item.quantity > 1 ? ` — ${formatEuro(item.unitPrice)} cad.` : '';
    return `  ${idx + 1}. ${item.quantity}x ${item.name}${variantPart}${sciPart}  ->  ${formatEuro(item.lineTotal)}${unitPart}`;
  });

  const lines: string[] = [
    `============================================================`,
    `NUOVO ORDINE / PRENOTAZIONE — ${order.brandName.toUpperCase()}`,
    `Codice Ordine : ${order.code}`,
    `Data e Ora    : ${dateStr}`,
    `============================================================`,
    '',
    `1. DATI CLIENTE`,
    `------------------------------------------------------------`,
    `Nome e Cognome : ${order.customer.fullName || 'Non indicato'}`,
    `Telefono / WA  : ${order.customer.phone || 'Non indicato'}`,
    `Email          : ${order.customer.email || 'Non indicata'}`,
    '',
    `2. METODO DI SPEDIZIONE / RITIRO`,
    `------------------------------------------------------------`,
    `Modalita       : ${order.delivery.method === 'fair' ? 'Ritiro a Mano / Fiera' : 'Corriere Termico 24/48h (Box + Heat/Icepack)'}`,
    order.delivery.method === 'fair'
      ? `Fiera / Sede   : ${order.delivery.fairChoice || 'Ritiro in Sede — Rimini'}`
      : `Indirizzo      : ${fullAddr || 'Da confermare con il cliente'}`,
    ...(order.delivery.method === 'shipping' && order.delivery.nextDepartureLabel
      ? [`Partenza stim. : ${order.delivery.nextDepartureLabel}`]
      : []),
    '',
    `3. ARTICOLI ORDINATI (${totalQty})`,
    `------------------------------------------------------------`,
    ...itemLines,
    '',
    `4. RIEPILOGO ECONOMICO`,
    `------------------------------------------------------------`,
    `Subtotale      : ${formatEuro(order.totals.subtotal)}`,
    `Spedizione     : ${order.totals.shippingCost === 0 ? 'GRATUITA' : formatEuro(order.totals.shippingCost)}`,
    `TOTALE ORDINE  : ${formatEuro(order.totals.total)}`,
  ];

  if (order.delivery.method === 'fair' && order.totals.depositAmount && order.totals.depositAmount > 0) {
    lines.push(`Caparra (${order.totals.depositPercent ?? 50}%)  : ${formatEuro(order.totals.depositAmount)}`);
    if (order.totals.balanceAtPickup !== undefined) {
      lines.push(`Saldo ritiro   : ${formatEuro(order.totals.balanceAtPickup)}`);
    }
  }

  if (order.notes?.trim()) {
    lines.push('', `5. NOTE DEL CLIENTE`, `------------------------------------------------------------`, order.notes.trim());
  }

  lines.push('', `============================================================`);
  return lines.join('\n');
}

export function buildOrderEmailSubject(order: OrderDispatchPayload): string {
  const mode = order.delivery.method === 'fair' ? 'Ritiro Fiera/Sede' : 'Corriere 24/48h';
  return `[ORDINE ${order.code}] ${order.customer.fullName} — ${mode} (${formatEuro(order.totals.total)})`;
}

export function getOrderApiBaseUrl(): string {
  const custom = (import.meta.env.VITE_ORDER_API_URL as string | undefined)?.trim();
  if (custom) return custom.replace(/\/+$/, '');
  return '/api';
}

export async function dispatchOrderToBot(payload: OrderDispatchPayload): Promise<OrderDispatchResponse> {
  const base = getOrderApiBaseUrl();
  const res = await fetch(`${base}/orders/dispatch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as OrderDispatchResponse;
  if (!res.ok && !data.orderCode) {
    throw new Error(data.error || `Errore HTTP ${res.status}`);
  }
  return data;
}
