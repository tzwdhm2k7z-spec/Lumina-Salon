
import test from 'node:test';
import assert from 'node:assert/strict';
import AppError from './AppError.js';

// Test 1: Check error message
test('keeps the message that was passed in', () => {
  const err = new AppError('Title is required', 400);

  assert.equal(err.message, 'Title is required');
});

// Test 2: Check status code
test('keeps the status code that was passed in', () => {
  const err = new AppError('Route not found', 404);

  assert.equal(err.statusCode, 404);
});

// Test 3: Check error inheritance
test('is an Error, so it can be thrown', () => {
  const err = new AppError('Route not found', 404);

  assert.ok(err instanceof Error);

  assert.throws(() => {
    throw err;
  }, AppError);
});
