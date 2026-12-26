import parse from 'css-tree/selector-parser';
import Specificity from '../index.js';
import { max } from './../util/index.js';

// Decode CSS escape sequences in identifiers so escaped pseudo names match their canonical form.
// @ref https://drafts.csswg.org/css-syntax-3/#consume-escaped-code-point
const unescapeIdent = (ident) => {
    if (!ident.includes('\\')) {
        return ident;
    }

    return ident.replace(/\\([0-9a-fA-F]{1,6}(?:\r\n|[ \t\r\n\f])?|[\s\S])/g, (_, escape) => {
        if (/^[0-9a-fA-F]/.test(escape)) {
            const codePoint = parseInt(escape, 16);
            if (codePoint === 0 || codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
                return '\uFFFD';
            }
            return String.fromCodePoint(codePoint);
        }
        return escape;
    });
};

// Strip an optional namespace prefix separated by an unescaped `|`.
// @ref https://drafts.csswg.org/selectors-4/#type-nmsp
// @ref https://drafts.csswg.org/css-syntax-3/#consume-escaped-code-point
const stripNamespace = (name) => {
    if (!name.includes('|')) {
        return name;
    }

    for (let i = 0; i < name.length; i += 1) {
        if (name[i] === '\\') {
            i += 1;
            continue;
        }
        if (name[i] === '|') {
            return name.slice(i + 1);
        }
    }

    return name;
};

// css-tree keeps the argument of some pseudo-elements as a Raw node.
// Parse it as a selector, so css-tree drops any whitespace and comments around the argument.
const isUniversalArgument = (node) => {
    if (typeof node?.value !== 'string') {
        return false;
    }

    try {
        const argument = parse(node.value, {
            context: 'selector',
        });
        return argument.children.size === 1 && argument.children.first.type === 'TypeSelector' && argument.children.first.name === '*';
    } catch (e) {
        return false;
    }
};

// Parse a compound-selector argument for :host(), :host-context(), and ::slotted().
// Handles both Selector AST nodes and Raw nodes (e.g. from pre-parsed ASTs or escaped pseudo names).
// Workaround for css-tree allowing complex selectors where CSS Scoping only allows <compound-selector>:
// truncate at the first Combinator.
// @ref https://drafts.csswg.org/css-scoping-1/#host-selector
// @ref https://drafts.csswg.org/css-scoping-1/#slotted-pseudo
const getCompoundArgumentAST = (node) => {
    let selectorNode = node;

    if (node?.type === 'Raw' && typeof node.value === 'string') {
        if (!node.value.trim()) {
            return null;
        }
        try {
            selectorNode = parse(node.value, {
                context: 'selector',
            });
        } catch (e) {
            return null;
        }
    }

    if (!selectorNode?.children) {
        return null;
    }

    const childAST = { type: 'Selector', children: [] };
    let foundCombinator = false;
    selectorNode.children.forEach((entry) => {
        if (foundCombinator) return false;
        if (entry.type === 'Combinator') {
            foundCombinator = true;
            return false;
        }
        childAST.children.push(entry);
    });

    return childAST.children.length > 0 ? childAST : null;
};

// Extract the `of <selector-list>` argument from an :nth-child() / :nth-last-child() child node,
// including when css-tree kept the argument as a Raw node.
// @ref https://drafts.csswg.org/selectors-4/#the-nth-child-pseudo
const getNthSelectorList = (node) => {
    if (node?.selector) {
        return node.selector;
    }

    if (node?.type === 'Raw' && typeof node.value === 'string' && node.value.trim()) {
        try {
            const parsed = parse(`:nth-child(${node.value})`, {
                context: 'selector',
            });
            return parsed.children.first?.children?.first?.selector || null;
        } catch (e) {
            return null;
        }
    }

    return null;
};

const LEGACY_PSEUDO_ELEMENTS = new Set(['after', 'before', 'first-letter', 'first-line']);

// Check whether a Selector AST contains a pseudo-element (including legacy single-colon forms
// and nested unforgiving functional pseudo-classes). Pseudo-elements are invalid inside :is(),
// so forgiving selector list parsing drops any branch containing one.
// @ref https://drafts.csswg.org/selectors-4/#matches-pseudo
// @ref https://drafts.csswg.org/selectors-4/#forgiving-selector
const containsPseudoElement = (selectorAST) => {
    if (!selectorAST?.children) {
        return false;
    }

    let found = false;
    selectorAST.children.forEach((entry) => {
        if (found) return;

        if (entry.type === 'PseudoElementSelector') {
            found = true;
            return;
        }

        if (entry.type === 'PseudoClassSelector') {
            const name = unescapeIdent(entry.name).toLowerCase();
            if (LEGACY_PSEUDO_ELEMENTS.has(name)) {
                found = true;
                return;
            }

            if ((name === 'not' || name === 'has') && entry.children?.first) {
                try {
                    const nested = convertToAST(entry.children.first);
                    if (nested.type === 'Selector') {
                        if (containsPseudoElement(nested)) found = true;
                    } else if (nested.type === 'SelectorList') {
                        nested.children.forEach((sel) => {
                            if (!found && containsPseudoElement(sel)) found = true;
                        });
                    }
                } catch (e) {
                    // Ignore unparseable Raw nodes here
                }
            } else if ((name === 'nth-child' || name === 'nth-last-child') && entry.children?.first) {
                const nthSelector = getNthSelectorList(entry.children.first);
                if (nthSelector?.children) {
                    nthSelector.children.forEach((sel) => {
                        if (!found && containsPseudoElement(sel)) found = true;
                    });
                }
            }
        }
    });

    return found;
};

/** @param {import('css-tree').Selector} selectorAST */
const calculateForAST = (selectorAST) => {
    // Quit while you're ahead
    if (!selectorAST || selectorAST.type !== 'Selector') {
        throw new TypeError(`Passed in source is not a Selector AST`);
    }

    // https://www.w3.org/TR/selectors-4/#specificity-rules
    let a = 0; /* ID Selectors */
    let b = 0; /* Class selectors, Attributes selectors, and Pseudo-classes */
    let c = 0; /* Type selectors and Pseudo-elements */

    selectorAST.children.forEach((child) => {
        switch (child.type) {
            case 'IdSelector':
                a += 1;
                break;

            case 'AttributeSelector':
            case 'ClassSelector':
                b += 1;
                break;

            case 'PseudoClassSelector':
                switch (unescapeIdent(child.name).toLowerCase()) {
                    // “The specificity of a :where() pseudo-class is replaced by zero.”
                    case 'where':
                        // Noop :)
                        break;

                    case '-webkit-any':
                    case 'any':
                        if (child.children?.first) {
                            b += 1;
                        }
                        break;

                    // “The specificity of an :is() pseudo-class is replaced by the specificity of the most specific complex selector in its selector list argument.”
                    // Pseudo-elements are not valid inside :is(); because :is() takes a forgiving selector list,
                    // any complex selector containing a pseudo-element is dropped.
                    // @ref https://drafts.csswg.org/selectors-4/#matches-pseudo
                    // @ref https://drafts.csswg.org/selectors-4/#forgiving-selector
                    // @ref https://drafts.csswg.org/selectors-4/#specificity-rules
                    case 'is':
                        if (child.children?.first) {
                            const listAST = convertToAST(child.children.first);
                            const validSelectors = [];
                            if (listAST.type === 'Selector') {
                                if (!containsPseudoElement(listAST)) {
                                    validSelectors.push(listAST);
                                }
                            } else if (listAST.type === 'SelectorList') {
                                listAST.children.forEach((selectorNode) => {
                                    if (!containsPseudoElement(selectorNode)) {
                                        validSelectors.push(selectorNode);
                                    }
                                });
                            }

                            if (validSelectors.length > 0) {
                                const max1 = max(...validSelectors.map((selectorNode) => calculateForAST(selectorNode)));

                                // Adjust orig specificity
                                a += max1.a;
                                b += max1.b;
                                c += max1.c;
                            }
                        }

                        break;

                    // “The specificity of an :is(), :not(), or :has() pseudo-class is replaced by the specificity of the most specific complex selector in its selector list argument.“
                    // @ref https://drafts.csswg.org/selectors-4/#specificity-rules
                    case '-moz-any':
                    case 'matches':
                    case 'not':
                    case 'has':
                        if (child.children?.first) {
                            // Calculate Specificity from nested SelectorList
                            const specificities = calculate(child.children.first);
                            if (specificities.length > 0) {
                                const max1 = max(...specificities);

                                // Adjust orig specificity
                                a += max1.a;
                                b += max1.b;
                                c += max1.c;
                            }
                        }

                        break;

                    // “The specificity of an :nth-child() or :nth-last-child() selector is the specificity of the pseudo class itself (counting as one pseudo-class selector) plus the specificity of the most specific complex selector in its selector list argument”
                    // @ref https://drafts.csswg.org/selectors-4/#specificity-rules
                    case 'nth-child':
                    case 'nth-last-child':
                        b += 1;

                        if (child.children?.first) {
                            const nthSelector = getNthSelectorList(child.children.first);
                            if (nthSelector) {
                                // Calculate Specificity from SelectorList
                                const specificities = calculate(nthSelector);
                                if (specificities.length > 0) {
                                    const max2 = max(...specificities);

                                    // Adjust orig specificity
                                    a += max2.a;
                                    b += max2.b;
                                    c += max2.c;
                                }
                            }
                        }
                        break;

                    // “The specificity of :host is that of a pseudo-class. The specificity of :host() is that of a pseudo-class, plus the specificity of its argument.”
                    // “The specificity of :host-context() is that of a pseudo-class, plus the specificity of its argument.”
                    // @ref https://drafts.csswg.org/css-scoping-1/#host-selector
                    case 'host-context':
                    case 'host':
                        b += 1;

                        if (child.children?.first) {
                            const childAST = getCompoundArgumentAST(child.children.first);
                            if (childAST) {
                                // Calculate Specificity from Selector
                                const childSpecificity = calculateForAST(childAST);

                                // Adjust orig specificity
                                a += childSpecificity.a;
                                b += childSpecificity.b;
                                c += childSpecificity.c;
                            }
                        }
                        break;

                    // Improper use of Pseudo-Class Selectors instead of a Pseudo-Element
                    // @ref https://developer.mozilla.org/en-US/docs/Web/CSS/Pseudo-elements#index
                    case 'after':
                    case 'before':
                    case 'first-letter':
                    case 'first-line':
                        c += 1;
                        break;

                    default:
                        b += 1;
                        break;
                }
                break;

            case 'PseudoElementSelector':
                switch (unescapeIdent(child.name).toLowerCase()) {
                    // The specificity of ::cue() and ::cue-region() is that of a pseudo-element,
                    // plus the specificity of its selector argument.
                    // @ref https://w3c.github.io/webvtt/#the-cue-pseudo-element
                    // @ref https://w3c.github.io/webvtt/#the-cue-region-pseudo-element
                    case 'cue':
                    case 'cue-region':
                        c += 1;

                        if (child.children?.first) {
                            const argSpecificities = calculate(child.children.first);
                            if (argSpecificities.length > 0) {
                                const maxCue = max(...argSpecificities);
                                a += maxCue.a;
                                b += maxCue.b;
                                c += maxCue.c;
                            }
                        }
                        break;

                    // “The specificity of ::slotted() is that of a pseudo-element, plus the specificity of its argument.”
                    // @ref https://drafts.csswg.org/css-scoping-1/#slotted-pseudo
                    case 'slotted':
                        c += 1;

                        if (child.children?.first) {
                            const childAST = getCompoundArgumentAST(child.children.first);
                            if (childAST) {
                                // Calculate Specificity from Selector
                                const childSpecificity = calculateForAST(childAST);

                                // Adjust orig specificity
                                a += childSpecificity.a;
                                b += childSpecificity.b;
                                c += childSpecificity.c;
                            }
                        }
                        break;

                    // The specificity of a named view transition pseudo-element selector with a `*` argument
                    // (and no class selector) is zero; with a <custom-ident> or <pt-class-selector> it is equivalent to a type selector.
                    // Without an argument (empty/non-functional), match ::highlight() and return zero.
                    // @ref https://drafts.csswg.org/css-view-transitions-2/#named-view-transition-pseudo
                    case 'view-transition-group':
                    case 'view-transition-group-children':
                    case 'view-transition-image-pair':
                    case 'view-transition-old':
                    case 'view-transition-new':
                        if (child.children?.size > 0) {
                            // The specificity of a view-transition selector with a * argument is zero.
                            if (isUniversalArgument(child.children.first)) {
                                break;
                            }
                            // The specificity of a view-transition selector with an argument is the same
                            // as for other pseudo-elements, and is equivalent to a type selector.
                            c += 1;
                        }
                        break;

                    // @ref https://drafts.csswg.org/css-highlight-api-1/#custom-highlight-pseudo
                    case 'highlight':
                        if (child.children?.size > 0) {
                            // The specificity of a ::highlight() selector with a * argument is zero.
                            if (isUniversalArgument(child.children.first)) {
                                break;
                            }
                            // The specificity of a ::highlight() selector with a <custom-ident> argument
                            // is equivalent to a type selector.
                            c += 1;
                        }
                        break;

                    default:
                        c += 1;
                        break;
                }
                break;

            case 'TypeSelector':
                // Omit namespace and ignore the universal selector.
                // @ref https://drafts.csswg.org/selectors-4/#type-nmsp
                // @ref https://drafts.csswg.org/selectors-4/#specificity-rules
                if (stripNamespace(child.name) !== '*') {
                    c += 1;
                }
                break;

            default:
                // NOOP
                break;
        }
    });

    return new Specificity({ a, b, c }, selectorAST);
};

const convertToAST = (source) => {
    // The passed in argument was a String.
    // ~> Let's try and parse to an AST
    if (typeof source === 'string' || source instanceof String) {
        try {
            return parse(source, {
                context: 'selectorList',
            });
        } catch (e) {
            throw new TypeError(`Could not convert passed in source '${source}' to SelectorList: ${e.message}`);
        }
    }

    // The passed in argument was an Object.
    // ~> Let's verify if it's a AST of the type Selector or SelectorList
    if (source instanceof Object) {
        if (source.type && ['Selector', 'SelectorList'].includes(source.type)) {
            return source;
        }

        // Manually parsing subtree when the child is of the type Raw, most likely due to https://github.com/csstree/csstree/issues/151
        if (source.type && source.type === 'Raw') {
            if (!source.value || !source.value.trim()) {
                return { type: 'SelectorList', children: [] };
            }

            try {
                return parse(source.value, {
                    context: 'selectorList',
                });
            } catch (e) {
                throw new TypeError(`Could not convert passed in source to SelectorList: ${e.message}`);
            }
        }

        throw new TypeError(`Passed in source is an Object but no AST / AST of the type Selector or SelectorList`);
    }

    throw new TypeError(`Passed in source is not a String nor an Object. I don't know what to do with it.`);
};

/**
 * @param {string} selector
 * @returns {Specificity[]}
 */
const calculate = (selector) => {
    // Quit while you're ahead
    if (!selector || ((typeof selector === 'string' || selector instanceof String) && !selector.trim())) {
        return [];
    }

    // Make sure we have a SelectorList AST
    // If not, an exception will be thrown
    const ast = convertToAST(selector);

    // Selector?
    if (ast.type === 'Selector') {
        return [calculateForAST(ast)];
    }

    // SelectorList?
    // ~> Calculate Specificity for each contained Selector
    if (ast.type === 'SelectorList') {
        const specificities = [];
        ast.children.forEach((childAST) => {
            const specificity = calculateForAST(childAST);
            specificities.push(specificity);
        });
        return specificities;
    }
};

export { calculate, calculateForAST };
