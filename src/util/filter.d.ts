import type { SpecificityInstanceOrObject } from '../../index.js';

export function min(...specificities: SpecificityInstanceOrObject[]): SpecificityInstanceOrObject;
export function max(...specificities: SpecificityInstanceOrObject[]): SpecificityInstanceOrObject;
