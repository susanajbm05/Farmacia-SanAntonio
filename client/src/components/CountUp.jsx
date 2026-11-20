import { useCountUp } from '../hooks.js';
import { money } from '../format.js';

export function MoneyCount({ value }) {
  return <>{money(useCountUp(value))}</>;
}

export function IntCount({ value }) {
  return <>{Math.round(useCountUp(value))}</>;
}
