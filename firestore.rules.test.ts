import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('firestore.rules includes default-deny global safety net and all blueprint collections', () => {
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  for (const pathKey of Object.keys(blueprint.firestore)) {
    const collectionName = pathKey.split('/')[1];
    assert.ok(rules.includes(`match /${collectionName}/`), `Missing match block for ${collectionName}`);
  }
});

test('firestore.rules enforces email verification, strict keys, PII isolation, and no blanket list reads on orders/inquiries', () => {
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
  assert.ok(rules.includes('match /private/{docId}'));
  assert.ok(rules.includes("incoming().role == 'CUSTOMER'"));
  assert.ok(rules.includes('resource.data.userId == request.auth.uid'));
  assert.ok(rules.includes('affectedKeys().hasOnly'));
  assert.ok(!rules.includes('allow list: if isSignedIn();'));
});
