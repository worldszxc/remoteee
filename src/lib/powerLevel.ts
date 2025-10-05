// Power Level System Utilities
// PLi (Power Level Increment): 100 PLi = 1 PL
// PL (Power Level): Base unit
// MPLi (Mega Power Level Increment): 100000 PL = 1 MPLi

export type PowerLevelUnit = 'PLi' | 'PL' | 'MPLi';

export interface PowerLevelDisplay {
  value: number;
  unit: PowerLevelUnit;
  formatted: string;
}

// Convert from base PL to PLi
export function convertToPLi(pl: number): number {
  return pl * 100;
}

// Convert from PLi to base PL
export function convertFromPLi(pli: number): number {
  return pli / 100;
}

// Convert from base PL to MPLi
export function convertToMPLi(pl: number): number {
  return pl / 100000;
}

// Convert from MPLi to base PL
export function convertFromMPLi(mpli: number): number {
  return mpli * 100000;
}

// Automatically format power level in the most appropriate unit
export function formatPowerLevel(pl: number): PowerLevelDisplay {
  // If >= 100,000 PL, use MPLi
  if (pl >= 100000) {
    const mpli = convertToMPLi(pl);
    return {
      value: mpli,
      unit: 'MPLi',
      formatted: `${mpli.toLocaleString(undefined, { maximumFractionDigits: 2 })} MPLi`
    };
  }
  
  // If >= 1 PL, use PL
  if (pl >= 1) {
    return {
      value: pl,
      unit: 'PL',
      formatted: `${pl.toLocaleString()} PL`
    };
  }
  
  // Otherwise use PLi
  const pli = convertToPLi(pl);
  return {
    value: pli,
    unit: 'PLi',
    formatted: `${pli.toLocaleString()} PLi`
  };
}

// Parse user input with unit suffix
export function parsePowerLevelInput(input: string): number {
  const trimmed = input.trim().toUpperCase();
  
  // Extract number and unit
  const match = trimmed.match(/^([\d,.]+)\s*(MPLI|PLI|PL)?$/);
  if (!match) {
    return parseFloat(input) || 0;
  }
  
  const value = parseFloat(match[1].replace(/,/g, ''));
  const unit = match[2];
  
  if (!unit || unit === 'PL') {
    return value;
  }
  
  if (unit === 'MPLI') {
    return convertFromMPLi(value);
  }
  
  if (unit === 'PLI') {
    return convertFromPLi(value);
  }
  
  return value;
}

// Get color based on power level tier
export function getPowerLevelColor(pl: number): string {
  const mpli = convertToMPLi(pl);
  
  if (mpli >= 10) return 'text-energy';
  if (mpli >= 1) return 'text-ki';
  if (pl >= 10000) return 'text-primary';
  if (pl >= 1000) return 'text-orange-500';
  return 'text-muted-foreground';
}
