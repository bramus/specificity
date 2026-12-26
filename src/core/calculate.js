import parse from 'css-tree/selector-parser';
import Specificity from '../index.js';
import { max } from './../util/index.js';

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
                switch (child.name.toLowerCase()) {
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

                    // “The specificity of an :is(), :not(), or :has() pseudo-class is replaced by the specificity of the most specific complex selector in its selector list argument.“
                    case '-moz-any':
                    case 'is':
                    case 'matches':
                    case 'not':
                    case 'has':
                        if (child.children?.first) {
                            // Calculate Specificity from nested SelectorList
                            const max1 = max(...calculate(child.children.first));

                            // Adjust orig specificity
                            a += max1.a;
                            b += max1.b;
                            c += max1.c;
                        }

                        break;

                    // “The specificity of an :nth-child() or :nth-last-child() selector is the specificity of the pseudo class itself (counting as one pseudo-class selector) plus the specificity of the most specific complex selector in its selector list argument”
                    case 'nth-child':
                    case 'nth-last-child':
                        b += 1;

                        if (child.children?.first?.selector) {
                            // Calculate Specificity from SelectorList
                            const max2 = max(...calculate(child.children.first.selector));

                            // Adjust orig specificity
                            a += max2.a;
                            b += max2.b;
                            c += max2.c;
                        }
                        break;

                    // “The specificity of :host is that of a pseudo-class. The specificity of :host() is that of a pseudo-class, plus the specificity of its argument.”
                    // “The specificity of :host-context() is that of a pseudo-class, plus the specificity of its argument.”
                    case 'host-context':
                    case 'host':
                        b += 1;

                        if (child.children?.first?.children) {
                            // Workaround to a css-tree bug in which it allows complex selectors instead of only compound selectors
                            // We work around it by filtering out any Combinator and successive Selectors
                            const childAST = { type: 'Selector', children: [] };
                            let foundCombinator = false;
                            child.children.first.children.forEach((entry) => {
                                if (foundCombinator) return false;
                                if (entry.type === 'Combinator') {
                                    foundCombinator = true;
                                    return false;
                                }
                                childAST.children.push(entry);
                            });

                            // Calculate Specificity from Selector
                            const childSpecificity = calculate(childAST)[0];

                            // Adjust orig specificity
                            a += childSpecificity.a;
                            b += childSpecificity.b;
                            c += childSpecificity.c;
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
                switch (child.name.toLowerCase()) {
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

                        if (child.children?.first?.children) {
                            // Workaround to a css-tree bug in which it allows complex selectors instead of only compound selectors
                            // We work around it by filtering out any Combinator and successive Selectors
                            const childAST = { type: 'Selector', children: [] };
                            let foundCombinator = false;
                            child.children.first.children.forEach((entry) => {
                                if (foundCombinator) return false;
                                if (entry.type === 'Combinator') {
                                    foundCombinator = true;
                                    return false;
                                }
                                childAST.children.push(entry);
                            });

                            // Calculate Specificity from Selector
                            const childSpecificity = calculate(childAST)[0];

                            // Adjust orig specificity
                            a += childSpecificity.a;
                            b += childSpecificity.b;
                            c += childSpecificity.c;
                        }
                        break;

                    case 'view-transition-group':
                    case 'view-transition-group-children':
                    case 'view-transition-image-pair':
                    case 'view-transition-old':
                    case 'view-transition-new':
                        // The specificity of a view-transition selector with a * argument is zero.
                        if (isUniversalArgument(child.children?.first)) {
                            break;
                        }
                        // The specificity of a view-transition selector with an argument is the same
                        // as for other pseudo - elements, and is equivalent to a type selector.
                        c += 1;
                        break;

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
                // Omit namespace
                let typeSelector = child.name;
                if (typeSelector.includes('|')) {
                    typeSelector = typeSelector.split('|')[1];
                }

                // “Ignore the universal selector”
                if (typeSelector !== '*') {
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
    if (!selector) {
        return [];
    }

    // Make sure we have a SelectorList AST
    // If not, an exception will be thrown
    const ast = convertToAST(selector);

    // Selector?
    if (ast.type === 'Selector') {
        return [calculateForAST(selector)];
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
