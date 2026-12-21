import test from 'node:test';import {execFileSync} from 'node:child_process';
test('check passes',()=>{execFileSync('node',[new URL('./check-site.mjs',import.meta.url).pathname])});
