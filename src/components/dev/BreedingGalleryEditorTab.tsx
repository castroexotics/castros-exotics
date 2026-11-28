import React, { useState } from 'react';
import { Camera, Dna, HeartHandshake, ImagePlus, Plus, Trash2 } from 'lucide-react';
import type {
  BreederSpecimen,
  BreedingPair,
  GalleryCategoryId,
  GalleryPhoto,
  PairingStatus,
} from '../../data/catalog';
import { useSiteContent } from '../../context/SiteContentContext';

export const BreedingGalleryEditorTab: React.FC = () => {
  const { content, setByPath, updateContent, openImagePicker } = useSiteContent();
  const [subTab, setSubTab] = useState<'pairs' | 'breeders' | 'gallery'>('pairs');

  const { breedersShowcase, gallerySection } = content;

  const addPair = () => {
    const num = String(breedersShowcase.pairs.length + 1).padStart(2, '0');
    const year = breedersShowcase.currentYear || new Date().getFullYear();
    const fresh: BreedingPair = {
      id: `pair-${Date.now().toString(36)}`,
      code: `PR-${String(year).slice(-2)}-${num}`,
      year,
      title: 'Nuova Coppia Riproduttiva',
      scientificName: 'Eublepharis macularius',
      status: 'planned',
      goal: 'Nascite attese: inserisci qui morph e obiettivo selezione',
      notes: '',
      sire: {
        name: 'Maschio Sire',
        morph: 'Morph Maschio',
        year: 'CB 2023',
        lineage: 'Linea Selezionata',
        image: '',
      },
      dame: {
        name: 'Femmina Dame',
        morph: 'Morph Femmina',
        year: 'CB 2023',
        lineage: 'Linea Selezionata',
        image: '',
      },
    };
    updateContent((site) => ({
      ...site,
      breedersShowcase: {
        ...site.breedersShowcase,
        pairs: [fresh, ...site.breedersShowcase.pairs],
      },
    }));
  };

  const deletePair = (idx: number) => {
    if (!window.confirm('Eliminare questa coppia dal programma?')) return;
    updateContent((site) => ({
      ...site,
      breedersShowcase: {
        ...site.breedersShowcase,
        pairs: site.breedersShowcase.pairs.filter((_, i) => i !== idx),
      },
    }));
  };

  const addBreeder = () => {
    const num = String(breedersShowcase.breeders.length + 1).padStart(2, '0');
    const fresh: BreederSpecimen = {
      id: `breeder-${Date.now().toString(36)}`,
      code: `BR-${num}`,
      name: 'Nuovo Riproduttore',
      scientificName: 'Mniarogekko chahoua',
      morph: 'Morph / Linea',
      sex: 'M',
      year: 'CB 2023',
      lineage: "Castro's Exotics Selection",
      weight: '',
      notes: '',
      image: '',
      featured: false,
    };
    updateContent((site) => ({
      ...site,
      breedersShowcase: {
        ...site.breedersShowcase,
        breeders: [fresh, ...site.breedersShowcase.breeders],
      },
    }));
  };

  const deleteBreeder = (idx: number) => {
    if (!window.confirm('Eliminare questo riproduttore?')) return;
    updateContent((site) => ({
      ...site,
      breedersShowcase: {
        ...site.breedersShowcase,
        breeders: site.breedersShowcase.breeders.filter((_, i) => i !== idx),
      },
    }));
  };

  const addGalleryPhoto = (category: GalleryCategoryId = 'allevamento') => {
    const fresh: GalleryPhoto = {
      id: `gal-${Date.now().toString(36)}`,
      title: category === 'fiere' ? 'Scatto Fiera' : 'Scatto Allevamento',
      category,
      location: category === 'fiere' ? 'Fiera 2026' : 'Sede Rimini (RN)',
      date: '2026',
      caption: 'Breve descrizione della foto.',
      image: '',
      layout: 'standard',
    };
    updateContent((site) => ({
      ...site,
      gallerySection: {
        ...site.gallerySection,
        items: [fresh, ...site.gallerySection.items],
      },
    }));
  };

  const deleteGalleryPhoto = (idx: number) => {
    if (!window.confirm('Eliminare questo scatto dalla galleria?')) return;
    updateContent((site) => ({
      ...site,
      gallerySection: {
        ...site.gallerySection,
        items: site.gallerySection.items.filter((_, i) => i !== idx),
      },
    }));
  };

  const renderPhotoRow = (label: string, path: string, currentUrl: string) => (
    <div className="dev-image-field">
      {currentUrl ? (
        <img src={currentUrl} alt={label} className="dev-image-preview" />
      ) : (
        <div className="dev-image-preview dev-image-empty">
          <Camera size={18} />
        </div>
      )}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div className="dev-label">{label}</div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() =>
            openImagePicker({
              label,
              currentUrl,
              onSelect: (newUrl) => setByPath(path, newUrl),
            })
          }
        >
          <ImagePlus size={13} /> {currentUrl ? 'Cambia Foto' : 'Carica Foto dal PC'}
        </button>
        <input
          type="text"
          className="field-input dev-input-sm"
          placeholder="Vuoto = mostra template segnaposto"
          value={currentUrl}
          onChange={(e) => setByPath(path, e.target.value)}
        />
      </div>
    </div>
  );

  return (
    <div className="dev-form-stack">
      <div className="dev-subtab-bar">
        <button
          type="button"
          className={`dev-subtab-btn ${subTab === 'pairs' ? 'active' : ''}`}
          onClick={() => setSubTab('pairs')}
        >
          <HeartHandshake size={13} /> Coppie {breedersShowcase.currentYear} ({breedersShowcase.pairs.length})
        </button>
        <button
          type="button"
          className={`dev-subtab-btn ${subTab === 'breeders' ? 'active' : ''}`}
          onClick={() => setSubTab('breeders')}
        >
          <Dna size={13} /> Riproduttori ({breedersShowcase.breeders.length})
        </button>
        <button
          type="button"
          className={`dev-subtab-btn ${subTab === 'gallery' ? 'active' : ''}`}
          onClick={() => setSubTab('gallery')}
        >
          <Camera size={13} /> Galleria ({gallerySection.items.length})
        </button>
      </div>

      {/* SUBTAB 1: COPPIE ANNO CORRENTE */}
      {subTab === 'pairs' && (
        <>
          <div className="dev-section-card">
            <div className="dev-card-title">Intestazione &amp; Anno Corrente</div>
            <div className="dev-grid-2">
              <div className="dev-field">
                <label className="dev-label">Anno Stagione</label>
                <input
                  type="number"
                  className="field-input dev-input-sm"
                  value={breedersShowcase.currentYear}
                  onChange={(e) => setByPath('breedersShowcase.currentYear', Number(e.target.value) || 2026)}
                />
              </div>
              <div className="dev-field">
                <label className="dev-label">Eyebrow</label>
                <input
                  type="text"
                  className="field-input dev-input-sm"
                  value={breedersShowcase.eyebrow}
                  onChange={(e) => setByPath('breedersShowcase.eyebrow', e.target.value)}
                />
              </div>
            </div>
            <div className="dev-field">
              <label className="dev-label">Titolo Sezione</label>
              <input
                type="text"
                className="field-input dev-input-sm"
                value={breedersShowcase.title}
                onChange={(e) => setByPath('breedersShowcase.title', e.target.value)}
              />
            </div>
            <button type="button" className="btn btn-primary btn-sm btn-full" onClick={addPair}>
              <Plus size={14} /> Aggiungi Nuova Coppia {breedersShowcase.currentYear}
            </button>
          </div>

          {breedersShowcase.pairs.map((pair, idx) => (
            <div key={pair.id} className="dev-section-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div className="dev-card-title" style={{ margin: 0 }}>
                  {pair.code} — {pair.title}
                </div>
                <button
                  type="button"
                  className="dev-mini-icon dev-btn-danger"
                  onClick={() => deletePair(idx)}
                  title="Elimina coppia"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              <div className="dev-grid-2">
                <div className="dev-field">
                  <label className="dev-label">Codice Progetto</label>
                  <input
                    type="text"
                    className="field-input dev-input-sm"
                    value={pair.code}
                    onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.code`, e.target.value)}
                  />
                </div>
                <div className="dev-field">
                  <label className="dev-label">Stato Progetto</label>
                  <select
                    className="field-select dev-input-sm"
                    value={pair.status}
                    onChange={(e) =>
                      setByPath(`breedersShowcase.pairs.${idx}.status`, e.target.value as PairingStatus)
                    }
                  >
                    <option value="pairing">In Accoppiamento</option>
                    <option value="incubating">Uova in Incubazione</option>
                    <option value="expected">Schiuse Attese</option>
                    <option value="planned">Progetto Pianificato</option>
                  </select>
                </div>
              </div>

              <div className="dev-field">
                <label className="dev-label">Titolo Coppia</label>
                <input
                  type="text"
                  className="field-input dev-input-sm"
                  value={pair.title}
                  onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.title`, e.target.value)}
                />
              </div>

              <div className="dev-field">
                <label className="dev-label">Nome Scientifico</label>
                <input
                  type="text"
                  className="field-input dev-input-sm"
                  value={pair.scientificName}
                  onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.scientificName`, e.target.value)}
                />
              </div>

              <div className="dev-sub-card">
                <div className="dev-card-title" style={{ color: '#93c5fd' }}>♂ Maschio (Sire)</div>
                {renderPhotoRow(
                  `Foto Maschio (${pair.code})`,
                  `breedersShowcase.pairs.${idx}.sire.image`,
                  pair.sire.image,
                )}
                <div className="dev-grid-2">
                  <div className="dev-field">
                    <label className="dev-label">Nome / Codice</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      value={pair.sire.name}
                      onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.sire.name`, e.target.value)}
                    />
                  </div>
                  <div className="dev-field">
                    <label className="dev-label">Anno CB</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      value={pair.sire.year}
                      onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.sire.year`, e.target.value)}
                    />
                  </div>
                </div>
                <div className="dev-grid-2">
                  <div className="dev-field">
                    <label className="dev-label">Morph</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      value={pair.sire.morph}
                      onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.sire.morph`, e.target.value)}
                    />
                  </div>
                  <div className="dev-field">
                    <label className="dev-label">Linea di Sangue</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      value={pair.sire.lineage}
                      onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.sire.lineage`, e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="dev-sub-card">
                <div className="dev-card-title" style={{ color: '#f9a8d4' }}>♀ Femmina (Dame)</div>
                {renderPhotoRow(
                  `Foto Femmina (${pair.code})`,
                  `breedersShowcase.pairs.${idx}.dame.image`,
                  pair.dame.image,
                )}
                <div className="dev-grid-2">
                  <div className="dev-field">
                    <label className="dev-label">Nome / Codice</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      value={pair.dame.name}
                      onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.dame.name`, e.target.value)}
                    />
                  </div>
                  <div className="dev-field">
                    <label className="dev-label">Anno CB</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      value={pair.dame.year}
                      onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.dame.year`, e.target.value)}
                    />
                  </div>
                </div>
                <div className="dev-grid-2">
                  <div className="dev-field">
                    <label className="dev-label">Morph</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      value={pair.dame.morph}
                      onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.dame.morph`, e.target.value)}
                    />
                  </div>
                  <div className="dev-field">
                    <label className="dev-label">Linea di Sangue</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      value={pair.dame.lineage}
                      onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.dame.lineage`, e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="dev-field">
                <label className="dev-label">Obiettivo Genetico / Baby Attesi</label>
                <textarea
                  rows={2}
                  className="dev-textarea"
                  value={pair.goal}
                  onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.goal`, e.target.value)}
                />
              </div>
              <div className="dev-field">
                <label className="dev-label">Note Aggiuntive</label>
                <textarea
                  rows={2}
                  className="dev-textarea"
                  value={pair.notes ?? ''}
                  onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.notes`, e.target.value)}
                />
              </div>
            </div>
          ))}
        </>
      )}

      {/* SUBTAB 2: RIPRODUTTORI ADULTI */}
      {subTab === 'breeders' && (
        <>
          <button type="button" className="btn btn-primary btn-sm btn-full" onClick={addBreeder}>
            <Plus size={14} /> Aggiungi Nuovo Riproduttore
          </button>

          {breedersShowcase.breeders.map((breeder, idx) => (
            <div key={breeder.id} className="dev-section-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div className="dev-card-title" style={{ margin: 0 }}>
                  {breeder.sex === 'M' ? '♂' : '♀'} {breeder.name} ({breeder.code})
                </div>
                <button
                  type="button"
                  className="dev-mini-icon dev-btn-danger"
                  onClick={() => deleteBreeder(idx)}
                  title="Elimina riproduttore"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              {renderPhotoRow(
                `Foto Riproduttore: ${breeder.name}`,
                `breedersShowcase.breeders.${idx}.image`,
                breeder.image,
              )}

              <div className="dev-grid-2">
                <div className="dev-field">
                  <label className="dev-label">Nome</label>
                  <input
                    type="text"
                    className="field-input dev-input-sm"
                    value={breeder.name}
                    onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.name`, e.target.value)}
                  />
                </div>
                <div className="dev-field">
                  <label className="dev-label">Codice</label>
                  <input
                    type="text"
                    className="field-input dev-input-sm"
                    value={breeder.code}
                    onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.code`, e.target.value)}
                  />
                </div>
              </div>

              <div className="dev-grid-2">
                <div className="dev-field">
                  <label className="dev-label">Specie Scientifica</label>
                  <input
                    type="text"
                    className="field-input dev-input-sm"
                    value={breeder.scientificName}
                    onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.scientificName`, e.target.value)}
                  />
                </div>
                <div className="dev-field">
                  <label className="dev-label">Sesso</label>
                  <select
                    className="field-select dev-input-sm"
                    value={breeder.sex}
                    onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.sex`, e.target.value as 'M' | 'F')}
                  >
                    <option value="M">♂ Maschio</option>
                    <option value="F">♀ Femmina</option>
                  </select>
                </div>
              </div>

              <div className="dev-grid-2">
                <div className="dev-field">
                  <label className="dev-label">Morph</label>
                  <input
                    type="text"
                    className="field-input dev-input-sm"
                    value={breeder.morph}
                    onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.morph`, e.target.value)}
                  />
                </div>
                <div className="dev-field">
                  <label className="dev-label">Anno CB &amp; Peso</label>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      placeholder="CB 2022"
                      value={breeder.year}
                      onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.year`, e.target.value)}
                    />
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      style={{ width: '74px' }}
                      placeholder="78g"
                      value={breeder.weight ?? ''}
                      onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.weight`, e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="dev-field">
                <label className="dev-label">Linea Genetica</label>
                <input
                  type="text"
                  className="field-input dev-input-sm"
                  value={breeder.lineage}
                  onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.lineage`, e.target.value)}
                />
              </div>

              <div className="dev-field">
                <label className="dev-label">Note Riproduttore</label>
                <textarea
                  rows={2}
                  className="dev-textarea"
                  value={breeder.notes ?? ''}
                  onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.notes`, e.target.value)}
                />
              </div>
            </div>
          ))}
        </>
      )}

      {/* SUBTAB 3: GALLERIA ALLEVAMENTO & FIERE */}
      {subTab === 'gallery' && (
        <>
          <div className="dev-section-card">
            <div className="dev-card-title">Aggiungi Foto alla Galleria</div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                onClick={() => addGalleryPhoto('allevamento')}
              >
                <Plus size={13} /> + Foto Allevamento
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ flex: 1 }}
                onClick={() => addGalleryPhoto('fiere')}
              >
                <Plus size={13} /> + Foto Fiera
              </button>
            </div>
          </div>

          {gallerySection.items.map((photo, idx) => (
            <div key={photo.id} className="dev-section-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div className="dev-card-title" style={{ margin: 0 }}>{photo.title}</div>
                <button
                  type="button"
                  className="dev-mini-icon dev-btn-danger"
                  onClick={() => deleteGalleryPhoto(idx)}
                  title="Elimina foto"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              {renderPhotoRow(
                `Immagine Galleria: ${photo.title}`,
                `gallerySection.items.${idx}.image`,
                photo.image,
              )}

              <div className="dev-grid-2">
                <div className="dev-field">
                  <label className="dev-label">Titolo Scatto</label>
                  <input
                    type="text"
                    className="field-input dev-input-sm"
                    value={photo.title}
                    onChange={(e) => setByPath(`gallerySection.items.${idx}.title`, e.target.value)}
                  />
                </div>
                <div className="dev-field">
                  <label className="dev-label">Categoria</label>
                  <select
                    className="field-select dev-input-sm"
                    value={photo.category}
                    onChange={(e) =>
                      setByPath(`gallerySection.items.${idx}.category`, e.target.value as GalleryCategoryId)
                    }
                  >
                    <option value="allevamento">Allevamento</option>
                    <option value="fiere">Fiere &amp; Stand</option>
                    <option value="terrari">Terrari &amp; Setup</option>
                  </select>
                </div>
              </div>

              <div className="dev-grid-2">
                <div className="dev-field">
                  <label className="dev-label">Luogo / Evento</label>
                  <input
                    type="text"
                    className="field-input dev-input-sm"
                    value={photo.location}
                    onChange={(e) => setByPath(`gallerySection.items.${idx}.location`, e.target.value)}
                  />
                </div>
                <div className="dev-field">
                  <label className="dev-label">Data / Tag</label>
                  <input
                    type="text"
                    className="field-input dev-input-sm"
                    value={photo.date}
                    onChange={(e) => setByPath(`gallerySection.items.${idx}.date`, e.target.value)}
                  />
                </div>
              </div>

              <div className="dev-field">
                <label className="dev-label">Didascalia</label>
                <textarea
                  rows={2}
                  className="dev-textarea"
                  value={photo.caption}
                  onChange={(e) => setByPath(`gallerySection.items.${idx}.caption`, e.target.value)}
                />
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
};
