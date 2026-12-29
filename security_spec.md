# Security Specification — Jusoor School Exam Platform

## 1. Data Invariants
1. **Default Deny**: Any path not explicitly matched is denied for both read and write.
2. **Admin-Only Configuration**: Only verified administrators (`hhh094956@gmail.com` with `email_verified == true`, or an existing `/admins/{uid}` document) may create, update, or delete `/platform_settings`, `/subjects`, `/exams`, or `/admins`, or read/delete `/submissions`.
3. **Student Score Privacy (PII Isolation)**: Students and unauthenticated visitors can NEVER read (`get` or `list`), update, or delete `/submissions`. They may only `create` a strictly validated submission referencing an existing active `examId` and `subjectId`.
4. **Active Catalog Scoping**: Non-admin reads (`get` and `list`) on `/subjects` and `/exams` are strictly gated on `resource.data.active == true`, preventing leakage of draft or unpublished exams.
5. **Strict Schema & Bounds**: Every string field has explicit `.size()` bounds; every ID matches `^[a-zA-Z0-9_\-]+$`; every array is bounded (`grades` 1..4, `questions` 1..100, `answers` 1..100); `createdAt` is immutable on update and timestamps must equal `request.time`.
6. **Referential Integrity**: An `Exam` cannot be created unless its referenced `subjectId` exists; a `Submission` cannot be created unless both its referenced `examId` and `subjectId` exist.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Denied)
1. **Shadow Field Injection on Subject Create**: `{ ..., "isAdmin": true }` -> Denied by `keys().hasOnly(...)`.
2. **Unverified Admin Email Spoof**: Auth token with `email == 'hhh094956@gmail.com'` and `email_verified == false` attempting to create an exam -> Denied by `email_verified == true`.
3. **Student Scraping All Grades**: Unauthenticated or non-admin user running `list` on `/submissions` -> Denied because only `isAdmin()` can read `/submissions`.
4. **Student Reading Unpublished Draft Exam**: Non-admin calling `get` on an exam where `active == false` -> Denied by `existing().active == true || isAdmin()`.
5. **Invalid Grade Injection**: Submission with `grade: 9` -> Denied by `data.grade in [3, 4, 5, 6]`.
6. **Score Inflation Beyond Total Points**: Submission with `score: 500, totalPoints: 10` -> Denied by `data.score <= data.totalPoints`.
7. **Forged Timestamp on Submission**: Submission with `submittedAt` set to a past client timestamp -> Denied by `incoming().submittedAt == request.time`.
8. **Orphaned Submission**: Submission referencing a non-existent `examId: "fake_exam_999"` -> Denied by `exists(/databases/$(database)/documents/exams/...)`.
9. **ID Poisoning**: Creating a submission with a 200-char or slash/space document ID -> Denied by `isValidId(submissionId)`.
10. **Denial-of-Wallet Oversized Question Array**: Exam with 101+ questions or `studentName` > 100 chars -> Denied by `.size()` bounds.
11. **Mutating Immutable `createdAt` on Exam Update**: Admin updating `createdAt` field -> Denied by `affectedKeys().hasOnly(...)` and `incoming().createdAt == existing().createdAt`.
12. **Self-Admin Privilege Escalation**: Non-admin attempting to create `/admins/{myUid}` -> Denied because `admins` writes require `isAdmin()`.
