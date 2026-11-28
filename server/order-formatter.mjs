/**
 * Shared Node.js Order Formatter for WhatsApp Group ("ORDINI") & HTML/Text Emails.
 * Keeps every order crisp, scannable, and identically structured across channels.
 */

export function formatEuro(amount) {
  const n = Number(amount) || 0;
  return `€${n.toFixed(2).replace('.', ',')}`;
}

export function normalizePhoneDigits(phone = '') {
  const digits = String(phone).replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.length === 10 && digits.startsWith('3')) return `39${digits}`;
  return digits;
}

export function formatItalianDateTime(iso) {
  try {
    return new Date(iso || Date.now()).toLocaleString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(iso || '');
  }
}

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildFormattedShippingAddress(shipping) {
  if (!shipping) return '';
  if (shipping.fullAddress && String(shipping.fullAddress).trim()) {
    return String(shipping.fullAddress).trim();
  }
  const cityLine = [
    shipping.postalCode?.trim(),
    shipping.city?.trim(),
    shipping.province?.trim() ? `(${shipping.province.trim().toUpperCase()})` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const parts = [
    shipping.street?.trim(),
    cityLine,
    shipping.country?.trim() && shipping.country.trim() !== 'Italia' ? shipping.country.trim() : '',
  ].filter(Boolean);
  return parts.join(', ');
}

export function buildOrderEmailSubject(order) {
  const mode = order.delivery?.method === 'fair' ? 'Ritiro Fiera/Sede' : 'Corriere 24/48h';
  const fullName = order.customer?.fullName || 'Cliente';
  return `[ORDINE ${order.code}] ${fullName} — ${mode} (${formatEuro(order.totals?.total)})`;
}

export function formatOrderForWhatsApp(order) {
  const dateStr = formatItalianDateTime(order.createdAt);
  const fullAddr = buildFormattedShippingAddress(order.delivery?.shipping);
  const customerWaDigits = normalizePhoneDigits(order.customer?.phone);
  const items = Array.isArray(order.items) ? order.items : [];
  const totalQty = items.reduce((acc, i) => acc + (Number(i.quantity) || 0), 0);

  const itemLines = items.map((item, idx) => {
    const variantPart = item.variantLabel ? ` [${item.variantLabel}]` : '';
    const unitHint = item.quantity > 1 ? ` (${formatEuro(item.unitPrice)} cad.)` : '';
    const sciLine = item.scientificName ? `\n   _${item.scientificName}_` : '';
    return `${idx + 1}. *${item.quantity}× ${item.name}${variantPart}*${sciLine}\n   Subtotale: *${formatEuro(item.lineTotal)}*${unitHint}`;
  });

  const deliveryLines =
    order.delivery?.method === 'fair'
      ? [
          `• *Metodo:* Ritiro a Mano / Fiera`,
          `• *Evento / Sede:* ${order.delivery?.fairChoice || 'Ritiro in Sede — Rimini'}`,
        ]
      : [
          `• *Metodo:* Corriere Termico 24/48h (Box + Heat/Icepack)`,
          `• *Indirizzo Spedizione:* ${fullAddr || 'Da confermare con il cliente'}`,
          ...(order.delivery?.nextDepartureLabel
            ? [`• *Finestra Partenza:* ${order.delivery.nextDepartureLabel}`]
            : []),
        ];

  const economicLines = [
    `• Subtotale articoli: ${formatEuro(order.totals?.subtotal)}`,
    `• Spedizione: ${Number(order.totals?.shippingCost) === 0 ? '*GRATUITA*' : formatEuro(order.totals?.shippingCost)}`,
    `• *TOTALE ORDINE: ${formatEuro(order.totals?.total)}*`,
  ];

  if (order.delivery?.method === 'fair' && Number(order.totals?.depositAmount) > 0) {
    economicLines.push(
      `• Caparra prenotazione (${order.totals?.depositPercent ?? 50}%): *${formatEuro(order.totals.depositAmount)}*`,
    );
    if (order.totals?.balanceAtPickup !== undefined) {
      economicLines.push(`• Saldo al ritiro: ${formatEuro(order.totals.balanceAtPickup)}`);
    }
  }

  const brandName = order.brandName || "Castro's Exotics";
  const sections = [
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `🦎 *NUOVO ORDINE — ${brandName.toUpperCase()}*`,
    `📋 Codice: \`${order.code}\``,
    `🕒 Data: ${dateStr}`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    '',
    `👤 *DATI CLIENTE*`,
    `• *Nome e Cognome:* ${order.customer?.fullName || 'Non indicato'}`,
    `• *Telefono / WA:* ${order.customer?.phone || 'Non indicato'}`,
    `• *Email:* ${order.customer?.email || 'Non indicata'}`,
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

  if (order.notes && String(order.notes).trim()) {
    sections.push('', `📝 *NOTE DEL CLIENTE*`, String(order.notes).trim());
  }

  if (customerWaDigits) {
    sections.push('', `⚡ *RISPONDI AL CLIENTE SU WHATSAPP*`, `https://wa.me/${customerWaDigits}`);
  }

  sections.push(`━━━━━━━━━━━━━━━━━━━━━━`);
  return sections.join('\n');
}

export function formatOrderForEmailText(order) {
  const dateStr = formatItalianDateTime(order.createdAt);
  const fullAddr = buildFormattedShippingAddress(order.delivery?.shipping);
  const items = Array.isArray(order.items) ? order.items : [];
  const totalQty = items.reduce((acc, i) => acc + (Number(i.quantity) || 0), 0);
  const brandName = order.brandName || "Castro's Exotics";

  const itemLines = items.map((item, idx) => {
    const variantPart = item.variantLabel ? ` (${item.variantLabel})` : '';
    const sciPart = item.scientificName ? ` [${item.scientificName}]` : '';
    const unitPart = item.quantity > 1 ? ` — ${formatEuro(item.unitPrice)} cad.` : '';
    return `  ${idx + 1}. ${item.quantity}x ${item.name}${variantPart}${sciPart}  ->  ${formatEuro(item.lineTotal)}${unitPart}`;
  });

  const lines = [
    `============================================================`,
    `NUOVO ORDINE / PRENOTAZIONE — ${brandName.toUpperCase()}`,
    `Codice Ordine : ${order.code}`,
    `Data e Ora    : ${dateStr}`,
    `============================================================`,
    '',
    `1. DATI CLIENTE`,
    `------------------------------------------------------------`,
    `Nome e Cognome : ${order.customer?.fullName || 'Non indicato'}`,
    `Telefono / WA  : ${order.customer?.phone || 'Non indicato'}`,
    `Email          : ${order.customer?.email || 'Non indicata'}`,
    '',
    `2. METODO DI SPEDIZIONE / RITIRO`,
    `------------------------------------------------------------`,
    `Modalita       : ${
      order.delivery?.method === 'fair'
        ? 'Ritiro a Mano / Fiera'
        : 'Corriere Termico 24/48h (Box + Heat/Icepack)'
    }`,
    order.delivery?.method === 'fair'
      ? `Fiera / Sede   : ${order.delivery?.fairChoice || 'Ritiro in Sede — Rimini'}`
      : `Indirizzo      : ${fullAddr || 'Da confermare con il cliente'}`,
    ...(order.delivery?.method === 'shipping' && order.delivery?.nextDepartureLabel
      ? [`Partenza stim. : ${order.delivery.nextDepartureLabel}`]
      : []),
    '',
    `3. ARTICOLI ORDINATI (${totalQty})`,
    `------------------------------------------------------------`,
    ...itemLines,
    '',
    `4. RIEPILOGO ECONOMICO`,
    `------------------------------------------------------------`,
    `Subtotale      : ${formatEuro(order.totals?.subtotal)}`,
    `Spedizione     : ${Number(order.totals?.shippingCost) === 0 ? 'GRATUITA' : formatEuro(order.totals?.shippingCost)}`,
    `TOTALE ORDINE  : ${formatEuro(order.totals?.total)}`,
  ];

  if (order.delivery?.method === 'fair' && Number(order.totals?.depositAmount) > 0) {
    lines.push(`Caparra (${order.totals?.depositPercent ?? 50}%)  : ${formatEuro(order.totals.depositAmount)}`);
    if (order.totals?.balanceAtPickup !== undefined) {
      lines.push(`Saldo ritiro   : ${formatEuro(order.totals.balanceAtPickup)}`);
    }
  }

  if (order.notes && String(order.notes).trim()) {
    lines.push(
      '',
      `5. NOTE DEL CLIENTE`,
      `------------------------------------------------------------`,
      String(order.notes).trim(),
    );
  }

  lines.push('', `============================================================`);
  return lines.join('\n');
}

export function formatOrderForEmailHtml(order) {
  const dateStr = escapeHtml(formatItalianDateTime(order.createdAt));
  const fullAddr = buildFormattedShippingAddress(order.delivery?.shipping);
  const customerWaDigits = normalizePhoneDigits(order.customer?.phone);
  const items = Array.isArray(order.items) ? order.items : [];
  const totalQty = items.reduce((acc, i) => acc + (Number(i.quantity) || 0), 0);
  const brandName = escapeHtml(order.brandName || "Castro's Exotics");
  const isFair = order.delivery?.method === 'fair';

  const itemRowsHtml = items
    .map(
      (item) => `
      <tr>
        <td style="padding:11px 12px;border-bottom:1px solid #eceef2;font-weight:700;color:#111827;width:54px;text-align:center;">${escapeHtml(String(item.quantity))}×</td>
        <td style="padding:11px 12px;border-bottom:1px solid #eceef2;color:#111827;">
          <div style="font-weight:600;font-size:14px;">${escapeHtml(item.name)}${item.variantLabel ? ` <span style="color:#b91c1c;font-weight:600;">[${escapeHtml(item.variantLabel)}]</span>` : ''}</div>
          ${item.scientificName ? `<div style="font-size:12px;color:#6b7280;font-style:italic;margin-top:2px;">${escapeHtml(item.scientificName)}</div>` : ''}
        </td>
        <td style="padding:11px 12px;border-bottom:1px solid #eceef2;text-align:right;color:#4b5563;white-space:nowrap;font-size:13px;">${escapeHtml(formatEuro(item.unitPrice))}</td>
        <td style="padding:11px 12px;border-bottom:1px solid #eceef2;text-align:right;font-weight:700;color:#111827;white-space:nowrap;font-size:14px;">${escapeHtml(formatEuro(item.lineTotal))}</td>
      </tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Ordine ${escapeHtml(order.code)}</title>
</head>
<body style="margin:0;padding:24px 12px;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;box-shadow:0 8px 28px rgba(0,0,0,0.06);">
    <!-- Header -->
    <tr>
      <td style="background:#0a0a0e;padding:22px 26px;border-bottom:3px solid #d90404;">
        <div style="font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#f87171;font-weight:700;">${brandName} • GESTIONE ORDINI</div>
        <div style="margin-top:6px;font-size:22px;font-weight:800;color:#ffffff;">Nuovo Ordine <span style="color:#fca5a5;">${escapeHtml(order.code)}</span></div>
        <div style="margin-top:4px;font-size:12px;color:#9ca3af;">Ricevuto il ${dateStr}</div>
      </td>
    </tr>

    <!-- Customer & Delivery Cards -->
    <tr>
      <td style="padding:22px 26px 12px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;">
          <tr>
            <td style="padding:16px 18px;">
              <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#b91c1c;font-weight:700;margin-bottom:10px;">1. Dati Cliente</div>
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="font-size:14px;line-height:1.55;">
                <tr>
                  <td style="color:#6b7280;width:140px;padding:3px 0;">Nome e Cognome:</td>
                  <td style="font-weight:700;color:#111827;padding:3px 0;">${escapeHtml(order.customer?.fullName || 'Non indicato')}</td>
                </tr>
                <tr>
                  <td style="color:#6b7280;padding:3px 0;">Telefono / WA:</td>
                  <td style="font-weight:600;color:#111827;padding:3px 0;">${escapeHtml(order.customer?.phone || 'Non indicato')}</td>
                </tr>
                <tr>
                  <td style="color:#6b7280;padding:3px 0;">Email:</td>
                  <td style="padding:3px 0;"><a href="mailto:${escapeHtml(order.customer?.email || '')}" style="color:#b91c1c;text-decoration:none;font-weight:600;">${escapeHtml(order.customer?.email || 'Non indicata')}</a></td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <tr>
      <td style="padding:8px 26px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:${isFair ? '#fffbeb' : '#ecfdf5'};border:1px solid ${isFair ? '#fcd34d' : '#6ee7b7'};border-radius:10px;">
          <tr>
            <td style="padding:16px 18px;">
              <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:${isFair ? '#b45309' : '#047857'};font-weight:700;margin-bottom:8px;">2. Metodo di Spedizione / Ritiro</div>
              <div style="font-size:15px;font-weight:700;color:#111827;margin-bottom:4px;">
                ${isFair ? 'Ritiro a Mano / Fiera' : 'Corriere Termico 24/48h (Box Isolante + Heat/Icepack)'}
              </div>
              <div style="font-size:14px;color:#374151;line-height:1.5;">
                ${
                  isFair
                    ? `<strong>Evento / Sede:</strong> ${escapeHtml(order.delivery?.fairChoice || 'Ritiro in Sede — Rimini')}`
                    : `<strong>Indirizzo di Spedizione:</strong> ${escapeHtml(fullAddr || 'Da confermare con il cliente')}`
                }
              </div>
              ${
                !isFair && order.delivery?.nextDepartureLabel
                  ? `<div style="margin-top:6px;font-size:12px;color:#047857;font-weight:600;">Finestra partenza stimata: ${escapeHtml(order.delivery.nextDepartureLabel)}</div>`
                  : ''
              }
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Items Table -->
    <tr>
      <td style="padding:6px 26px 16px;">
        <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#6b7280;font-weight:700;margin-bottom:10px;">3. Articoli Ordinati (${totalQty})</div>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #e5e7eb;border-radius:10px;border-collapse:separate;overflow:hidden;">
          <thead>
            <tr style="background:#f9fafb;">
              <th style="padding:10px 12px;font-size:11px;text-transform:uppercase;color:#6b7280;text-align:center;border-bottom:1px solid #e5e7eb;">Qtà</th>
              <th style="padding:10px 12px;font-size:11px;text-transform:uppercase;color:#6b7280;text-align:left;border-bottom:1px solid #e5e7eb;">Prodotto / Specie</th>
              <th style="padding:10px 12px;font-size:11px;text-transform:uppercase;color:#6b7280;text-align:right;border-bottom:1px solid #e5e7eb;">Unit.</th>
              <th style="padding:10px 12px;font-size:11px;text-transform:uppercase;color:#6b7280;text-align:right;border-bottom:1px solid #e5e7eb;">Totale</th>
            </tr>
          </thead>
          <tbody>
            ${itemRowsHtml}
          </tbody>
        </table>
      </td>
    </tr>

    <!-- Economic Summary -->
    <tr>
      <td style="padding:0 26px 18px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#0a0a0e;color:#ffffff;border-radius:10px;">
          <tr>
            <td style="padding:16px 20px;">
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="font-size:14px;">
                <tr>
                  <td style="color:#d1d5db;padding:4px 0;">Subtotale articoli</td>
                  <td style="text-align:right;color:#ffffff;padding:4px 0;">${escapeHtml(formatEuro(order.totals?.subtotal))}</td>
                </tr>
                <tr>
                  <td style="color:#d1d5db;padding:4px 0;">Spedizione</td>
                  <td style="text-align:right;color:${Number(order.totals?.shippingCost) === 0 ? '#34d399' : '#ffffff'};font-weight:700;padding:4px 0;">${
                    Number(order.totals?.shippingCost) === 0 ? 'GRATUITA' : escapeHtml(formatEuro(order.totals?.shippingCost))
                  }</td>
                </tr>
                <tr>
                  <td style="padding-top:10px;border-top:1px solid #27272a;font-size:16px;font-weight:800;color:#ffffff;">TOTALE ORDINE</td>
                  <td style="padding-top:10px;border-top:1px solid #27272a;text-align:right;font-size:20px;font-weight:800;color:#fca5a5;">${escapeHtml(formatEuro(order.totals?.total))}</td>
                </tr>
                ${
                  isFair && Number(order.totals?.depositAmount) > 0
                    ? `<tr>
                  <td style="padding-top:8px;font-size:13px;color:#fcd34d;">Caparra prenotazione (${escapeHtml(String(order.totals?.depositPercent ?? 50))}%)</td>
                  <td style="padding-top:8px;text-align:right;font-size:14px;font-weight:700;color:#fcd34d;">${escapeHtml(formatEuro(order.totals.depositAmount))}</td>
                </tr>`
                    : ''
                }
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    ${
      order.notes && String(order.notes).trim()
        ? `<tr>
      <td style="padding:0 26px 18px;">
        <div style="background:#f9fafb;border-left:4px solid #d90404;border-radius:6px;padding:12px 16px;">
          <div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#6b7280;font-weight:700;margin-bottom:4px;">Note del Cliente</div>
          <div style="font-size:14px;color:#111827;white-space:pre-line;">${escapeHtml(String(order.notes).trim())}</div>
        </div>
      </td>
    </tr>`
        : ''
    }

    ${
      customerWaDigits
        ? `<tr>
      <td style="padding:0 26px 24px;text-align:center;">
        <a href="https://wa.me/${escapeHtml(customerWaDigits)}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:700;font-size:14px;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Rispondi su WhatsApp al Cliente (${escapeHtml(order.customer?.phone || '')})
        </a>
      </td>
    </tr>`
        : ''
    }
  </table>
</body>
</html>`;
}
