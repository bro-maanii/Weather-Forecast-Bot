/** OpenWeather unit systems. */
export type UnitSystem = 'metric' | 'imperial' | 'standard';

/** Validate a raw config string into a known unit system (defaults to metric). */
export function resolveUnits(value: string): UnitSystem {
  return value === 'imperial' || value === 'standard' ? value : 'metric';
}

/** Temperature symbol for the given unit system. */
export function tempUnit(units: UnitSystem): string {
  if (units === 'imperial') return '°F';
  if (units === 'standard') return 'K';
  return '°C';
}

/** Wind-speed unit for the given unit system (OpenWeather uses m/s except imperial → mph). */
export function speedUnit(units: UnitSystem): string {
  return units === 'imperial' ? 'mph' : 'm/s';
}
