# Auth & Access Module

Security model, flows, and hardening notes for `apps/api/src/modules/auth`.

## Scope

Login, logout, refresh, session lifecycle, user/role/permission management,
2FA (TOTP), invitations, audit logging, and all related rate limiting.

## Token Model

| Token | Payload extras | Lifetime | Purpose |
| --- | --- | --- | --- |
| Access | `sessionId` | 7d | Authorizes every authenticated request |
| Refresh | `sessionId`, `type: "refresh"` | 30d | Issued/rotated by `POST /api/auth/refresh` |
| Invite | `type: "invite"` | 7d | One-time user invitation (`/api/auth/invitations/accept-invite`) |
| Temp | `type: "temp"` | 5m | Short-lived operations (e.g. password reset flow) |

All tokens are signed with **HS256 only** (`JwtService.algorithm`). The
verifier pins `algorithms: [HS256]`, so algorithm-confusion attacks
(`alg: none`, RS/HMAC confusion) are rejected.

`JwtService.verifyAccess` **rejects any token carrying a `type` claim**.
Refresh, invite, and temp tokens can therefore never be used as access tokens,
even if the signing secret were leaked.

## Session Lifecycle

- Every successful login creates a `sessions` row and embeds its `id`
  (`sessionId`) in both the access and refresh tokens.
- **Every authenticated request** re-validates the session row:
  exists, not revoked, not expired, owned by the token's `userId`
  (`plugins/auth.plugin.ts`). Revoking a session invalidates the token
  immediately, not at expiry.
- `POST /api/auth/refresh` validates the refresh token against the session
  (**hash comparison of the raw token**), then **rotates**: the old session is
  revoked and a new session/token pair is issued. Replaying a used refresh
  token is detected (hash mismatch) and **revokes the whole session**.
- `POST /api/auth/logout` revokes the current session only (when called with a
  session-scoped token). A device-wide logout (no session id) revokes all.
- `POST /api/auth/change-password` verifies the current password, rejects
  password reuse, and **revokes all sessions** for the user.

## Login Lockout

- Failed logins are recorded in `login_attempts`.
- `SessionService.checkLoginAllowed` counts failures within the last
  **15 minutes** and rejects once `MAX_LOGIN_ATTEMPTS` (5) is reached.
- The 15-minute cutoff is actually applied to the query (`gte` on
  `createdAt`), so old failures expire and the account unlocks.

## 2FA

- `POST /api/auth/2fa/setup` requires the **current password** before a new
  TOTP secret is generated (prevents silent secret overwrite by a session
  hijacker).
- `POST /api/auth/2fa/verify` is rate limited to **10 requests / 15 minutes**
  to blunt TOTP brute force.

## Rate Limits

| Route | Limit |
| --- | --- |
| `POST /api/auth/login` | 10 / 15 min |
| `POST /api/auth/refresh` | 20 / 15 min |
| `POST /api/auth/2fa/verify` | 10 / 15 min |
| `POST /api/auth/2fa/setup` | 5 / 15 min |
| `POST /api/auth/invitations/accept-invite` | 10 / 15 min |

## Authorization

`UserService.hasPermission` performs a **single joined query**
(`user_roles → roles → role_permissions → permissions`), scoped by
`roles.companyId` and `permissions.name`. It returns `true` for the user's
own company and `false` otherwise; permissions are never resolved across
tenants.

## Invitations

`POST /api/auth/invitations/invite` issues a signed invite token. **Known
limitation:** the codebase has no email provider, so the token is returned in
the API response for the operator to deliver manually. Wire the token into an
email/notification provider before production.

## Audit Logging

- Security-sensitive actions (`login`, `logout`, `password_change`, 2FA
  changes, invitations) write to `audit_logs`.
- `AuditService.listByCompany` returns
  `{ items, total, page, limit, totalPages }`.

## Testing

```sh
cd apps/api
bun run test          # unit tests incl. jwt / session / password / auth service
bun test --coverage   # coverage report
```

Critical invariants covered by tests (`src/__tests__`):

- Access tokens cannot be issued/verified from refresh, invite, or temp tokens.
- `alg: none` and cross-algorithm tokens are rejected.
- Refresh-token replay revokes the session.
- `changePassword` revokes all sessions.
- The login lockout window is actually enforced.
- `rotateSession` always revokes the old session before creating a new one.

## Environment

- `JWT_SECRET` must be a high-entropy random value (>= 32 chars) and **never**
  the `.env.example` default in production.
- `DATABASE_URL` must point at the managed database.
