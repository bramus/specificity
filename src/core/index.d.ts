import type Specificity from '../../index.js';
import type { CSSTreeAST } from '../../index.js';

export function calculate(selector: string | CSSTreeAST): Array<Specificity>;
export function calculateForAST(selectorAST: CSSTreeAST): Specificity;
