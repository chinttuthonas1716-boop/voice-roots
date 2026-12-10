import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const reqUrl = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || reqUrl.host;
  const proto = request.headers.get("x-forwarded-proto") || (reqUrl.protocol ? reqUrl.protocol.replace(":", "") : "http");
  const cleanHost = host.startsWith("0.0.0.0") ? host.replace("0.0.0.0", "localhost") : host;
  const origin = `${proto}://${cleanHost}`;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${origin}/api/auth/callback/google`;

  if (!clientId || clientId.trim() === "" || clientId === "your-google-client-id.apps.googleusercontent.com") {
    return NextResponse.json(
      {
        configured: false,
        error: "Google OAuth 2.0 Client ID is not configured.",
        setupInstructions: {
          documentation: "/docs/GOOGLE_AUTH_SETUP.md",
          requiredVariables: [
            "GOOGLE_CLIENT_ID",
            "GOOGLE_CLIENT_SECRET",
            "GOOGLE_REDIRECT_URI (optional, defaults to <origin>/api/auth/callback/google)",
          ],
          configuredRedirectUri: redirectUri,
          step1: "Create an OAuth 2.0 Web Application in Google Cloud Console.",
          step2: `Add '${origin}' to Authorized JavaScript Origins.`,
          step3: `Add '${redirectUri}' to Authorized Redirect URIs.`,
          step4: "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to environment variables.",
        },
      },
      { status: 200 }
    );
  }

  // Generate secure random state token to prevent CSRF attacks
  const state = crypto.randomBytes(32).toString("hex");

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: state,
    access_type: "offline",
    prompt: "select_account",
  });

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

  const response = NextResponse.json({
    configured: true,
    url: authUrl,
    state: state,
    redirectUri: redirectUri,
  });

  // Store state in a secure, HTTP-only cookie for verification during callback
  response.cookies.set("oauth_state", state, {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600, // 10 minutes expiry
  });

  return response;
}
