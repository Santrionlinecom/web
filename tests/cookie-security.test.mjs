import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

// Exercise the copy used by SvelteKit, not Wrangler's independent cookie dependency.
const requireKit = createRequire(new URL('../node_modules/@sveltejs/kit/package.json', import.meta.url));
const { parse, serialize } = requireKit('cookie');

test('cookie SvelteKit: nama, path, dan domain berisi separator ditolak', () => {
	assert.throws(() => serialize('bad;name', 'value'), TypeError);
	assert.throws(() => serialize('session', 'value', { path: '/;injected' }), TypeError);
	assert.throws(() => serialize('session', 'value', { domain: 'example.test;injected' }), TypeError);
});

test('cookie SvelteKit: encoding dan atribut sesi standar tetap kompatibel', () => {
	const encoded = serialize('session', 'synthetic value', {
		httpOnly: true, secure: true, sameSite: 'lax', path: '/'
	});
	assert.equal(encoded, 'session=synthetic%20value; Path=/; HttpOnly; Secure; SameSite=Lax');
	assert.equal(parse('session=synthetic%20value').session, 'synthetic value');
});
