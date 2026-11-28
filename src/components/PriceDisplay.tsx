import React from 'react';

interface PriceDisplayProps {
  amount: number;
  fromPrefix?: boolean;
  size?: 'sm' | 'md' | 'lg';
  deal?: boolean;
}

export const PriceDisplay: React.FC<PriceDisplayProps> = ({
  amount,
  fromPrefix = false,
  size = 'md',
  deal = false,
}) => {
  const fixed = Math.max(0, amount).toFixed(2);
  const [wholeRaw, cents] = fixed.split('.');
  const whole = Number(wholeRaw).toLocaleString('it-IT');

  return (
    <span className={`v2-price v2-price-${size} ${deal ? 'is-deal' : ''}`}>
      {fromPrefix && <span className="v2-price-from">da</span>}
      <span className="v2-price-currency">€</span>
      <span className="v2-price-whole">{whole}</span>
      <span className="v2-price-cents">,{cents}</span>
    </span>
  );
};
