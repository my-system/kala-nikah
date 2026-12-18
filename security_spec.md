# KalaNikah Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Owner Sovereignty**: Only a verified authenticated owner (`request.auth.uid == ownerUid && request.auth.token.email_verified == true`) can create, edit, publish, or delete an `/invitations/{invitationId}` document. `ownerUid` and `createdAt` are immutable after creation.
2. **Published Gate for Guests**: Unauthenticated guests may only `get` `/invitations/{invitationId}` when `status == 'published'`, and may never `list` `/invitations`.
3. **Subcollection Master Gate**: Every subcollection (`wishes`, `giftConfirmations`, `guests`) validates parent `/invitations/{invitationId}` existence and ownership/published status via `get()`.
4. **PII Isolation**:
   - `/users/{userId}` is strictly owner-only (`get`, `create`, `update`, `delete`); no `list`.
   - `/invitations/{invitationId}/guests/{guestId}` contains guest phone numbers and is strictly owner-only (`get`, `list`, `create`, `update`, `delete`).
   - `/invitations/{invitationId}/giftConfirmations/{confirmId}` contains sender names and transfer amounts; guests may only `create` on a published invitation, while `get`, `list`, and `delete` are strictly owner-only.
5. **Temporal Integrity & Volumetric Bounds**: All `createdAt` and `updatedAt` timestamps must strictly equal `request.time`. Every string field has explicit `.size()` bounds matching `firebase-blueprint.json`.
6. **Tier Immutability**: Clients may only create invitations with `tier == 'trial'`, and `tier` cannot be escalated or modified from client writes (reserved strictly for server-side payment gateway webhooks using the Admin SDK).
7. **Moderation Enforcement**: Public guests creating wishes may only set `hidden: true` when the parent invitation explicitly enables `rsvp_wishes.moderationEnabled == true`.
8. **Private Draft Isolation**: Unpublished draft edits on published invitations are stored in `/invitations/{invitationId}/private/draft`, strictly readable/writable/deletable only by the verified parent invitation owner (`allow list: if false`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Identity Spoofing on Invitation Create**: Authenticated user A creates `/invitations/test-slug` with `ownerUid: "user-B"`.
2. **Shadow Field Injection on Invitation**: Owner creates or updates `/invitations/bagas-nadin` including an undocumented ghost key `isAdmin: true`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to write `/users/{uid}`, `/invitations/{slug}`, or `/invitations/{slug}/private/draft`.
4. **Owner Hijack on Update**: Owner attempts to update `ownerUid` or `createdAt` on an existing invitation or `private/draft`.
5. **Public Invitation Scraping**: Unauthenticated or non-owner user executes `list` on `/invitations` or `/invitations/{slug}/private`.
6. **Draft Snooping**: Unauthenticated guest attempts `get` on `/invitations/secret-draft` (`status == 'draft'`) or `/invitations/bagas-nadin/private/draft`.
7. **PII Leak — Guest Roster Read**: Non-owner authenticated user attempts `get` or `list` on `/invitations/bagas-nadin/guests`.
8. **PII Leak — Gift Confirmation Read**: Non-owner or guest attempts `get` or `list` on `/invitations/bagas-nadin/giftConfirmations`.
9. **Hidden Wish Spoofing**: Guest creates a wish in `/invitations/bagas-nadin/wishes/{id}` with `hidden: true` (when moderation is disabled) or forged client `createdAt` (`!= request.time`).
10. **Wish Value Poisoning**: Guest submits a wish with `guestCount: 999` or a 5KB `message` string (> 320 chars).
11. **Path ID Poisoning**: Attacker writes to `/invitations/../../evil-id-with-spaces-and-1kb-junk` (`!isValidId(id)`) or `/invitations/bagas-nadin/private/other-doc`.
12. **Orphan Subcollection Write**: Guest creates a wish or gift confirmation under a non-existent or `draft` invitation ID.
