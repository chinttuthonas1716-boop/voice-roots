# Google OAuth 2.0 Setup Guide for Voice Roots

Voice Roots requires genuine OAuth 2.0 identity credentials to verify cultural contributors, elders, and researchers under customary data sovereignty (OCAP) protocols. Synthetic or simulated identity authentication is strictly prohibited in production.

---

## 1. Prerequisites

1. Access to the [Google Cloud Console](https://console.cloud.google.com/).
2. A registered Google Cloud Project (e.g. `voice-roots-prod`).

---

## 2. Step-by-Step Configuration

### Step A: Configure OAuth Consent Screen
1. Navigate to **Google Cloud Console** → **APIs & Services** → **OAuth consent screen**.
2. Select **External** (or **Internal** if using Google Workspace).
3. Fill in:
   - **App name**: `Voice Roots Oral Heritage Platform`
   - **User support email**: Your admin email (e.g. `admin@voiceroots.ai`)
   - **Developer contact information**: Your contact email
4. Under **Scopes**, add:
   - `openid`
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
5. Save and continue.

### Step B: Create OAuth 2.0 Client Credentials
1. Navigate to **APIs & Services** → **Credentials** → **Create Credentials** → **OAuth client ID**.
2. Set **Application type**: `Web application`.
3. Set **Name**: `Voice Roots Web Client`.
4. Add **Authorized JavaScript Origins**:
   - Local development: `http://localhost:3000`
   - Local network Wi-Fi: `http://192.168.1.8:3000`
   - Production/Tunnel domain: `https://<your-domain>.trycloudflare.com` or `https://voice-roots.onrender.com`
5. Add **Authorized Redirect URIs**:
   - Local development: `http://localhost:3000/api/auth/callback/google`
   - Local network Wi-Fi: `http://192.168.1.8:3000/api/auth/callback/google`
   - Production/Tunnel domain: `https://<your-domain>.trycloudflare.com/api/auth/callback/google` or `https://voice-roots.onrender.com/api/auth/callback/google`
6. Click **Create** and copy your **Client ID** and **Client Secret**.

---

## 3. Environment Variables Configuration

Add the credentials to your `.env.local` (local) or production hosting environment (e.g., Render Dashboard / Vercel):

```bash
# Google OAuth 2.0 Client Credentials
GOOGLE_CLIENT_ID="1234567890-abcdefg.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-your-secret-key-here"

# Public Client ID for frontend evaluation (optional, falls back to GOOGLE_CLIENT_ID)
NEXT_PUBLIC_GOOGLE_CLIENT_ID="1234567890-abcdefg.apps.googleusercontent.com"

# Optional explicit redirect URI override (defaults to current origin + /api/auth/callback/google)
GOOGLE_REDIRECT_URI="http://localhost:3000/api/auth/callback/google"
```

---

## 4. Authentication Flow Mechanics

1. User clicks **Sign in with Google**.
2. Voice Roots requests `/api/auth/google/url`, generating a cryptographically secure 32-byte hex `state` token saved in a secure HTTP-only cookie.
3. User is directed to Google's official OAuth consent screen (`https://accounts.google.com/o/oauth2/v2/auth`).
4. Google redirects back to `/api/auth/callback/google` with `code` and `state`.
5. The Voice Roots backend verifies `state` against the HTTP-only cookie (preventing CSRF), exchanges `code` with `https://oauth2.googleapis.com/token`, and queries `https://openidconnect.googleapis.com/v1/userinfo`.
6. An authenticated session cookie (`vr_session`) and client profile (`vr_user`) are established with 7-day retention.
7. User is securely redirected to `/dashboard?auth=google_success`.
