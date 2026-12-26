import { equal } from 'assert';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const cliPath = resolve(__dirname, '../bin/cli.js');

describe('CLI', () => {
    it('exits with 0 and prints specificity for valid selectors', () => {
        const result = spawnSync(process.execPath, [cliPath, 'header:where(#top) nav li:nth-child(2n), #doormat'], {
            encoding: 'utf8',
        });
        equal(result.status, 0);
        equal(result.stdout.trim(), '(0,1,3)\n(1,0,0)');
    });

    it('exits with 1 when selector argument is missing', () => {
        const result = spawnSync(process.execPath, [cliPath], {
            encoding: 'utf8',
        });
        equal(result.status, 1);
    });

    it('exits with 1 when selector fails to parse', () => {
        const result = spawnSync(process.execPath, [cliPath, '..invalid'], {
            encoding: 'utf8',
        });
        equal(result.status, 1);
    });
});
