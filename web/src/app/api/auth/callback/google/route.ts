import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ROLE_DEFINITIONS, type UserProfile } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const reqUrl = new URL(request.url);
  const code = reqUrl.searchParams.get("code");
  const state = reqUrl.searchParams.get("state");
  const error = reqUrl.searchParams.get("error");
  const errorDescription = reqUrl.searchParams.get("error_description");

  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || reqUrl.host;
  const proto = request.headers.get("x-forwarded-proto") || (reqUrl.protocol ? reqUrl.protocol.replace(":", "") : "http");
  const cleanHost = host.startsWith("0.0.0.0") ? host.replace("0.0.0.0", "localhost") : host;
  const origin = `${proto}://${cleanHost}`;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${origin}/api/auth/callback/google`;

  // 1. Handle user cancellation or provider error
  if (error) {
    const errorMsg = errorDescription || error || "Google sign-in was cancelled.";
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(error)}&message=${encodeURIComponent(errorMsg)}`, origin)
    );
  }

  // 2. Validate mandatory authorization code
  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=missing_code&message=Authorization+code+not+provided+by+Google", origin)
    );
  }

  // 3. CSRF State Validation
  const savedState = request.cookies.get("oauth_state")?.value;
  if (!state || !savedState || state !== savedState) {
    return NextResponse.redirect(
      new URL("/login?error=invalid_state&message=OAuth+security+state+mismatch.+Please+try+signing+in+again.", origin)
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL("/login?error=configuration_missing&message=Google+OAuth+credentials+not+configured+on+server.", origin)
    );
  }

  try {
    // 4. Secure Server-to-Server Token Exchange with Google Token Endpoint
    const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenResp.ok) {
      const errBody = await tokenResp.text();
      return NextResponse.redirect(
        new URL(`/login?error=token_exchange_failed&message=${encodeURIComponent("Failed to exchange token with Google.")}`, origin)
      );
    }

    const tokenData = await tokenResp.json();
    const accessToken = tokenData.access_token;

    // 5. Fetch Verified Google User Profile
    const userInfoResp = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!userInfoResp.ok) {
      return NextResponse.redirect(
        new URL("/login?error=userinfo_failed&message=Failed+to+fetch+verified+user+profile+from+Google.", origin)
      );
    }

    const googleUser = await userInfoResp.json();
    const userEmail = googleUser.email;
    const userName = googleUser.name || userEmail.split("@")[0];
    const googleSub = googleUser.sub;

    if (!userEmail) {
      return NextResponse.redirect(
        new URL("/login?error=missing_email&message=Google+account+did+not+provide+an+email+address.", origin)
      );
    }

    // 6. Establish Authenticated Session
    const sessionToken = `vr_tok_google_${crypto.randomBytes(24).toString("hex")}`;
    const userProfile: UserProfile = {
      id: `usr_google_${googleSub.substring(0, 12)}`,
      name: userName,
      email: userEmail,
      role: "contributor",
      roleTitle: ROLE_DEFINITIONS.contributor.title,
      clanOrCommunity: "Community Oral Circle",
      location: "Global",
      languages: ["English"],
      verifiedElder: false,
      contributionsCount: 1,
      memberSince: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
      bio: "Authenticated via Google Single Sign-On.",
      avatarInitials: userName.slice(0, 2).toUpperCase(),
      token: sessionToken,
    };

    // 7. Redirect to Dashboard with active session cookie
    const response = NextResponse.redirect(new URL("/dashboard?auth=google_success", origin));

    // Clear one-time oauth state cookie
    response.cookies.delete("oauth_state");

    // Set secure HTTP-only session cookie
    response.cookies.set("vr_session", sessionToken, {
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 3600, // 7 days
    });

    // Set client-accessible user cookie so frontend immediately recognizes authenticated session
    response.cookies.set("vr_user", JSON.stringify(userProfile), {
      path: "/",
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 3600,
    });

    return response;
  } catch (err: any) {
    return NextResponse.redirect(
      new URL(`/login?error=server_error&message=${encodeURIComponent(err?.message || "Unexpected authentication error.")}`, origin)
    );
  }
}
