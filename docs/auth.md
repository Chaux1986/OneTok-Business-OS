# Auth & Access Module

Security model, flows, and hardening notes for `apps/api/src/modules/auth`.

## Scope

Login, logout, refresh, session lifecycle, user/role/permission management,
2FA (TOTP), invitations, audit logging, and all related rate limiting.

## Token Model

| Token | Payload extras | Lifetime | Purpose |
| --- | --- | --- | --- |
| Access | `sessionId` | 15m | Authorizes every authenticated request |
| Refresh | `sessionId`, `type: "refresh"` | 30d | Issued/rotated by `POST /api/auth/refresh`; stored in an HttpOnly cookie |
| SSE | `sessionId`, `type: "sse"` | 1m | Per-connection auth for `GET /api/notifications/stream` |
| Invite | `type: "invite"` | 7d | One-time user invitation (`/api/auth/invitations/accept-invite`) |
| Temp | `type: "temp"` | 5m | Short-lived operations (e.g. password reset flow) |

All tokens are signed with **HS256 only** (`JwtService.algorithm`). The
verifier pins `algorithms: [HS256]`, so algorithm-confusion attacks
(`alg: none`, RS/HMAC confusion) are rejected.

`JwtService.verifyAccess` **rejects any token carrying a `type` claim**.
Refresh, invite, and temp tokens can therefore never be used as access tokens,
even if the signing secret were leaked.

## Browser Token Storage (HttpOnly cookie)

- The **access token lives only in JS memory** (`apps/web/src/lib/api.ts`
  module variable) with a **15-minute lifetime**. It is never written to
  `localStorage`/`sessionStorage`, so a stored-XSS payload cannot read it, and
  if one is stolen it expires quickly. The web client transparently refreshes
  via the cookie on 401.
- The **refresh token is set in the `otk_refresh` HttpOnly cookie**:
  `httpOnly` (JS can't read it), `sameSite: "lax"` (CSRF on the cookie-based
  refresh endpoint is blocked), `secure` in production (HTTPS required),
  `path: /api/auth` (only sent to auth routes), `maxAge: 30d`.
- The cookie is set on register, login, 2FA-verify, and refresh; it is cleared
  on logout. `POST /api/auth/refresh` accepts the refresh token **only via
  the `otk_refresh` cookie** — a body field is rejected. Refresh is therefore
  CSRF-protected by `SameSite=Lax`, and a refresh token stolen from an old
  response body can no longer be redeemed.
- The refresh token is **never returned in response bodies** — the HttpOnly
  cookie is the only channel a browser gets it through. Login/register/2FA
  responses return only `{ user, token }`; refresh returns only `{ token }`.
- On boot the web app refreshes via the cookie, then calls `GET /api/auth/me`;
  legacy `localStorage` auth keys are purged.
- Tabs coordinate over a `BroadcastChannel` (`otk_auth`): a tab that refreshes
  shares the new access token, so sibling tabs adopt it instead of refreshing
  (and rotating) themselves. Logout is also broadcast, so a session revoked in
  one tab logs out the others.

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
  token is detected (hash mismatch) and **revokes the whole session**. The
  rotation makes the pre-refresh access token (bound to the old session)
  invalid immediately.
- `POST /api/auth/logout` **revokes the session server-side** and clears the
  `otk_refresh` cookie. The web client fires a best-effort logout before
  clearing its in-memory state, so a session can only be reused if the logout
  request fails to arrive.
- `POST /api/auth/change-password` verifies the current password, rejects
  password reuse, and **revokes all sessions** for the user.

## SSE (notifications)

- `POST /api/notifications/ticket` (authenticated) issues a **1-minute
  `type: "sse"` token** embedding `sessionId`.
- `GET /api/notifications/stream` accepts the ticket as `?token=`, verifies it
  with `JwtService.verifySse` (rejects any non-`sse` token) and re-checks the
  session row for liveness. It still falls back to the standard `authenticate`
  header flow, so access tokens are never sent in URLs.
- The web client fetches a fresh ticket per connect/reconnect; a ticket's
  1-minute TTL bounds how long a leaked query-string token stays valid.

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
bun run smoke-cookie.ts   # E2E: register → cookie refresh → rotation → logout (needs a live DB)
bun test --coverage   # coverage report
```

Critical invariants covered by tests (`src/__tests__`):

- Access tokens cannot be issued/verified from refresh, invite, or temp tokens.
- `alg: none` and cross-algorithm tokens are rejected.
- Refresh-token replay revokes the session.
- `changePassword` revokes all sessions.
- The login lockout window is actually enforced.
- `rotateSession` always revokes the old session before creating a new one.

The E2E smoke test additionally verifies the cookie attributes (`HttpOnly`,
`SameSite=Lax`, `Path=/api/auth`), cookie rotation on refresh, that a
pre-rotation access token is rejected, that logout clears the cookie and
revokes the session, and that a replayed refresh cookie after logout is
rejected.

## Environment

- `JWT_SECRET` must be a high-entropy random value (>= 32 chars) and **never**
  the `.env.example` default in production.
- The refresh cookie is `secure` in production: the API must be served over
  HTTPS there, or the browser will silently drop the cookie and refresh will
  fail.
- Cross-origin cookie auth needs the web app's origin in the API's CORS
  allowlist (set `CORS_ORIGIN` in production; it defaults to the local dev
  origins). A missing origin silently breaks `withCredentials` requests.
- `DATABASE_URL` must point at the managed database.
