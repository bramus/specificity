import { deepEqual, ok } from 'assert';
import { existsSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

import packageinfo from './../package.json' with { type: 'json' };

const __dirname = dirname(fileURLToPath(import.meta.url));

describe('STANDALONE EXPORTS', async () => {
    const expected = {
        './core': ['calculate', 'calculateForAST'],
        './util': ['compare', 'equals', 'greaterThan', 'lessThan', 'max', 'min', 'sortAsc', 'sortDesc'],
        './compare': ['compare', 'equals', 'greaterThan', 'lessThan'],
        './filter': ['max', 'min'],
        './sort': ['sortAsc', 'sortDesc'],
    };

    // Build list of exported subpaths
    const exported = {};
    for (const [subpath_key, subpath_contents] of Object.entries(packageinfo.exports)) {
        if (subpath_key != '.' && subpath_contents['import']) {
            const imported = await import(`./../${subpath_contents['import']}`);
            exported[subpath_key] = Object.keys(imported);
        }
    }

    describe('The subpath exports export the correct set of functions', () => {
        for (const [key, functions] of Object.entries(expected)) {
            it(`${key} exports ${functions.length} functions (${exported[key]})`, () => {
                deepEqual(exported[key], functions);
            });
        }
    });

    describe('Every export entry exposes an existing TypeScript declaration file', () => {
        for (const [key, contents] of Object.entries(packageinfo.exports)) {
            if (typeof contents.types === 'string') {
                it(`${key} defines types (${contents.types})`, () => {
                    ok(existsSync(resolve(__dirname, '..', contents.types)));
                });
            } else {
                for (const [condition, target] of Object.entries(contents)) {
                    it(`${key} (${condition}) defines types (${target.types})`, () => {
                        ok(target.types);
                        ok(existsSync(resolve(__dirname, '..', target.types)));
                    });
                }
            }
        }
    });
});
