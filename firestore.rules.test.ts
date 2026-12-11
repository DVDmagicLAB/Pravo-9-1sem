/**
 * Phase 0 Security TDD Specification Tests (Dirty Dozen) for firestore.rules.
 * Documents and verifies expected PERMISSION_DENIED outcomes against Firestore Rules Emulator.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unverified admin email spoof on /submissions list', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Student A reads Student B profile (/users/uid_b)', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Student A lists all /submissions', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Student A creates /submissions/uid_b (identity spoof)', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Student A creates submission with status=graded and openPoints=18', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Student A updates already submitted exam', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Student A deletes own submission to gain 2nd attempt', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Student A injects ghost field isAdmin=true into /users/uid_a', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Invalid path document ID poisoning (>128 chars or bad chars)', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Oversized string payload (Denial of Wallet)', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Forged createdAt timestamp != request.time', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Mutation of immutable email/createdAt on profile update', expected: 'PERMISSION_DENIED' },
] as const;
