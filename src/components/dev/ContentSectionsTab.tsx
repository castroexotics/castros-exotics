import React, { useState } from 'react';
import { ChevronDown, ChevronRight, ImagePlus, Plus, Search, Trash2 } from 'lucide-react';
import type { FairEvent, MacroCategoryId, ReviewItem } from '../../data/catalog';
import { useSiteContent } from '../../context/SiteContentContext';

interface AccordionProps {
  id: string;
  title: string;
  subtitle?: string;
  searchQuery?: string;
  openId: string | null;
  onToggle: (id: string) => void;
  children: React.ReactNode;
}

const Accordion: React.FC<AccordionProps> = ({ id, title, subtitle, searchQuery, openId, onToggle, children }) => {
  const q = (searchQuery || '').trim().toLowerCase();
  if (q && !`${title} ${subtitle || ''} ${id}`.toLowerCase().includes(q)) {
    return null;
  }
  const isOpen = openId === id;
  return (
    <div className={`dev-accordion ${isOpen ? 'open' : ''}`}>
      <button type="button" className="dev-accordion-head" onClick={() => onToggle(id)}>
        <div>
          <div className="dev-accordion-title">{title}</div>
          {subtitle && <div className="dev-accordion-sub">{subtitle}</div>}
        </div>
        {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
      </button>
      {isOpen && <div className="dev-accordion-body">{children}</div>}
    </div>
  );
};

export const ContentSectionsTab: React.FC = () => {
  const { content, setByPath, updateContent, openImagePicker } = useSiteContent();
  const [openSection, setOpenSection] = useState<string | null>('hero');
  const [sectionSearch, setSectionSearch] = useState('');
  const [newBloodline, setNewBloodline] = useState('');

  const toggle = (id: string) => setOpenSection((prev) => (prev === id ? null : id));

  const renderTextField = (label: string, path: string, value: string, multiline = false) => (
    <div className="dev-field">
      <label className="dev-label">{label}</label>
      {multiline ? (
        <textarea
          rows={3}
          className="dev-textarea"
          value={value}
          onChange={(e) => setByPath(path, e.target.value)}
        />
      ) : (
        <input
          type="text"
          className="field-input dev-input-sm"
          value={value}
          onChange={(e) => setByPath(path, e.target.value)}
        />
      )}
    </div>
  );

  const renderImageField = (label: string, path: string, currentUrl: string) => (
    <div className="dev-image-field">
      <img src={currentUrl || '/assets/logo.png'} alt={label} className="dev-image-preview" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div className="dev-label">{label}</div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() =>
            openImagePicker({
              label,
              currentUrl,
              onSelect: (newUrl) => setByPath(path, newUrl),
            })
          }
        >
          <ImagePlus size={13} /> Carica / Scegli Foto
        </button>
        <input
          type="text"
          className="field-input dev-input-sm"
          value={currentUrl}
          onChange={(e) => setByPath(path, e.target.value)}
        />
      </div>
    </div>
  );

  const addFair = () => {
    const fresh: FairEvent = {
      id: `fiera-${Date.now().toString(36)}`,
      name: 'Nuova Fiera',
      date: '2026',
      location: 'Italia',
      status: 'soon',
      highlight: false,
      description: 'Dettagli prenotazione e ritiro a mano in fiera.',
    };
    updateContent((site) => ({ ...site, fairs: [...site.fairs, fresh] }));
  };

  const deleteFair = (idx: number) => {
    updateContent((site) => ({
      ...site,
      fairs: site.fairs.filter((_, i) => i !== idx),
    }));
  };

  const addReview = () => {
    const fresh: ReviewItem = {
      id: `rev-${Date.now().toString(36)}`,
      author: 'Nuovo Cliente',
      rating: 5,
      date: 'Recensione Google verificata',
      text: 'Esperienza fantastica con Castro’s Exotics!',
      verifiedItem: 'Acquisto verificato',
    };
    updateContent((site) => ({ ...site, reviews: [...site.reviews, fresh] }));
  };

  const deleteReview = (idx: number) => {
    updateContent((site) => ({
      ...site,
      reviews: site.reviews.filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="dev-form-stack">
      <div className="search-input-wrap">
        <Search size={14} />
        <input
          type="search"
          className="field-input dev-input-sm"
          placeholder="Filtra sezioni (es. Hero, Fiere, Spedizioni, Chi Siamo, Footer)..."
          value={sectionSearch}
          onChange={(e) => setSectionSearch(e.target.value)}
        />
      </div>

      {/* 1. Navbar & Brand */}
      <Accordion
        id="navbar"
        title="Barra Annunci & Brand"
        subtitle="Annuncio top IT/EN, logo, nome e sottotitolo"
        searchQuery={sectionSearch}
        openId={openSection}
        onToggle={toggle}
      >
        {renderImageField('Logo del Sito', 'brand.logoImage', content.brand.logoImage)}
        {renderTextField('Nome Brand', 'brand.name', content.brand.name)}
        {renderTextField('Tagline', 'brand.tagline', content.brand.tagline)}
        {renderTextField('Sottotitolo Logo (Header)', 'brand.wordmarkSubtitle', content.brand.wordmarkSubtitle)}
        {renderTextField('Barra Annunci (IT)', 'navbar.announcementIt', content.navbar.announcementIt, true)}
        {renderTextField('Barra Annunci (EN)', 'navbar.announcementEn', content.navbar.announcementEn, true)}
        <div className="dev-grid-2">
          {renderTextField('CTA Annuncio (IT)', 'navbar.announcementCtaIt', content.navbar.announcementCtaIt)}
          {renderTextField('CTA Annuncio (EN)', 'navbar.announcementCtaEn', content.navbar.announcementCtaEn)}
        </div>
      </Accordion>

      {/* 2. Hero */}
      <Accordion
        id="hero"
        title="Sezione Hero & Trust Badges"
        subtitle="Sfondo, titoli IT/EN, bottoni e 4 badge fiducia"
        openId={openSection}
        searchQuery={sectionSearch}
        onToggle={toggle}
      >
        {renderImageField('Immagine Sfondo Hero', 'hero.backgroundImage', content.hero.backgroundImage)}
        <div className="dev-grid-2">
          {renderTextField('Eyebrow (IT)', 'hero.eyebrowIt', content.hero.eyebrowIt)}
          {renderTextField('Eyebrow (EN)', 'hero.eyebrowEn', content.hero.eyebrowEn)}
        </div>
        <div className="dev-grid-2">
          {renderTextField('Titolo Riga 1 (IT)', 'hero.titleLine1It', content.hero.titleLine1It)}
          {renderTextField('Titolo Riga 2 (IT)', 'hero.titleLine2It', content.hero.titleLine2It)}
        </div>
        <div className="dev-grid-2">
          {renderTextField('Titolo Riga 1 (EN)', 'hero.titleLine1En', content.hero.titleLine1En)}
          {renderTextField('Titolo Riga 2 (EN)', 'hero.titleLine2En', content.hero.titleLine2En)}
        </div>
        {renderTextField('Descrizione Hero (IT)', 'hero.descIt', content.hero.descIt, true)}
        {renderTextField('Descrizione Hero (EN)', 'hero.descEn', content.hero.descEn, true)}
        <div className="dev-grid-2">
          {renderTextField('Bottone Primario (IT)', 'hero.ctaPrimaryIt', content.hero.ctaPrimaryIt)}
          {renderTextField('Bottone Secondario (IT)', 'hero.ctaSecondaryIt', content.hero.ctaSecondaryIt)}
        </div>
        <div className="dev-grid-2">
          {renderTextField('Bottone Primario (EN)', 'hero.ctaPrimaryEn', content.hero.ctaPrimaryEn)}
          {renderTextField('Bottone Secondario (EN)', 'hero.ctaSecondaryEn', content.hero.ctaSecondaryEn)}
        </div>
        <div className="dev-divider" />
        <div className="dev-card-title">Targhetta Emblema Destra</div>
        {renderTextField('Etichetta', 'hero.specPlateLabel', content.hero.specPlateLabel)}
        {renderTextField('Titolo', 'hero.specPlateTitle', content.hero.specPlateTitle)}
        {renderTextField('Sottotitolo', 'hero.specPlateMeta', content.hero.specPlateMeta, true)}
        <div className="dev-divider" />
        <div className="dev-card-title">4 Badge Trust Strip</div>
        {content.hero.trustItems.map((item, idx) => (
          <div key={item.id} className="dev-grid-2">
            {renderTextField(`Badge ${idx + 1} Titolo`, `hero.trustItems.${idx}.label`, item.label)}
            {renderTextField(`Badge ${idx + 1} Sottotitolo`, `hero.trustItems.${idx}.sub`, item.sub)}
          </div>
        ))}
      </Accordion>

      {/* 3. Collezioni Bento */}
      <Accordion
        id="bento"
        title="Collezioni (Griglia Bento)"
        subtitle="Intestazione e card categorie con immagini"
        openId={openSection}
        searchQuery={sectionSearch}
        onToggle={toggle}
      >
        {renderTextField('Eyebrow', 'bento.eyebrow', content.bento.eyebrow)}
        {renderTextField('Titolo Sezione', 'bento.title', content.bento.title)}
        {renderTextField('Sottotitolo', 'bento.subtitle', content.bento.subtitle, true)}
        {renderTextField('Testo CTA Card', 'bento.ctaLabel', content.bento.ctaLabel)}
        {content.bento.items.map((item, idx) => (
          <div key={`${item.id}-${idx}`} className="dev-sub-card">
            <div className="dev-card-title">Card #{idx + 1}: {item.title}</div>
            {renderImageField('Immagine Card', `bento.items.${idx}.image`, item.image)}
            <div className="dev-grid-2">
              {renderTextField('Tag', `bento.items.${idx}.tag`, item.tag)}
              <div className="dev-field">
                <label className="dev-label">Macro-categoria Target</label>
                <select
                  className="field-select dev-input-sm"
                  value={item.id}
                  onChange={(e) => {
                    const val = e.target.value as MacroCategoryId | 'galleria';
                    setByPath(`bento.items.${idx}.id`, val);
                    setByPath(`bento.items.${idx}.targetSection`, val === 'galleria' ? 'galleria' : undefined);
                  }}
                >
                  {content.macroCategories.map((m) => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                  <option value="galleria">Galleria (Allevamento &amp; Fiere)</option>
                </select>
              </div>
            </div>
            {renderTextField('Titolo Card', `bento.items.${idx}.title`, item.title)}
            {renderTextField('Descrizione', `bento.items.${idx}.subtitle`, item.subtitle, true)}
          </div>
        ))}
      </Accordion>

      {/* 4. Catalogo & Substrati Banner */}
      <Accordion
        id="substrati"
        title="Intestazione Catalogo & Banner Substrati"
        subtitle="Titoli catalogo e banner visuale linea bioattiva"
        openId={openSection}
        searchQuery={sectionSearch}
        onToggle={toggle}
      >
        {renderTextField('Catalogo Eyebrow', 'catalogSection.eyebrow', content.catalogSection.eyebrow)}
        {renderTextField('Catalogo Titolo', 'catalogSection.title', content.catalogSection.title)}
        <div className="dev-divider" />
        {renderImageField('Immagine Banner Substrati', 'substratesBanner.visualImage', content.substratesBanner.visualImage)}
        {renderTextField('Substrati Eyebrow', 'substratesBanner.eyebrow', content.substratesBanner.eyebrow)}
        {renderTextField('Substrati Titolo', 'substratesBanner.title', content.substratesBanner.title)}
        {renderTextField('CTA Bottone', 'substratesBanner.ctaLabel', content.substratesBanner.ctaLabel)}
        {renderTextField('Tag Visual', 'substratesBanner.visualTag', content.substratesBanner.visualTag)}
        {renderTextField('Titolo Visual', 'substratesBanner.visualTitle', content.substratesBanner.visualTitle)}
        {renderTextField('Descrizione Visual', 'substratesBanner.visualDesc', content.substratesBanner.visualDesc, true)}
      </Accordion>

      {/* 5. Spedizioni & LAG */}
      <Accordion
        id="shipping"
        title="Spedizioni, Tariffe & Protocollo LAG"
        subtitle="Testi informativi, soglie € e finestra termica"
        openId={openSection}
        searchQuery={sectionSearch}
        onToggle={toggle}
      >
        {renderTextField('Eyebrow', 'shippingSection.eyebrow', content.shippingSection.eyebrow)}
        {renderTextField('Titolo', 'shippingSection.title', content.shippingSection.title)}
        {renderTextField('Sottotitolo', 'shippingSection.subtitle', content.shippingSection.subtitle, true)}

        <div className="dev-grid-2">
          <div className="dev-field">
            <label className="dev-label">Tariffa Fissa (€)</label>
            <input
              type="number"
              className="field-input dev-input-sm"
              value={content.brand.shipping.flatRate}
              onChange={(e) => setByPath('brand.shipping.flatRate', Number(e.target.value) || 0)}
            />
          </div>
          <div className="dev-field">
            <label className="dev-label">Spedizione Gratis da (€)</label>
            <input
              type="number"
              className="field-input dev-input-sm"
              value={content.brand.shipping.freeThreshold}
              onChange={(e) => setByPath('brand.shipping.freeThreshold', Number(e.target.value) || 0)}
            />
          </div>
          <div className="dev-field">
            <label className="dev-label">Ordine Minimo (€)</label>
            <input
              type="number"
              className="field-input dev-input-sm"
              value={content.brand.shipping.minOrder}
              onChange={(e) => setByPath('brand.shipping.minOrder', Number(e.target.value) || 0)}
            />
          </div>
          <div className="dev-field">
            <label className="dev-label">Caparra Fiera (%)</label>
            <input
              type="number"
              className="field-input dev-input-sm"
              value={content.brand.shipping.depositPercent}
              onChange={(e) => setByPath('brand.shipping.depositPercent', Number(e.target.value) || 0)}
            />
          </div>
          <div className="dev-field">
            <label className="dev-label">LAG Temp Min (°C)</label>
            <input
              type="number"
              className="field-input dev-input-sm"
              value={content.brand.shipping.lagMinTemp}
              onChange={(e) => setByPath('brand.shipping.lagMinTemp', Number(e.target.value) || 0)}
            />
          </div>
          <div className="dev-field">
            <label className="dev-label">LAG Temp Max (°C)</label>
            <input
              type="number"
              className="field-input dev-input-sm"
              value={content.brand.shipping.lagMaxTemp}
              onChange={(e) => setByPath('brand.shipping.lagMaxTemp', Number(e.target.value) || 0)}
            />
          </div>
        </div>

        <div className="dev-divider" />
        {content.shippingSection.cards.map((card, idx) => (
          <div key={card.id} className="dev-sub-card">
            {renderTextField(`Card ${idx + 1} Titolo`, `shippingSection.cards.${idx}.title`, card.title)}
            {renderTextField(`Card ${idx + 1} Testo`, `shippingSection.cards.${idx}.text`, card.text, true)}
          </div>
        ))}
      </Accordion>

      {/* 6. Chi Siamo */}
      <Accordion
        id="about"
        title="Chi Siamo, Foto, Pilastri & Linee Genetiche"
        subtitle="Foto fondatore, storia, citazione, 3 principi e badge breeder"
        openId={openSection}
        searchQuery={sectionSearch}
        onToggle={toggle}
      >
        {renderImageField('Foto Sezione Chi Siamo', 'aboutSection.image', content.aboutSection.image || '/assets/chi-siamo-castro-mantova.jpg')}
        {renderTextField('Badge Luogo Foto', 'aboutSection.imageBadge', content.aboutSection.imageBadge || 'EXOTICS PET SHOW · MANTOVA')}
        <div className="dev-grid-2">
          {renderTextField('Nome Fondatore', 'aboutSection.founderName', content.aboutSection.founderName || 'Alessandro Castro')}
          {renderTextField('Ruolo / Città', 'aboutSection.founderRole', content.aboutSection.founderRole || 'Fondatore & Allevatore · Rimini')}
        </div>
        {renderTextField('Eyebrow', 'aboutSection.eyebrow', content.aboutSection.eyebrow)}
        {renderTextField('Titolo', 'aboutSection.title', content.aboutSection.title)}
        {renderTextField('Testo Introduttivo', 'aboutSection.intro', content.aboutSection.intro, true)}
        {renderTextField('Citazione Fondatore', 'aboutSection.quote', content.aboutSection.quote || '', true)}

        {content.aboutSection.pillars.map((p, idx) => (
          <div key={idx} className="dev-sub-card">
            <div className="dev-grid-2">
              {renderTextField(`Pilastro ${idx + 1} Numero`, `aboutSection.pillars.${idx}.num`, p.num)}
              {renderTextField(`Pilastro ${idx + 1} Titolo`, `aboutSection.pillars.${idx}.title`, p.title)}
            </div>
            {renderTextField(`Pilastro ${idx + 1} Testo`, `aboutSection.pillars.${idx}.text`, p.text, true)}
          </div>
        ))}

        <div className="dev-divider" />
        {renderTextField('Etichetta Linee Genetiche', 'aboutSection.bloodlinesLabel', content.aboutSection.bloodlinesLabel)}
        <div className="dev-badge-list">
          {content.aboutSection.bloodlines.map((line, idx) => (
            <span key={`${line}-${idx}`} className="dev-tag-chip">
              {line}
              <button
                type="button"
                onClick={() =>
                  updateContent((site) => ({
                    ...site,
                    aboutSection: {
                      ...site.aboutSection,
                      bloodlines: site.aboutSection.bloodlines.filter((_, i) => i !== idx),
                    },
                  }))
                }
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <input
            type="text"
            className="field-input dev-input-sm"
            style={{ flex: 1 }}
            placeholder="Aggiungi linea genetica..."
            value={newBloodline}
            onChange={(e) => setNewBloodline(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              if (!newBloodline.trim()) return;
              updateContent((site) => ({
                ...site,
                aboutSection: {
                  ...site.aboutSection,
                  bloodlines: [...site.aboutSection.bloodlines, newBloodline.trim()],
                },
              }));
              setNewBloodline('');
            }}
          >
            <Plus size={14} /> Aggiungi
          </button>
        </div>
      </Accordion>

      {/* 7. Fiere 2026 */}
      <Accordion
        id="fairs"
        title={`Calendario Fiere (${content.fairs.length})`}
        subtitle="Aggiungi, modifica o rimuovi date ed eventi"
        openId={openSection}
        searchQuery={sectionSearch}
        onToggle={toggle}
      >
        {renderTextField('Eyebrow', 'fairsSection.eyebrow', content.fairsSection.eyebrow)}
        {renderTextField('Titolo', 'fairsSection.title', content.fairsSection.title)}
        {renderTextField('Sottotitolo', 'fairsSection.subtitle', content.fairsSection.subtitle, true)}

        <button type="button" className="btn btn-outline btn-sm" onClick={addFair}>
          <Plus size={14} /> Aggiungi Fiera
        </button>

        {content.fairs.map((fair, idx) => (
          <div key={fair.id} className="dev-sub-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="dev-card-title" style={{ margin: 0 }}>{fair.name}</div>
              <button type="button" className="dev-mini-icon dev-btn-danger" onClick={() => deleteFair(idx)}>
                <Trash2 size={13} />
              </button>
            </div>
            <div className="dev-grid-2">
              {renderTextField('Nome Fiera', `fairs.${idx}.name`, fair.name)}
              {renderTextField('Data', `fairs.${idx}.date`, fair.date)}
            </div>
            <div className="dev-grid-2">
              {renderTextField('Luogo', `fairs.${idx}.location`, fair.location)}
              <div className="dev-field">
                <label className="dev-label">Stato</label>
                <select
                  className="field-select dev-input-sm"
                  value={fair.status}
                  onChange={(e) => setByPath(`fairs.${idx}.status`, e.target.value)}
                >
                  <option value="open">Prenotazioni Aperte</option>
                  <option value="soon">In Programma</option>
                  <option value="international">EU Expo</option>
                </select>
              </div>
            </div>
            <label className="dev-check">
              <input
                type="checkbox"
                checked={Boolean(fair.highlight)}
                onChange={(e) => setByPath(`fairs.${idx}.highlight`, e.target.checked)}
              />
              <span>Evidenzia card (bordo crimson + bottone primario)</span>
            </label>
            {renderTextField('Descrizione', `fairs.${idx}.description`, fair.description, true)}
          </div>
        ))}
      </Accordion>

      {/* 8. Recensioni & YouTube */}
      <Accordion
        id="reviews"
        title={`Recensioni Google (${content.reviews.length}) & YouTube`}
        subtitle="Voto, testimonianze clienti e banner YouTube"
        openId={openSection}
        searchQuery={sectionSearch}
        onToggle={toggle}
      >
        <div className="dev-grid-2">
          <div className="dev-field">
            <label className="dev-label">Valutazione Media (es. 4.9)</label>
            <input
              type="number"
              step="0.1"
              min="1"
              max="5"
              className="field-input dev-input-sm"
              value={content.brand.rating}
              onChange={(e) => setByPath('brand.rating', parseFloat(e.target.value) || 5)}
            />
          </div>
          <div className="dev-field">
            <label className="dev-label">Totale Recensioni Google</label>
            <input
              type="number"
              min="0"
              className="field-input dev-input-sm"
              value={content.brand.reviewsCount}
              onChange={(e) => setByPath('brand.reviewsCount', parseInt(e.target.value, 10) || 0)}
            />
          </div>
        </div>
        {renderTextField('Badge Recensioni', 'reviewsSection.subtitleBadge', content.reviewsSection.subtitleBadge)}
        {renderTextField(
          'Link Scheda / Scrivi Recensione Google',
          'brand.googleReviewsUrl',
          content.brand.googleReviewsUrl ?? '',
        )}

        <button type="button" className="btn btn-outline btn-sm" onClick={addReview}>
          <Plus size={14} /> Aggiungi Recensione
        </button>

        {content.reviews.map((rev, idx) => (
          <div key={rev.id} className="dev-sub-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="dev-card-title" style={{ margin: 0 }}>{rev.author}</div>
              <button type="button" className="dev-mini-icon dev-btn-danger" onClick={() => deleteReview(idx)}>
                <Trash2 size={13} />
              </button>
            </div>
            <div className="dev-grid-2">
              {renderTextField('Autore', `reviews.${idx}.author`, rev.author)}
              {renderTextField('Articolo Verificato', `reviews.${idx}.verifiedItem`, rev.verifiedItem)}
            </div>
            {renderTextField('Testo Recensione', `reviews.${idx}.text`, rev.text, true)}
          </div>
        ))}

        <div className="dev-divider" />
        <div className="dev-card-title">Banner Canale YouTube</div>
        {renderTextField('Eyebrow YouTube', 'youtubeStrip.eyebrow', content.youtubeStrip.eyebrow)}
        {renderTextField('Titolo YouTube', 'youtubeStrip.title', content.youtubeStrip.title)}
        {renderTextField('Descrizione YouTube', 'youtubeStrip.desc', content.youtubeStrip.desc, true)}
        {renderTextField('Testo Bottone', 'youtubeStrip.ctaLabel', content.youtubeStrip.ctaLabel)}
      </Accordion>

      {/* 9. Contatti, Social & Footer */}
      <Accordion
        id="footer"
        title="Contatti, Social & Footer"
        subtitle="WhatsApp, Email, indirizzo sede, link social e testi footer"
        openId={openSection}
        searchQuery={sectionSearch}
        onToggle={toggle}
      >
        <div className="dev-grid-2">
          {renderTextField('WhatsApp (Visibile)', 'brand.whatsappNumber', content.brand.whatsappNumber)}
          {renderTextField('WhatsApp (Solo cifre link)', 'brand.whatsappDigits', content.brand.whatsappDigits)}
        </div>
        {renderTextField('Email Ordini', 'brand.emailOrders', content.brand.emailOrders)}
        {renderTextField('Indirizzo Sede', 'brand.address', content.brand.address)}
        {renderTextField('Nota Ritiro a Mano', 'brand.pickupNote', content.brand.pickupNote)}
        <div className="dev-divider" />
        {renderTextField('Instagram URL', 'brand.socials.instagram', content.brand.socials.instagram)}
        {renderTextField('YouTube URL', 'brand.socials.youtube', content.brand.socials.youtube)}
        {renderTextField('TikTok URL', 'brand.socials.tiktok', content.brand.socials.tiktok)}
        {renderTextField('Facebook URL', 'brand.socials.facebook', content.brand.socials.facebook)}
        <div className="dev-divider" />
        {renderTextField('Sottotitolo Logo Footer', 'brand.footerWordmarkSubtitle', content.brand.footerWordmarkSubtitle)}
        {renderTextField('Descrizione Footer', 'footerSection.description', content.footerSection.description, true)}
        {renderTextField('Titolo Newsletter', 'footerSection.newsletterTitle', content.footerSection.newsletterTitle)}
        {renderTextField('Descrizione Newsletter', 'footerSection.newsletterDesc', content.footerSection.newsletterDesc, true)}
        {renderTextField('Copyright', 'footerSection.copyrightSuffix', content.footerSection.copyrightSuffix)}
        {renderTextField('Avviso Bottom Bar', 'footerSection.bottomWarning', content.footerSection.bottomWarning)}
        {renderTextField(
          'Disclaimer Catalogo (Fondo Footer)',
          'footerSection.catalogDisclaimer',
          content.footerSection.catalogDisclaimer ||
            "Nota informativa — Catalogo vetrina: questo sito ha esclusivamente scopo di catalogo per dare un'idea indicativa delle disponibilità dell'allevamento e non è uno shop online. La funzione carrello è adattata unicamente per comporre e inviare una richiesta d'ordine o prenotazione su WhatsApp, e non costituisce una procedura di checkout né di pagamento online.",
          true,
        )}
      </Accordion>
    </div>
  );
};
