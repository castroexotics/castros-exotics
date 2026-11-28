export type PrestigeTier = 'gold' | 'purple' | 'blue' | 'white';

/**
 * Computes the visual prestige aura tier from product price:
 * - > 500€        -> gold   (leggendario / oro champagne)
 * - 80€ .. 500€   -> purple (epico / viola ametista)
 * - 40€ .. 79.99€ -> blue   (raro / blu zaffiro)
 * - < 40€         -> white  (comune / bianco perla)
 */
export function getPrestigeTier(price: number): PrestigeTier {
  if (price > 500) return 'gold';
  if (price >= 80) return 'purple';
  if (price >= 40) return 'blue';
  return 'white';
}
