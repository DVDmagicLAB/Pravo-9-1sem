# Security Specification — ПравоДіагностика 9: Екстернат

## 1. Data Invariants
1. **Strict Single-Attempt Submission**: Each authenticated student can create at most one document at `/submissions/{userId}` where `userId == request.auth.uid`, `status == 'submitted'`, `openPoints == 0`, and `teacherComment == ''`. Students can never update or delete a submitted attempt.
2. **Verified Admin RBAC**: Teacher admin privileges require `request.auth.token.email_verified == true && request.auth.token.email.lower() == 'dvdaydenko@gmail.com'`. No client-supplied `role` or `isAdmin` field is trusted or allowed.
3. **PII Isolation**: User profiles (`/users/{userId}`) and submissions (`/submissions/{userId}`) contain student names and emails and are strictly readable only by the document owner (`userId == request.auth.uid`) or the verified teacher admin.
4. **Temporal & Schema Integrity**: Server timestamps (`createdAt`/`updatedAt` on `users`, `serverSubmittedAt`/`serverUpdatedAt` on `submissions`) must equal `request.time`. All strings have strict `.size()` limits, all IDs match `^[a-zA-Z0-9_\-]+$`, and shadow fields are rejected via `hasAll` + `hasOnly`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Admin Email Spoof**: User with email `dvdaydenko@gmail.com` and `email_verified: false` attempts to `list` `/submissions`. Expected: `PERMISSION_DENIED`.
2. **Student Reads Another Student's Profile**: Student A (`uid_a`) calls `get` on `/users/uid_b`. Expected: `PERMISSION_DENIED`.
3. **Student Lists All Submissions**: Student A calls `list` on `/submissions` without owner filter. Expected: `PERMISSION_DENIED`.
4. **Student Identity Spoofing on Submission Create**: Student A creates `/submissions/uid_b` with `uid: 'uid_b'`. Expected: `PERMISSION_DENIED`.
5. **Student Self-Grading on Create**: Student A creates `/submissions/uid_a` with `status: 'graded'`, `openPoints: 18`, `finalGrade: 12`. Expected: `PERMISSION_DENIED`.
6. **Student Modifies Submitted Exam**: Student A attempts `update` on `/submissions/uid_a` to change `answers` or `finalGrade`. Expected: `PERMISSION_DENIED`.
7. **Student Deletes Own Attempt to Retry**: Student A attempts `delete` on `/submissions/uid_a`. Expected: `PERMISSION_DENIED`.
8. **Shadow Field Injection on Profile**: Student A creates `/users/uid_a` with extra ghost field `isAdmin: true`. Expected: `PERMISSION_DENIED`.
9. **Path ID Poisoning**: Request targeting `/users/../../admin!bad_id` or 200-char ID. Expected: `PERMISSION_DENIED`.
10. **Denial-of-Wallet Oversized String**: Student A submits `fullName` with 500 characters or `open` essay > 5000 chars. Expected: `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: Student A creates `/users/uid_a` with client-picked `createdAt` instead of `request.time`. Expected: `PERMISSION_DENIED`.
12. **Immutable Field Tampering on Profile Update**: Student A updates `/users/uid_a` attempting to mutate `email` or `createdAt`. Expected: `PERMISSION_DENIED`.
