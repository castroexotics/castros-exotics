import type {
  BreederSex,
  BreederSpecimen,
  BreederStatus,
  BreedingPair,
  ManualParentRef,
  PairingParentSlot,
  PedigreeAncestor,
  ProductPedigree,
} from '../data/catalog';

export const BREEDER_STATUS_META: Record<BreederStatus, { label: string; shortLabel: string; tone: 'emerald' | 'amber' | 'slate' }> = {
  active: { label: 'Attivo in Allevamento', shortLabel: 'Attivo', tone: 'emerald' },
  sold: { label: 'Ceduto', shortLabel: 'Ceduto', tone: 'amber' },
  archive: { label: 'Archivio Genealogico', shortLabel: 'Archivio', tone: 'slate' },
};

export const BREEDER_SEX_META: Record<BreederSex, { symbol: string; label: string; short: string }> = {
  M: { symbol: '♂', label: 'Maschio', short: '♂ Maschio' },
  F: { symbol: '♀', label: 'Femmina', short: '♀ Femmina' },
  U: { symbol: '?', label: 'Indeterminato', short: '? Indet.' },
};

export interface GenealogyNode {
  key: string;
  role: string;
  generation: number;
  sex: BreederSex;
  breederId?: string;
  breeder?: BreederSpecimen;
  isExternal: boolean;
  name: string;
  code?: string;
  morph: string;
  year?: string;
  lineage?: string;
  image?: string;
  status?: BreederStatus;
  sire?: GenealogyNode;
  dame?: GenealogyNode;
}

export interface ResolvedParentSlot extends PairingParentSlot {
  breeder?: BreederSpecimen;
  status?: BreederStatus;
  weight?: string;
  birthDate?: string;
  breederNotes?: string;
  isLinked: boolean;
}

export function getBreederStatus(breeder: Pick<BreederSpecimen, 'status'>): BreederStatus {
  return breeder.status ?? 'active';
}

export function getBreederBirthLabel(breeder: Pick<BreederSpecimen, 'year' | 'birthDate'>): string {
  const bd = breeder.birthDate?.trim();
  const yr = breeder.year?.trim();
  if (bd && yr && !yr.includes(bd)) return `${bd} (${yr})`;
  return bd || yr || '';
}

export function createBreederMap(breeders: BreederSpecimen[]): Map<string, BreederSpecimen> {
  const map = new Map<string, BreederSpecimen>();
  for (const b of breeders) {
    map.set(b.id, b);
  }
  return map;
}

/**
 * Checks whether setting `candidateParentId` as a parent of `childId` would create a cycle
 * (e.g. A -> B -> A or self-reference A -> A).
 */
export function wouldCreateCycle(
  childId: string,
  candidateParentId: string,
  breeders: BreederSpecimen[],
): boolean {
  if (!childId || !candidateParentId) return false;
  if (childId === candidateParentId) return true;

  const byId = createBreederMap(breeders);
  const visited = new Set<string>();
  const stack: string[] = [candidateParentId];

  while (stack.length > 0) {
    const currentId = stack.pop()!;
    if (currentId === childId) return true;
    if (visited.has(currentId)) continue;
    visited.add(currentId);

    const node = byId.get(currentId);
    if (!node) continue;
    if (node.sireId) stack.push(node.sireId);
    if (node.dameId) stack.push(node.dameId);
  }

  return false;
}

/**
 * Returns breeders eligible to be selected as Sire or Dame for a given subject:
 * - Excludes self
 * - Filters by coherent sex (Sire: M or U; Dame: F or U)
 * - Prevents circular references
 */
export function getEligibleParents(
  subjectId: string,
  role: 'sire' | 'dame',
  breeders: BreederSpecimen[],
): BreederSpecimen[] {
  const allowedSex: BreederSex[] = role === 'sire' ? ['M', 'U'] : ['F', 'U'];
  return breeders.filter((b) => {
    if (b.id === subjectId) return false;
    if (!allowedSex.includes(b.sex)) return false;
    if (subjectId && wouldCreateCycle(subjectId, b.id, breeders)) return false;
    return true;
  });
}

function buildManualNode(
  ref: ManualParentRef | undefined,
  role: string,
  sex: BreederSex,
  generation: number,
  key: string,
): GenealogyNode | undefined {
  if (!ref) return undefined;
  const name = ref.name?.trim();
  const morph = ref.morph?.trim() || '';
  if (!name && !morph) return undefined;
  return {
    key,
    role,
    generation,
    sex,
    isExternal: true,
    name: name || 'Genitore Esterno',
    morph: morph || 'Linea esterna',
    year: ref.year?.trim() || undefined,
    lineage: ref.lineage?.trim() || undefined,
    image: ref.image?.trim() || undefined,
  };
}

function getGenerationRole(generation: number, sex: 'M' | 'F', side?: 'pat' | 'mat'): string {
  if (generation === 0) return 'Esemplare';
  if (generation === 1) return sex === 'M' ? 'Padre (Sire)' : 'Madre (Dame)';
  if (generation === 2) {
    const sideLbl = side === 'pat' ? 'Paterno' : side === 'mat' ? 'Materno' : '';
    const sideLblF = side === 'pat' ? 'Paterna' : side === 'mat' ? 'Materna' : '';
    return sex === 'M' ? `Nonno ${sideLbl}`.trim() : `Nonna ${sideLblF}`.trim();
  }
  if (generation === 3) return sex === 'M' ? 'Bisnonno' : 'Bisnonna';
  return sex === 'M' ? `Antenato Gen ${generation}` : `Antenata Gen ${generation}`;
}

/**
 * Recursively builds a cycle-safe multi-generation genealogy tree from the Breeder Database.
 */
export function buildGenealogyTree(
  breeder: BreederSpecimen,
  breeders: BreederSpecimen[],
  maxDepth = 4,
): GenealogyNode {
  const byId = createBreederMap(breeders);

  const buildNode = (
    current: BreederSpecimen,
    generation: number,
    role: string,
    key: string,
    visited: Set<string>,
    side?: 'pat' | 'mat',
  ): GenealogyNode => {
    const nextVisited = new Set(visited);
    nextVisited.add(current.id);

    const node: GenealogyNode = {
      key,
      role,
      generation,
      sex: current.sex,
      breederId: current.id,
      breeder: current,
      isExternal: false,
      name: current.name,
      code: current.code,
      morph: current.morph,
      year: getBreederBirthLabel(current),
      lineage: current.lineage,
      image: current.image,
      status: getBreederStatus(current),
    };

    if (generation < maxDepth) {
      const nextGen = generation + 1;
      const sireSide = generation === 0 ? 'pat' : side;
      const dameSide = generation === 0 ? 'mat' : side;

      if (current.sireId && !nextVisited.has(current.sireId)) {
        const sireObj = byId.get(current.sireId);
        if (sireObj) {
          node.sire = buildNode(
            sireObj,
            nextGen,
            getGenerationRole(nextGen, 'M', sireSide),
            `${key}-s`,
            nextVisited,
            sireSide,
          );
        }
      } else if (current.sireManual) {
        node.sire = buildManualNode(
          current.sireManual,
          getGenerationRole(nextGen, 'M', sireSide),
          'M',
          nextGen,
          `${key}-sm`,
        );
      }

      if (current.dameId && !nextVisited.has(current.dameId)) {
        const dameObj = byId.get(current.dameId);
        if (dameObj) {
          node.dame = buildNode(
            dameObj,
            nextGen,
            getGenerationRole(nextGen, 'F', dameSide),
            `${key}-d`,
            nextVisited,
            dameSide,
          );
        }
      } else if (current.dameManual) {
        node.dame = buildManualNode(
          current.dameManual,
          getGenerationRole(nextGen, 'F', dameSide),
          'F',
          nextGen,
          `${key}-dm`,
        );
      }
    }

    return node;
  };

  return buildNode(breeder, 0, 'Esemplare', breeder.id, new Set<string>());
}

/**
 * Flattens a GenealogyNode tree into generational buckets (Generation 1 = Parents, 2 = Grandparents, 3 = Great-grandparents...)
 */
export function getGenealogyGenerations(root: GenealogyNode): GenealogyNode[][] {
  const levels: GenealogyNode[][] = [];
  const walk = (node: GenealogyNode | undefined) => {
    if (!node) return;
    if (node.generation > 0) {
      const idx = node.generation - 1;
      if (!levels[idx]) levels[idx] = [];
      levels[idx].push(node);
    }
    walk(node.sire);
    walk(node.dame);
  };
  walk(root);
  return levels.filter((lvl) => Array.isArray(lvl) && lvl.length > 0);
}

export function getGenealogyStats(
  breeder: BreederSpecimen,
  breeders: BreederSpecimen[],
): { generations: number; ancestorCount: number } {
  const tree = buildGenealogyTree(breeder, breeders, 4);
  const levels = getGenealogyGenerations(tree);
  const ancestorCount = levels.reduce((sum, lvl) => sum + lvl.length, 0);
  return { generations: levels.length, ancestorCount };
}

/**
 * Resolves a Pair's Sire or Dame slot against the live Breeder Database.
 * If linked via `breederId`, live DB updates (photo, morph, weight, lineage, notes) propagate automatically everywhere.
 */
export function resolveParentSlot(
  slot: PairingParentSlot,
  breeders: BreederSpecimen[],
): ResolvedParentSlot {
  const linked = slot.breederId ? breeders.find((b) => b.id === slot.breederId) : undefined;
  if (!linked) {
    return {
      ...slot,
      isLinked: false,
    };
  }
  return {
    breederId: linked.id,
    breeder: linked,
    isLinked: true,
    name: linked.name || slot.name,
    morph: linked.morph || slot.morph,
    year: getBreederBirthLabel(linked) || slot.year,
    birthDate: linked.birthDate,
    lineage: linked.lineage || slot.lineage,
    image: linked.image || slot.image,
    weight: linked.weight,
    status: getBreederStatus(linked),
    notes: slot.notes,
    breederNotes: linked.notes,
  };
}

/**
 * Builds a virtual projected genealogy tree for a BreedingPair's expected offspring
 * combining Sire's full ancestry + Dame's full ancestry.
 */
export function buildPairGenealogyTree(
  pair: BreedingPair,
  breeders: BreederSpecimen[],
  maxDepth = 4,
): GenealogyNode {
  const resolvedSire = resolveParentSlot(pair.sire, breeders);
  const resolvedDame = resolveParentSlot(pair.dame, breeders);

  const reindexDepth = (node: GenealogyNode, offset: number, side: 'pat' | 'mat'): GenealogyNode => {
    const nextGen = node.generation + offset;
    const role = getGenerationRole(nextGen, node.sex === 'F' ? 'F' : 'M', side);
    return {
      ...node,
      generation: nextGen,
      role,
      sire: node.sire && nextGen < maxDepth ? reindexDepth(node.sire, offset, side) : undefined,
      dame: node.dame && nextGen < maxDepth ? reindexDepth(node.dame, offset, side) : undefined,
    };
  };

  const sireNode: GenealogyNode = resolvedSire.breeder
    ? reindexDepth(buildGenealogyTree(resolvedSire.breeder, breeders, maxDepth - 1), 1, 'pat')
    : {
        key: `${pair.id}-sire`,
        role: 'Padre (Sire)',
        generation: 1,
        sex: 'M',
        isExternal: true,
        name: resolvedSire.name || 'Maschio',
        morph: resolvedSire.morph || '',
        year: resolvedSire.year,
        lineage: resolvedSire.lineage,
        image: resolvedSire.image,
      };

  const dameNode: GenealogyNode = resolvedDame.breeder
    ? reindexDepth(buildGenealogyTree(resolvedDame.breeder, breeders, maxDepth - 1), 1, 'mat')
    : {
        key: `${pair.id}-dame`,
        role: 'Madre (Dame)',
        generation: 1,
        sex: 'F',
        isExternal: true,
        name: resolvedDame.name || 'Femmina',
        morph: resolvedDame.morph || '',
        year: resolvedDame.year,
        lineage: resolvedDame.lineage,
        image: resolvedDame.image,
      };

  return {
    key: pair.id,
    role: `Progetto ${pair.code}`,
    generation: 0,
    sex: 'U',
    isExternal: true,
    name: pair.title,
    code: pair.code,
    morph: pair.goal,
    year: `Stagione ${pair.year}`,
    sire: sireNode,
    dame: dameNode,
  };
}

/**
 * Returns direct offspring registered in the Breeder Database for a given breeder.
 */
export function getBreederOffspring(breederId: string, breeders: BreederSpecimen[]): BreederSpecimen[] {
  return breeders.filter((b) => b.sireId === breederId || b.dameId === breederId);
}

/**
 * Returns breeding pairs linked to a given breeder (by breederId or matching name fallback).
 */
export function getBreederPairs(breeder: BreederSpecimen, pairs: BreedingPair[]): BreedingPair[] {
  const normName = breeder.name.trim().toLowerCase();
  return pairs.filter((pair) => {
    if (pair.sire.breederId === breeder.id || pair.dame.breederId === breeder.id) return true;
    if (!pair.sire.breederId && pair.sire.name.trim().toLowerCase() === normName) return true;
    if (!pair.dame.breederId && pair.dame.name.trim().toLowerCase() === normName) return true;
    return false;
  });
}

/**
 * Converts a BreederSpecimen (plus its parents) into a ProductPedigree patch when selecting
 * Sire or Dame for a catalog product.
 */
export function breederToPedigreeAncestor(breeder: BreederSpecimen): PedigreeAncestor {
  return {
    breederId: breeder.id,
    name: breeder.name,
    morph: breeder.morph,
    year: getBreederBirthLabel(breeder),
    sex: breeder.sex,
    image: breeder.image,
    notes: breeder.lineage || breeder.notes,
  };
}

export function resolveProductPedigreeFromDb(
  pedigree: ProductPedigree | undefined,
  breeders: BreederSpecimen[],
): ProductPedigree {
  if (!pedigree) return {};
  const byId = createBreederMap(breeders);

  const resolveAncestor = (
    slot: PedigreeAncestor | undefined,
    linkedId?: string,
  ): PedigreeAncestor | undefined => {
    const id = linkedId || slot?.breederId;
    if (id && byId.has(id)) {
      const b = byId.get(id)!;
      return {
        breederId: b.id,
        name: b.name,
        morph: b.morph,
        year: getBreederBirthLabel(b),
        sex: b.sex,
        image: b.image || slot?.image,
        notes: slot?.notes || b.lineage || b.notes,
      };
    }
    return slot;
  };

  const sireId = pedigree.sireId || pedigree.sire?.breederId;
  const dameId = pedigree.dameId || pedigree.dame?.breederId;
  const sireBreeder = sireId ? byId.get(sireId) : undefined;
  const dameBreeder = dameId ? byId.get(dameId) : undefined;

  const sire = resolveAncestor(pedigree.sire, sireId);
  const dame = resolveAncestor(pedigree.dame, dameId);

  const paternalGrandsire =
    resolveAncestor(pedigree.paternalGrandsire, sireBreeder?.sireId) ??
    (sireBreeder?.sireManual
      ? {
          name: sireBreeder.sireManual.name,
          morph: sireBreeder.sireManual.morph || '',
          year: sireBreeder.sireManual.year,
          sex: 'M',
          image: sireBreeder.sireManual.image,
          notes: sireBreeder.sireManual.lineage,
        }
      : undefined);

  const paternalGranddame =
    resolveAncestor(pedigree.paternalGranddame, sireBreeder?.dameId) ??
    (sireBreeder?.dameManual
      ? {
          name: sireBreeder.dameManual.name,
          morph: sireBreeder.dameManual.morph || '',
          year: sireBreeder.dameManual.year,
          sex: 'F',
          image: sireBreeder.dameManual.image,
          notes: sireBreeder.dameManual.lineage,
        }
      : undefined);

  const maternalGrandsire =
    resolveAncestor(pedigree.maternalGrandsire, dameBreeder?.sireId) ??
    (dameBreeder?.sireManual
      ? {
          name: dameBreeder.sireManual.name,
          morph: dameBreeder.sireManual.morph || '',
          year: dameBreeder.sireManual.year,
          sex: 'M',
          image: dameBreeder.sireManual.image,
          notes: dameBreeder.sireManual.lineage,
        }
      : undefined);

  const maternalGranddame =
    resolveAncestor(pedigree.maternalGranddame, dameBreeder?.dameId) ??
    (dameBreeder?.dameManual
      ? {
          name: dameBreeder.dameManual.name,
          morph: dameBreeder.dameManual.morph || '',
          year: dameBreeder.dameManual.year,
          sex: 'F',
          image: dameBreeder.dameManual.image,
          notes: dameBreeder.dameManual.lineage,
        }
      : undefined);

  return {
    ...pedigree,
    sireId,
    dameId,
    sire,
    dame,
    paternalGrandsire,
    paternalGranddame,
    maternalGrandsire,
    maternalGranddame,
  };
}

/**
 * Helper to auto-import any unlinked parents from existing Pairs into the Breeder Database
 * without duplicating names, returning updated `{ breeders, pairs, importedCount }`.
 */
export function importUnlinkedPairParentsToDb(
  breeders: BreederSpecimen[],
  pairs: BreedingPair[],
): { breeders: BreederSpecimen[]; pairs: BreedingPair[]; importedCount: number } {
  const nextBreeders = [...breeders];
  const byKey = new Map<string, BreederSpecimen>();
  for (const b of nextBreeders) {
    byKey.set(`${b.name.trim().toLowerCase()}|${b.sex}`, b);
    byKey.set(b.name.trim().toLowerCase(), b);
  }

  let importedCount = 0;
  let seq = nextBreeders.length + 1;

  const ensureBreeder = (
    slot: PairingParentSlot,
    sex: 'M' | 'F',
    scientificName: string,
  ): string | undefined => {
    if (slot.breederId && nextBreeders.some((b) => b.id === slot.breederId)) {
      return slot.breederId;
    }
    const cleanName = slot.name?.trim();
    if (!cleanName) return undefined;

    const existing = byKey.get(`${cleanName.toLowerCase()}|${sex}`) ?? byKey.get(cleanName.toLowerCase());
    if (existing) return existing.id;

    const slug = cleanName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 28);
    const id = `breeder-${slug || 'esemplare'}-${Date.now().toString(36).slice(-4)}${seq}`;
    const code = `BR-${sex}${String(seq).padStart(2, '0')}`;
    seq += 1;

    const created: BreederSpecimen = {
      id,
      code,
      name: cleanName,
      scientificName: scientificName || 'Correlophus ciliatus',
      morph: slot.morph?.trim() || 'Morph selezionato',
      sex,
      year: slot.year?.trim() || 'CB 2024',
      status: 'active',
      lineage: slot.lineage?.trim() || "Castro's Exotics",
      image: slot.image?.trim() || '',
      featured: false,
    };
    nextBreeders.push(created);
    byKey.set(`${cleanName.toLowerCase()}|${sex}`, created);
    byKey.set(cleanName.toLowerCase(), created);
    importedCount += 1;
    return id;
  };

  const nextPairs = pairs.map((pair) => {
    const sireId = ensureBreeder(pair.sire, 'M', pair.scientificName);
    const dameId = ensureBreeder(pair.dame, 'F', pair.scientificName);
    return {
      ...pair,
      sire: sireId ? { ...pair.sire, breederId: sireId } : pair.sire,
      dame: dameId ? { ...pair.dame, breederId: dameId } : pair.dame,
    };
  });

  return { breeders: nextBreeders, pairs: nextPairs, importedCount };
}
