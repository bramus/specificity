import type { SpecificityInstanceOrObject } from '../../index.js';

export function compare(s1: SpecificityInstanceOrObject, s2: SpecificityInstanceOrObject): number;
export function equals(s1: SpecificityInstanceOrObject, s2: SpecificityInstanceOrObject): boolean;
export function greaterThan(s1: SpecificityInstanceOrObject, s2: SpecificityInstanceOrObject): boolean;
export function lessThan(s1: SpecificityInstanceOrObject, s2: SpecificityInstanceOrObject): boolean;
