# Security Specification — PABLO'S BLOG

## 1. Data Invariants
1. Only the verified administrator (`omkar.dutta050@gmail.com` with `email_verified == true`) can create, edit, or delete blog posts (`/posts/{postId}`) and update site profile settings (`/siteSettings/{settingId}`).
2. All blog post documents strictly conform to `BlogPost` schema keys (`hasAll` + `hasOnly`), type checks, string/size bounds, slug regex `^[a-z0-9-]+$`, and server timestamps (`request.time`), with immutable `authorUid` and `createdAt`.
3. Public blog posts never store PII (`email`).
4. Newsletter subscriber emails (`/subscribers/{subscriberId}`) are write-once (`create`) for visitors with email format validation and server `createdAt`, while `get`, `list`, and `delete` are strictly restricted to the verified admin.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated post create -> DENIED
2. Authenticated non-admin user post create -> DENIED
3. Email spoofing (`email == 'omkar.dutta050@gmail.com'`, `email_verified == false`) -> DENIED
4. Shadow field injection (`isAdmin: true` in `/posts/{id}`) -> DENIED
5. Oversized post body (`> 50,000` chars) or oversized ID (`> 128` chars) -> DENIED
6. Invalid slug format (`"My Bad Slug!"`) -> DENIED
7. Client-forged `createdAt` or `updatedAt` timestamp -> DENIED
8. Update attempt mutating immutable `authorUid` or `createdAt` -> DENIED
9. Non-admin post delete -> DENIED
10. Non-admin `get` or `list` on `/subscribers` -> DENIED (prevents PII leak)
11. Invalid subscriber email payload (`"not-an-email"`) -> DENIED
12. Non-admin write to `/siteSettings/profile` -> DENIED
