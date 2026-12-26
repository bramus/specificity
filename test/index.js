import { deepEqual } from 'assert';
import { parse } from 'css-tree';

import Specificity from '../dist/index.js';

describe('CALCULATE', () => {
    describe('Examples from the spec', () => {
        it('* = (0,0,0)', () => {
            deepEqual(Specificity.calculate('*')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('li = (0,0,1)', () => {
            deepEqual(Specificity.calculate('li')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('ul li = (0,0,2)', () => {
            deepEqual(Specificity.calculate('ul li')[0].toObject(), { a: 0, b: 0, c: 2 });
        });
        it('UL OL+LI  = (0,0,3)', () => {
            deepEqual(Specificity.calculate('UL OL+LI ')[0].toObject(), { a: 0, b: 0, c: 3 });
        });
        it('H1 + *[REL=up] = (0,1,1)', () => {
            deepEqual(Specificity.calculate('H1 + *[REL=up]')[0].toObject(), { a: 0, b: 1, c: 1 });
        });
        it('UL OL LI.red = (0,1,3)', () => {
            deepEqual(Specificity.calculate('UL OL LI.red')[0].toObject(), { a: 0, b: 1, c: 3 });
        });
        it('LI.red.level = (0,2,1)', () => {
            deepEqual(Specificity.calculate('LI.red.level')[0].toObject(), { a: 0, b: 2, c: 1 });
        });
        it('#x34y = (1,0,0)', () => {
            deepEqual(Specificity.calculate('#x34y')[0].toObject(), { a: 1, b: 0, c: 0 });
        });
        it('#s12:not(FOO) = (1,0,1)', () => {
            deepEqual(Specificity.calculate('#s12:not(FOO)')[0].toObject(), { a: 1, b: 0, c: 1 });
        });
        it('.foo :is(.bar, #baz) = (1,1,0)', () => {
            deepEqual(Specificity.calculate('.foo :is(.bar, #baz)')[0].toObject(), { a: 1, b: 1, c: 0 });
        });
    });

    describe('Examples by Kilian', () => {
        it('header h1#sitetitle > .logo = (1,1,2)', () => {
            deepEqual(Specificity.calculate('header h1#sitetitle > .logo')[0].toObject(), { a: 1, b: 1, c: 2 });
        });
        it('ul > li:is(.highlighted, .active) = (0,1,2)', () => {
            deepEqual(Specificity.calculate('ul > li:is(.highlighted, .active)')[0].toObject(), { a: 0, b: 1, c: 2 });
        });
        it('header:where(#top) nav li:nth-child(2n + 1) = (0,1,3)', () => {
            deepEqual(Specificity.calculate('header:where(#top) nav li:nth-child(2n + 1)')[0].toObject(), { a: 0, b: 1, c: 3 });
        });
    });

    describe('Examples by Kilian, remixed', () => {
        it('header:has(#top) nav li:nth-child(2n + 1) = (1,1,3)', () => {
            deepEqual(Specificity.calculate('header:has(#top) nav li:nth-child(2n + 1)')[0].toObject(), { a: 1, b: 1, c: 3 });
        });
        it('header:has(#top) nav li:nth-child(2n + 1 of .foo) = (1,2,3)', () => {
            deepEqual(Specificity.calculate('header:has(#top) nav li:nth-child(2n + 1 of .foo)')[0].toObject(), { a: 1, b: 2, c: 3 });
        });
        it('header:has(#top) nav li:nth-child(2n + 1 of .foo, #bar) = (2,1,3)', () => {
            deepEqual(Specificity.calculate('header:has(#top) nav li:nth-child(2n + 1 of .foo, #bar)')[0].toObject(), { a: 2, b: 1, c: 3 });
        });
    });

    describe('Pseudo-Element Selector = (0,0,1)', () => {
        it('::after', () => {
            deepEqual(Specificity.calculate('::after')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::cue', () => {
            deepEqual(Specificity.calculate('::cue')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::before', () => {
            deepEqual(Specificity.calculate('::before')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::first-line', () => {
            deepEqual(Specificity.calculate('::first-line')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::first-letter', () => {
            deepEqual(Specificity.calculate('::first-letter')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::part(my-ident)', () => {
            deepEqual(Specificity.calculate('::part(my-ident)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::part(first-ident second-ident)', () => {
            deepEqual(Specificity.calculate('::part(first-ident second-ident)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::highlight & do not crash', () => {
            deepEqual(Specificity.calculate('::highlight')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::highlight() & do not crash', () => {
            deepEqual(Specificity.calculate('::highlight()')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::highlight(my-ident)', () => {
            deepEqual(Specificity.calculate('::highlight(my-ident)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::highlight(*)', () => {
            deepEqual(Specificity.calculate('::highlight(*)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::HIGHLIGHT(*)', () => {
            deepEqual(Specificity.calculate('::HIGHLIGHT(*)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::highlight( * )', () => {
            deepEqual(Specificity.calculate('::highlight( * )')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::highlight(/* all */ *)', () => {
            deepEqual(Specificity.calculate('::highlight(/* all */ *)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::highlight(/* * */ my-ident)', () => {
            deepEqual(Specificity.calculate('::highlight(/* * */ my-ident)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
    });

    describe('Pseudo-Element Selector ::cue and ::cue-region', () => {
        it('::cue', () => {
            deepEqual(Specificity.calculate('::cue')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::cue() & do not crash', () => {
            deepEqual(Specificity.calculate('::cue()')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::cue(b)', () => {
            deepEqual(Specificity.calculate('::cue(b)')[0].toObject(), { a: 0, b: 0, c: 2 });
        });
        it('::cue(.foo)', () => {
            deepEqual(Specificity.calculate('::cue(.foo)')[0].toObject(), { a: 0, b: 1, c: 1 });
        });
        it('::cue(#bar)', () => {
            deepEqual(Specificity.calculate('::cue(#bar)')[0].toObject(), { a: 1, b: 0, c: 1 });
        });
        it('::cue(b, #bar)', () => {
            deepEqual(Specificity.calculate('::cue(b, #bar)')[0].toObject(), { a: 1, b: 0, c: 1 });
        });
        it('::CUE(b)', () => {
            deepEqual(Specificity.calculate('::CUE(b)')[0].toObject(), { a: 0, b: 0, c: 2 });
        });
        it('::cue-region', () => {
            deepEqual(Specificity.calculate('::cue-region')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::cue-region() & do not crash', () => {
            deepEqual(Specificity.calculate('::cue-region()')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::cue-region(#bar)', () => {
            deepEqual(Specificity.calculate('::cue-region(#bar)')[0].toObject(), { a: 1, b: 0, c: 1 });
        });
    });

    describe('Pseudo-Element Selector ::slotted', () => {
        it('::slotted', () => {
            deepEqual(Specificity.calculate('::slotted')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::slotted() & do not crash', () => {
            deepEqual(Specificity.calculate('::slotted()')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::slotted(div#foo)', () => {
            deepEqual(Specificity.calculate('::slotted(div#foo)')[0].toObject(), { a: 1, b: 0, c: 2 });
        });
        it('::slotted(#foo invalid)', () => {
            deepEqual(Specificity.calculate('::slotted(#foo invalid)')[0].toObject(), { a: 1, b: 0, c: 1 });
        });
        it('::SLOTTED(div#foo)', () => {
            deepEqual(Specificity.calculate('::SLOTTED(div#foo)')[0].toObject(), { a: 1, b: 0, c: 2 });
        });
        it('::slotted(#foo.bar)', () => {
            deepEqual(Specificity.calculate('::slotted(#foo.bar)')[0].toObject(), { a: 1, b: 1, c: 1 });
        });
        it('::slotted(#foo.bar invalid)', () => {
            deepEqual(Specificity.calculate('::slotted(#foo.bar invalid)')[0].toObject(), { a: 1, b: 1, c: 1 });
        });
    });

    describe('Pseudo-Element Selector ::view-transition and friends', () => {
        // Default Specificity is 0,0,1...
        it('::view-transition', () => {
            deepEqual(Specificity.calculate('::view-transition')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::view-transition-old & do not crash', () => {
            deepEqual(Specificity.calculate('::view-transition-old')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::view-transition-old() & do not crash', () => {
            deepEqual(Specificity.calculate('::view-transition-old()')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::view-transition-group(test)', () => {
            deepEqual(Specificity.calculate('::view-transition-group(test)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::view-transition-group(.cls)', () => {
            deepEqual(Specificity.calculate('::view-transition-group(.cls)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::view-transition-group(*.cls)', () => {
            deepEqual(Specificity.calculate('::view-transition-group(*.cls)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::view-transition-group(test.cls)', () => {
            deepEqual(Specificity.calculate('::view-transition-group(test.cls)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::view-transition-group-children(test)', () => {
            deepEqual(Specificity.calculate('::view-transition-group-children(test)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::view-transition-image-pair(test)', () => {
            deepEqual(Specificity.calculate('::view-transition-image-pair(test)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::view-transition-old(test)', () => {
            deepEqual(Specificity.calculate('::view-transition-old(test)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::view-transition-new(test)', () => {
            deepEqual(Specificity.calculate('::view-transition-new(test)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });

        // Specificity is 0,0,0 when name equals *
        it('::view-transition-group(*)', () => {
            deepEqual(Specificity.calculate('::view-transition-group(*)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::view-transition-group-children(*)', () => {
            deepEqual(Specificity.calculate('::view-transition-group-children(*)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::view-transition-image-pair(*)', () => {
            deepEqual(Specificity.calculate('::view-transition-image-pair(*)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::view-transition-old(*)', () => {
            deepEqual(Specificity.calculate('::view-transition-old(*)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::view-transition-new(*)', () => {
            deepEqual(Specificity.calculate('::view-transition-new(*)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::VIEW-TRANSITION-NEW(*)', () => {
            deepEqual(Specificity.calculate('::VIEW-TRANSITION-NEW(*)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::view-transition-group( * )', () => {
            deepEqual(Specificity.calculate('::view-transition-group( * )')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::view-transition-group(* /* all */)', () => {
            deepEqual(Specificity.calculate('::view-transition-group(* /* all */)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
    });

    // @ref https://developer.mozilla.org/en-US/docs/Web/CSS/Pseudo-elements#index
    describe('Pseudo-Class improperly used instead of Pseudo-Element Selector = (0,0,1)', () => {
        it(':before', () => {
            deepEqual(Specificity.calculate(':before')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it(':BEFORE', () => {
            deepEqual(Specificity.calculate(':BEFORE')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it(':after', () => {
            deepEqual(Specificity.calculate(':after')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it(':AFTER', () => {
            deepEqual(Specificity.calculate(':AFTER')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it(':first-line', () => {
            deepEqual(Specificity.calculate(':first-line')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it(':first-letter', () => {
            deepEqual(Specificity.calculate(':first-letter')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
    });

    describe('Pseudo-Class Selector = (0,1,0)', () => {
        it(':hover', () => {
            deepEqual(Specificity.calculate(':hover')[0].toObject(), { a: 0, b: 1, c: 0 });
        });
        it(':focus', () => {
            deepEqual(Specificity.calculate(':focus')[0].toObject(), { a: 0, b: 1, c: 0 });
        });
        it('p:nth-child(1) = (0,1,1)', () => {
            deepEqual(Specificity.calculate('p:nth-child(1)')[0].toObject(), { a: 0, b: 1, c: 1 });
        });
        it('p:nth-child(2n+1) = (0,1,1)', () => {
            deepEqual(Specificity.calculate('p:nth-child(2n+1)')[0].toObject(), { a: 0, b: 1, c: 1 });
        });
        it('p:nth-child = (0,1,1) & do not crash', () => {
            deepEqual(Specificity.calculate('p:nth-child')[0].toObject(), { a: 0, b: 1, c: 1 });
        });
        it('p:nth-child() = (0,1,1) & do not crash', () => {
            deepEqual(Specificity.calculate('p:nth-child()')[0].toObject(), { a: 0, b: 1, c: 1 });
        });
    });

    describe('CSS :is(), :matches(), :-moz-any = Specificity of the most specific complex selector in its selector list argument', () => {
        it(':is(#foo, .bar, baz) = (1,0,0)', () => {
            deepEqual(Specificity.calculate(':is(#foo, .bar, baz)')[0].toObject(), { a: 1, b: 0, c: 0 });
        });
        it(':is(#a::before, .b) = (0,1,0) (drops invalid pseudo-element branch)', () => {
            deepEqual(Specificity.calculate(':is(#a::before, .b)')[0].toObject(), { a: 0, b: 1, c: 0 });
        });
        it(':is(::before) = (0,0,0)', () => {
            deepEqual(Specificity.calculate(':is(::before)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('div:is(::before) = (0,0,1)', () => {
            deepEqual(Specificity.calculate('div:is(::before)')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it(':is(:before, .b) = (0,1,0)', () => {
            deepEqual(Specificity.calculate(':is(:before, .b)')[0].toObject(), { a: 0, b: 1, c: 0 });
        });
        it(':is(:not(#a::before), .b) = (0,1,0)', () => {
            deepEqual(Specificity.calculate(':is(:not(#a::before), .b)')[0].toObject(), { a: 0, b: 1, c: 0 });
        });
        it(':is(:has(#a::after), .b) = (0,1,0)', () => {
            deepEqual(Specificity.calculate(':is(:has(#a::after), .b)')[0].toObject(), { a: 0, b: 1, c: 0 });
        });
        it(':is(:nth-child(2n of #a::before), .b) = (0,1,0)', () => {
            deepEqual(Specificity.calculate(':is(:nth-child(2n of #a::before), .b)')[0].toObject(), { a: 0, b: 1, c: 0 });
        });
        it(':is(#a:where(::before), .b) = (1,0,0)', () => {
            deepEqual(Specificity.calculate(':is(#a:where(::before), .b)')[0].toObject(), { a: 1, b: 0, c: 0 });
        });
        it(':is(#a:is(::before), .b) = (1,0,0)', () => {
            deepEqual(Specificity.calculate(':is(#a:is(::before), .b)')[0].toObject(), { a: 1, b: 0, c: 0 });
        });
        it(':matches(#foo, .bar, baz) = (1,0,0)', () => {
            deepEqual(Specificity.calculate(':matches(#foo, .bar, baz)')[0].toObject(), { a: 1, b: 0, c: 0 });
        });
        it(':-moz-any(#foo, .bar, baz) = (1,0,0)', () => {
            deepEqual(Specificity.calculate(':-moz-any(#foo, .bar, baz)')[0].toObject(), { a: 1, b: 0, c: 0 });
        });
        it(':has() & do not crash', () => {
            deepEqual(Specificity.calculate(':has()')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
    });

    describe('CSS :any() = (0,1,0)', () => {
        it(':any(#foo, .bar, baz) = (0,1,0)', () => {
            deepEqual(Specificity.calculate(':any(#foo, .bar, baz)')[0].toObject(), { a: 0, b: 1, c: 0 });
        });
        it(':-webkit-any(#foo, .bar, baz) = (0,1,0)', () => {
            deepEqual(Specificity.calculate(':-webkit-any(#foo, .bar, baz)')[0].toObject(), { a: 0, b: 1, c: 0 });
        });
    });

    describe('CSS empty :is, :matches, :any, :where = (0,0,0)', () => {
        it(':is = (0,0,0)', () => {
            deepEqual(Specificity.calculate(':is')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it(':matches = (0,0,0)', () => {
            deepEqual(Specificity.calculate(':matches')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it(':any = (0,0,0)', () => {
            deepEqual(Specificity.calculate(':any')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it(':where = (0,0,0)', () => {
            deepEqual(Specificity.calculate(':where')[0].toObject(), { a: 0, b: 0, c: 0 });
        });

        it(':is() = (0,0,0)', () => {
            deepEqual(Specificity.calculate(':is()')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it(':matches() = (0,0,0)', () => {
            deepEqual(Specificity.calculate(':matches()')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it(':any() = (0,0,0)', () => {
            deepEqual(Specificity.calculate(':any()')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it(':where() = (0,0,0)', () => {
            deepEqual(Specificity.calculate(':where()')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
    });

    describe('CSS :has() = Specificity of the most specific complex selector in its selector list argument', () => {
        it(':has(#foo, .bar, baz) = (1,0,0)', () => {
            deepEqual(Specificity.calculate(':has(#foo, .bar, baz)')[0].toObject(), { a: 1, b: 0, c: 0 });
        });
    });

    describe('CSS :not() = Specificity of the most specific complex selector in its selector list argument', () => {
        it(':not(#foo, .bar, baz) = (1,0,0)', () => {
            deepEqual(Specificity.calculate(':not(#foo, .bar, baz)')[0].toObject(), { a: 1, b: 0, c: 0 });
        });
    });

    describe('CSS :where() = Replaced by zero', () => {
        it(':where(#foo, .bar, baz) = (0,0,0)', () => {
            deepEqual(Specificity.calculate(':where(#foo, .bar, baz)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
    });

    describe('CSS :host() / :host-context() = Pseudo-class, plus the specificity of its argument', () => {
        it(':host = (0,1,0)', () => {
            deepEqual(Specificity.calculate(':host')[0].toObject(), { a: 0, b: 1, c: 0 });
        });
        it(':host() = (0,1,0) & do not crash', () => {
            deepEqual(Specificity.calculate(':host()')[0].toObject(), { a: 0, b: 1, c: 0 });
        });
        it(':host(#foo.bar) = (1,2,0)', () => {
            deepEqual(Specificity.calculate(':host(#foo.bar)')[0].toObject(), { a: 1, b: 2, c: 0 });
        });
        it(':host(#foo.bar invalid) = (1,2,0)', () => {
            deepEqual(Specificity.calculate(':host(#foo.bar invalid)')[0].toObject(), { a: 1, b: 2, c: 0 });
        });
        it(':host-context() = (0,1,0) & do not crash', () => {
            deepEqual(Specificity.calculate(':host-context()')[0].toObject(), { a: 0, b: 1, c: 0 });
        });
        it(':host-context(#foo.bar) = (1,2,0)', () => {
            deepEqual(Specificity.calculate(':host-context(#foo.bar)')[0].toObject(), { a: 1, b: 2, c: 0 });
        });
        it(':host-context(#foo.bar invalid) = (1,2,0)', () => {
            deepEqual(Specificity.calculate(':host-context(#foo.bar invalid)')[0].toObject(), { a: 1, b: 2, c: 0 });
        });
    });

    describe('Escaped pseudo-class and pseudo-element names', () => {
        it(':\\where(#id) = (0,0,0)', () => {
            deepEqual(Specificity.calculate(':\\where(#id)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it(':w\\68 ere(#id) = (0,0,0)', () => {
            deepEqual(Specificity.calculate(':w\\68 ere(#id)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it(':\\is(#id) = (1,0,0)', () => {
            deepEqual(Specificity.calculate(':\\is(#id)')[0].toObject(), { a: 1, b: 0, c: 0 });
        });
        it(':\\not(#id) = (1,0,0)', () => {
            deepEqual(Specificity.calculate(':\\not(#id)')[0].toObject(), { a: 1, b: 0, c: 0 });
        });
        it(':\\has(#id) = (1,0,0)', () => {
            deepEqual(Specificity.calculate(':\\has(#id)')[0].toObject(), { a: 1, b: 0, c: 0 });
        });
        it(':\\nth-child(2n of #id) = (1,1,0)', () => {
            deepEqual(Specificity.calculate(':\\nth-child(2n of #id)')[0].toObject(), { a: 1, b: 1, c: 0 });
        });
        it(':\\host(#id) = (1,1,0)', () => {
            deepEqual(Specificity.calculate(':\\host(#id)')[0].toObject(), { a: 1, b: 1, c: 0 });
        });
        it(':\\62 efore = (0,0,1)', () => {
            deepEqual(Specificity.calculate(':\\62 efore')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it(':bef\\ore = (0,0,1)', () => {
            deepEqual(Specificity.calculate(':bef\\ore')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('::\\slotted(#id) = (1,0,1)', () => {
            deepEqual(Specificity.calculate('::\\slotted(#id)')[0].toObject(), { a: 1, b: 0, c: 1 });
        });
        it('::\\view-transition-group(*) = (0,0,0)', () => {
            deepEqual(Specificity.calculate('::\\view-transition-group(*)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::\\highlight(*) = (0,0,0)', () => {
            deepEqual(Specificity.calculate('::\\highlight(*)')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('::\\63 ue(b) = (0,0,2)', () => {
            deepEqual(Specificity.calculate('::\\63 ue(b)')[0].toObject(), { a: 0, b: 0, c: 2 });
        });
        it('::c\\ue(b) = (0,0,2)', () => {
            deepEqual(Specificity.calculate('::c\\ue(b)')[0].toObject(), { a: 0, b: 0, c: 2 });
        });
    });

    // @ref https://developer.mozilla.org/en-US/docs/Web/CSS/Type_selectors#namespaces
    describe('Namespaced Selectors', () => {
        it('ns|* = (0,0,0)', () => {
            deepEqual(Specificity.calculate('ns|*')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('*|* = (0,0,0)', () => {
            deepEqual(Specificity.calculate('*|*')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('|* = (0,0,0)', () => {
            deepEqual(Specificity.calculate('|*')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('a\\|b|* = (0,0,0)', () => {
            deepEqual(Specificity.calculate('a\\|b|*')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('a\\\\|* = (0,0,0)', () => {
            deepEqual(Specificity.calculate('a\\\\|*')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
        it('ns|a = (0,0,1)', () => {
            deepEqual(Specificity.calculate('ns|a')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('a\\|b|div = (0,0,1)', () => {
            deepEqual(Specificity.calculate('a\\|b|div')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('ns|\\* = (0,0,1)', () => {
            deepEqual(Specificity.calculate('ns|\\*')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
        it('\\* = (0,0,1)', () => {
            deepEqual(Specificity.calculate('\\*')[0].toObject(), { a: 0, b: 0, c: 1 });
        });
    });

    describe('Calculate accepts multiple selectors (i.e. a SelectorList)', () => {
        it('foo, .bar = [(0,0,1),(0,1,0)]', () => {
            deepEqual(Specificity.calculate('foo, .bar')[0].toObject(), { a: 0, b: 0, c: 1 });
            deepEqual(Specificity.calculate('foo, .bar')[1].toObject(), { a: 0, b: 1, c: 0 });
        });
    });

    describe('Calculate accepts an empty or whitespace-only value', () => {
        it('"" = []', () => {
            deepEqual(Specificity.calculate(''), []);
        });
        it('"   " = []', () => {
            deepEqual(Specificity.calculate('   '), []);
        });
    });

    describe('Calculate handles nesting selectors', () => {
        it('& = (0,0,0)', () => {
            deepEqual(Specificity.calculate('&')[0].toObject(), { a: 0, b: 0, c: 0 });
        });
    });
});

describe('CALCULATE_FOR_SELECTOR_AST', () => {
    describe('Examples from the spec', () => {
        it('* = (0,0,0)', () => {
            deepEqual(Specificity.calculateForAST(parse('*', { context: 'selector' })).toObject(), { a: 0, b: 0, c: 0 });
        });
        it('li = (0,0,1)', () => {
            deepEqual(Specificity.calculateForAST(parse('li', { context: 'selector' })).toObject(), { a: 0, b: 0, c: 1 });
        });
        it('ul li = (0,0,2)', () => {
            deepEqual(Specificity.calculateForAST(parse('ul li', { context: 'selector' })).toObject(), { a: 0, b: 0, c: 2 });
        });
        it('UL OL+LI  = (0,0,3)', () => {
            deepEqual(Specificity.calculateForAST(parse('UL OL+LI ', { context: 'selector' })).toObject(), { a: 0, b: 0, c: 3 });
        });
        it('H1 + *[REL=up] = (0,1,1)', () => {
            deepEqual(Specificity.calculateForAST(parse('H1 + *[REL=up]', { context: 'selector' })).toObject(), { a: 0, b: 1, c: 1 });
        });
        it('UL OL LI.red = (0,1,3)', () => {
            deepEqual(Specificity.calculateForAST(parse('UL OL LI.red', { context: 'selector' })).toObject(), { a: 0, b: 1, c: 3 });
        });
        it('LI.red.level = (0,2,1)', () => {
            deepEqual(Specificity.calculateForAST(parse('LI.red.level', { context: 'selector' })).toObject(), { a: 0, b: 2, c: 1 });
        });
        it('#x34y = (1,0,0)', () => {
            deepEqual(Specificity.calculateForAST(parse('#x34y', { context: 'selector' })).toObject(), { a: 1, b: 0, c: 0 });
        });
        it('#s12:not(FOO) = (1,0,1)', () => {
            deepEqual(Specificity.calculateForAST(parse('#s12:not(FOO)', { context: 'selector' })).toObject(), { a: 1, b: 0, c: 1 });
        });
        it('.foo :is(.bar, #baz) = (1,1,0)', () => {
            deepEqual(Specificity.calculateForAST(parse('.foo :is(.bar, #baz)', { context: 'selector' })).toObject(), { a: 1, b: 1, c: 0 });
        });
    });

    describe('Edge cases with empty lists and Raw AST children', () => {
        it(':is() with empty SelectorList does not crash', () => {
            const ast = {
                type: 'Selector',
                children: [
                    {
                        type: 'PseudoClassSelector',
                        name: 'is',
                        children: { first: { type: 'SelectorList', children: [] } },
                    },
                ],
            };
            deepEqual(Specificity.calculateForAST(ast).toObject(), { a: 0, b: 0, c: 0 });
        });
        it(':is() with empty Raw child does not crash', () => {
            const ast = {
                type: 'Selector',
                children: [
                    {
                        type: 'PseudoClassSelector',
                        name: 'is',
                        children: { first: { type: 'Raw', value: '' } },
                    },
                ],
            };
            deepEqual(Specificity.calculateForAST(ast).toObject(), { a: 0, b: 0, c: 0 });
        });
        it(':host() with Raw child', () => {
            const ast = {
                type: 'Selector',
                children: [
                    {
                        type: 'PseudoClassSelector',
                        name: 'host',
                        children: { first: { type: 'Raw', value: '#foo.bar' } },
                    },
                ],
            };
            deepEqual(Specificity.calculateForAST(ast).toObject(), { a: 1, b: 2, c: 0 });
        });
        it('::slotted() with Raw child', () => {
            const ast = {
                type: 'Selector',
                children: [
                    {
                        type: 'PseudoElementSelector',
                        name: 'slotted',
                        children: { first: { type: 'Raw', value: 'div#foo' } },
                    },
                ],
            };
            deepEqual(Specificity.calculateForAST(ast).toObject(), { a: 1, b: 0, c: 2 });
        });
        it(':nth-child() with Raw child', () => {
            const ast = {
                type: 'Selector',
                children: [
                    {
                        type: 'PseudoClassSelector',
                        name: 'nth-child',
                        children: { first: { type: 'Raw', value: '2n+1 of #foo, .bar' } },
                    },
                ],
            };
            deepEqual(Specificity.calculateForAST(ast).toObject(), { a: 1, b: 1, c: 0 });
        });
    });
});

describe('COMPARE', () => {
    const sHigh = { a: 1, b: 0, c: 0 };
    const sMed = { a: 0, b: 1, c: 0 };
    const sLow = { a: 0, b: 0, c: 1 };

    const [sHighObject, sMedObject, sLowObject] = Specificity.calculate('#foo, .foo, baz');

    describe('compare (using plain Objects)', () => {
        it('compare(sHigh, sLow) = 1', () => {
            deepEqual(Specificity.compare(sHigh, sLow), 1);
        });
        it('compare(sLow, sHigh) = -1', () => {
            deepEqual(Specificity.compare(sLow, sHigh), -1);
        });
        it('compare(sMed, sMed) = 0', () => {
            deepEqual(Specificity.compare(sMed, sMed), 0);
        });
    });

    describe('compare (using Specificity Instances)', () => {
        it('compare(sHighObject, sLowObject) = 1', () => {
            deepEqual(Specificity.compare(sHighObject, sLowObject), 1);
        });
        it('compare(sLowObject, sHighObject) = -1', () => {
            deepEqual(Specificity.compare(sLowObject, sHighObject), -1);
        });
        it('compare(sMedObject, sMedObject) = 0', () => {
            deepEqual(Specificity.compare(sMedObject, sMedObject), 0);
        });
    });

    describe('greaterThan (using plain Objects)', () => {
        it('greaterThan(sHigh, sLow) = true', () => {
            deepEqual(Specificity.greaterThan(sHigh, sLow), true);
        });
        it('greaterThan(sLow, sHigh) = false', () => {
            deepEqual(Specificity.greaterThan(sLow, sHigh), false);
        });
        it('greaterThan(sMed, sMed) = false', () => {
            deepEqual(Specificity.greaterThan(sMed, sMed), false);
        });
    });

    describe('greaterThan (using Specificity Instances)', () => {
        it('greaterThan(sHighObject, sLowObject) = true', () => {
            deepEqual(Specificity.greaterThan(sHighObject, sLowObject), true);
        });
        it('greaterThan(sLowObject, sHighObject) = false', () => {
            deepEqual(Specificity.greaterThan(sLowObject, sHighObject), false);
        });
        it('greaterThan(sMedObject, sMedObject) = false', () => {
            deepEqual(Specificity.greaterThan(sMedObject, sMedObject), false);
        });
    });

    describe('lessThan (using plain Objects)', () => {
        it('lessThan(sHigh, sLow) = false', () => {
            deepEqual(Specificity.lessThan(sHigh, sLow), false);
        });
        it('lessThan(sLow, sHigh) = true', () => {
            deepEqual(Specificity.lessThan(sLow, sHigh), true);
        });
        it('lessThan(sMed, sMed) = false', () => {
            deepEqual(Specificity.lessThan(sMed, sMed), false);
        });
    });

    describe('Call lessThan with Specificity Instances', () => {
        it('lessThan(sHighObject, sLowObject) = false', () => {
            deepEqual(Specificity.lessThan(sHighObject, sLowObject), false);
        });
        it('lessThan(sLowObject, sHighObject) = true', () => {
            deepEqual(Specificity.lessThan(sLowObject, sHighObject), true);
        });
        it('lessThan(sMedObject, sMedObject) = false', () => {
            deepEqual(Specificity.lessThan(sMedObject, sMedObject), false);
        });
    });

    describe('equals (using plain Objects)', () => {
        it('equals(sHigh, sLow) = false', () => {
            deepEqual(Specificity.equals(sHigh, sLow), false);
        });
        it('equals(sLow, sHigh) = false', () => {
            deepEqual(Specificity.equals(sLow, sHigh), false);
        });
        it('equals(sMed, sMed) = true', () => {
            deepEqual(Specificity.equals(sMed, sMed), true);
        });
    });

    describe('equals (using Specificity Instances)', () => {
        it('equals(sHighObject, sLowObject) = false', () => {
            deepEqual(Specificity.equals(sHighObject, sLowObject), false);
        });
        it('equals(sLowObject, sHighObject) = false', () => {
            deepEqual(Specificity.equals(sLowObject, sHighObject), false);
        });
        it('equals(sMedObject, sMedObject) = true', () => {
            deepEqual(Specificity.equals(sMedObject, sMedObject), true);
        });
    });
});

describe('SORT', () => {
    const sHigh = { a: 1, b: 0, c: 0 };
    const sMed = { a: 0, b: 1, c: 0 };
    const sLow = { a: 0, b: 0, c: 1 };

    const notSorted = [sMed, sHigh, sLow];
    const sortedHighToLow = [sHigh, sMed, sLow];
    const sortedLowToHigh = [sLow, sMed, sHigh];

    const notSortedObjects = Specificity.calculate('.bar, #foo, baz');

    describe('sortAsc (using plain Objects)', () => {
        it('sortAsc(notSorted)', () => {
            deepEqual(Specificity.sortAsc(...notSorted), sortedLowToHigh);
        });
    });

    describe('sortAsc (using Specificity Instances)', () => {
        it('sortAsc(notSortedObjects)', () => {
            deepEqual(
                Specificity.sortAsc(...notSortedObjects).map((s) => s.value),
                sortedLowToHigh,
            );
        });
    });

    describe('sortDesc (using plain Objects)', () => {
        it('sortDesc(notSorted)', () => {
            deepEqual(Specificity.sortDesc(...notSorted), sortedHighToLow);
        });
    });

    describe('sortDesc (using Specificity Instances)', () => {
        it('sortDesc(notSortedObjects)', () => {
            deepEqual(
                Specificity.sortDesc(...notSortedObjects).map((s) => s.value),
                sortedHighToLow,
            );
        });
        it('sortDesc preserves input order for equal specificities', () => {
            const equalObjects = Specificity.calculate('#a, #b, .c');
            deepEqual(
                Specificity.sortDesc(...equalObjects).map((s) => s.selectorString()),
                ['#a', '#b', '.c'],
            );
        });
    });
});

describe('FILTER', () => {
    const sHigh = { a: 1, b: 0, c: 0 };
    const sMed = { a: 0, b: 1, c: 0 };
    const sLow = { a: 0, b: 0, c: 1 };

    const notSorted = [sMed, sHigh, sLow];

    const notSortedObjects = Specificity.calculate('.bar, #foo, baz');

    describe('max (using plain Objects)', () => {
        it('max(notSorted)', () => {
            deepEqual(Specificity.max(...notSorted), sHigh);
        });
    });

    describe('max (using Specificity Instances)', () => {
        it('max(notSortedObjects)', () => {
            deepEqual(Specificity.max(...notSortedObjects).value, sHigh);
        });
        it('max preserves first item on equal specificities', () => {
            const [s1, s2] = Specificity.calculate('#a, #b');
            deepEqual(Specificity.max(s1, s2).selectorString(), '#a');
        });
    });

    describe('min (using plain Objects)', () => {
        it('min(notSorted)', () => {
            deepEqual(Specificity.min(...notSorted), sLow);
        });
    });

    describe('min (using Specificity Instances)', () => {
        it('min(notSortedObjects)', () => {
            deepEqual(Specificity.min(...notSortedObjects).value, sLow);
        });
    });
});
