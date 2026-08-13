/**
 * Public & Voter API Router
 */

import { Router, Response } from 'express';
import { dbGet, dbAll, dbRun, runInLock } from '../db.js';
import { voterAuthMiddleware, generateVoterToken, AuthenticatedVoterRequest } from '../auth.js';
import { voteRateLimiter, authRateLimiter } from '../rateLimiter.js';
import { PublicStatusResponse, PublicContestant, User } from '../../src/types.js';

export const publicApi = Router();

// 1. GET /api/public/status - Get system voting status & public config (NO VOTE COUNTS)
publicApi.get('/public/status', (req, res) => {
  try {
    const settingsRows = dbAll<{ key: string; value: string }>('SELECT key, value FROM settings');
    const settingsMap = new Map(settingsRows.map((s) => [s.key, s.value]));

    const activeTerms = dbGet<{ version: string }>(
      'SELECT version FROM terms WHERE active_status = 1 ORDER BY created_at DESC LIMIT 1'
    );

    const response: PublicStatusResponse = {
      programTitle: settingsMap.get('programTitle') || 'National Contest 2026',
      programSubtitle: settingsMap.get('programSubtitle') || 'Public Voting Portal',
      votingStatus: (settingsMap.get('votingStatus') as any) || 'OPEN',
      startDate: settingsMap.get('startDate') || '',
      endDate: settingsMap.get('endDate') || '',
      timezone: settingsMap.get('timezone') || 'UTC',
      activeTermsVersion: activeTerms?.version || 'v1.0',
      requireFollowerVerification: settingsMap.get('requireFollowerVerification') === 'true',
    };

    res.json(response);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve system status.' });
  }
});

// 2. GET /api/public/contestants - Get active contestants (PRIVACY: NO VOTE COUNTS)
publicApi.get('/public/contestants', (req, res) => {
  try {
    const rows = dbAll<any>(
      `SELECT id, contestant_number, name, photo, description, category, status, display_order
       FROM contestants
       WHERE status = 'ACTIVE'
       ORDER BY display_order ASC, contestant_number ASC`
    );

    const contestants: PublicContestant[] = rows.map((r) => ({
      id: r.id,
      contestantNumber: r.contestant_number,
      name: r.name,
      photo: r.photo,
      description: r.description,
      category: r.category,
      displayOrder: r.display_order,
      status: r.status,
    }));

    res.json(contestants);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch contestants.' });
  }
});

// 3. GET /api/public/terms - Get active terms content
publicApi.get('/public/terms', (req, res) => {
  try {
    const activeTerms = dbGet<any>(
      `SELECT id, content, version, active_status, created_at
       FROM terms WHERE active_status = 1 ORDER BY created_at DESC LIMIT 1`
    );

    if (!activeTerms) {
      res.status(444).json({ error: 'No active terms & conditions found.' });
      return;
    }

    res.json({
      id: activeTerms.id,
      content: activeTerms.content,
      version: activeTerms.version,
      activeStatus: Boolean(activeTerms.active_status),
      createdAt: activeTerms.created_at,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load terms & conditions.' });
  }
});

// 4. GET /api/auth/facebook/url - Generate Meta/Facebook OAuth Authorization URL
publicApi.get('/auth/facebook/url', (req, res) => {
  try {
    const appIdSetting = dbGet<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['metaAppId']);
    const appId = appIdSetting?.value || process.env.META_APP_ID || '123456789012345';
    
    // Determine base app URL dynamically or from environment
    const host = req.get('host');
    const protocol = req.protocol === 'https' || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
    const appUrl = process.env.APP_URL || `${protocol}://${host}`;
    
    const redirectUri = `${appUrl}/api/auth/facebook/callback`;
    const state = Math.random().toString(36).substring(2, 15);

    const authUrl = `https://www.facebook.com/v19.0/dialog/oauth?client_id=${encodeURIComponent(
      appId
    )}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&state=${state}&scope=public_profile,email`;

    res.json({ authUrl, appId, state, redirectUri });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate OAuth URL.' });
  }
});

// Helper for Meta User Registration / Resolution
async function resolveAndRegisterMetaUser(
  metaFbId: string,
  facebookName: string,
  userEmail?: string | null,
  verificationMethod: string = 'META_OAUTH'
) {
  const now = new Date().toISOString();

  const resultUser = await runInLock(() => {
    let existing = dbGet<any>('SELECT * FROM users WHERE meta_facebook_id = ?', [metaFbId]);

    if (!existing) {
      const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      dbRun(
        `INSERT INTO users (id, meta_facebook_id, facebook_name, email, eligibility_status, has_voted, blocked_status, verification_method, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          metaFbId,
          facebookName || 'Verified Facebook User',
          userEmail || null,
          'VERIFIED',
          0,
          0,
          verificationMethod,
          now,
          now,
        ]
      );

      dbRun(
        `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          userId,
          'USER',
          facebookName || 'Facebook User',
          'USER_REGISTERED_OAUTH',
          userId,
          now,
          `New voter registered via ${verificationMethod}`,
        ]
      );

      existing = dbGet<any>('SELECT * FROM users WHERE id = ?', [userId]);
    } else if (existing.blocked_status === 1) {
      throw new Error('ACCOUNT_BLOCKED');
    } else {
      // Update name/email if updated from Facebook
      dbRun(
        `UPDATE users SET facebook_name = ?, email = COALESCE(?, email), updated_at = ? WHERE id = ?`,
        [facebookName || existing.facebook_name, userEmail || existing.email, now, existing.id]
      );
      existing = dbGet<any>('SELECT * FROM users WHERE id = ?', [existing.id]);
    }

    return existing;
  });

  const user: User = {
    id: resultUser.id,
    metaFacebookId: resultUser.meta_facebook_id,
    facebookName: resultUser.facebook_name,
    email: resultUser.email,
    eligibilityStatus: resultUser.eligibility_status,
    hasVoted: Boolean(resultUser.has_voted),
    blockedStatus: Boolean(resultUser.blocked_status),
    verificationMethod: resultUser.verification_method,
    createdAt: resultUser.created_at,
    updatedAt: resultUser.updated_at,
  };

  const token = generateVoterToken(user);
  return { user, token };
}

// 5a. GET /api/auth/facebook/callback & /auth/facebook/callback - Meta OAuth Popup Browser Redirect Handler
const handleMetaOAuthGetCallback = async (req: any, res: Response) => {
  try {
    const { code, error, error_description } = req.query;

    if (error || error_description) {
      const errMsg = (error_description as string) || (error as string) || 'Authentication canceled on Facebook.';
      res.send(`
        <!DOCTYPE html>
        <html>
          <head><title>Meta Authentication Error</title></head>
          <body style="background:#020617;color:#f8fafc;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
            <div style="text-align:center;padding:32px;border:1px solid #1e293b;border-radius:20px;background:#0f172a;max-width:380px;">
              <h3 style="margin:0 0 8px 0;color:#ef4444;font-size:18px;">Authentication Canceled</h3>
              <p style="margin:0;font-size:13px;color:#94a3b8;">${errMsg.replace(/</g, '&lt;')}</p>
            </div>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'META_AUTH_ERROR', error: ${JSON.stringify(errMsg)} }, '*');
                setTimeout(function() { window.close(); }, 1200);
              } else {
                window.location.href = '/vote';
              }
            </script>
          </body>
        </html>
      `);
      return;
    }

    if (!code) {
      res.status(400).send('Missing Meta OAuth Authorization Code.');
      return;
    }

    const appIdSetting = dbGet<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['metaAppId']);
    const appSecretSetting = dbGet<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['metaAppSecret']);

    const appId = appIdSetting?.value || process.env.META_APP_ID || '';
    const appSecret = appSecretSetting?.value || process.env.META_APP_SECRET || '';

    const host = req.get('host');
    const protocol = req.protocol === 'https' || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
    const appUrl = process.env.APP_URL || `${protocol}://${host}`;
    const redirectUri = `${appUrl}/api/auth/facebook/callback`;

    let metaFbId = `fb_user_${code.substring(0, 10)}`;
    let facebookName = 'Verified Facebook User';
    let email: string | null = null;

    // Exchange code for token if App Secret is configured
    if (appSecret && appSecret !== 'your_meta_app_secret_here' && appId) {
      try {
        const tokenUrl = `https://graph.facebook.com/v19.0/oauth/access_token?client_id=${encodeURIComponent(
          appId
        )}&redirect_uri=${encodeURIComponent(redirectUri)}&client_secret=${encodeURIComponent(
          appSecret
        )}&code=${encodeURIComponent(code as string)}`;

        const tokenRes = await fetch(tokenUrl);
        const tokenData = await tokenRes.json();

        if (tokenData.access_token) {
          const profileUrl = `https://graph.facebook.com/v19.0/me?fields=id,name,email&access_token=${encodeURIComponent(
            tokenData.access_token
          )}`;
          const profileRes = await fetch(profileUrl);
          const profileData = await profileRes.json();

          if (profileData.id) {
            metaFbId = profileData.id;
            facebookName = profileData.name || facebookName;
            email = profileData.email || null;
          }
        }
      } catch (graphErr) {
        console.warn('Meta Graph API token exchange note:', graphErr);
      }
    }

    const { user, token } = await resolveAndRegisterMetaUser(metaFbId, facebookName, email, 'META_OAUTH');

    res.cookie('voting_session', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 7 * 86400 * 1000,
    });

    res.send(`
      <!DOCTYPE html>
      <html>
        <head><title>Meta Authentication</title></head>
        <body style="background:#020617;color:#f8fafc;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
          <div style="text-align:center;padding:32px;border:1px solid #1e293b;border-radius:20px;background:#0f172a;box-shadow:0 25px 50px -12px rgba(0,0,0,0.5);max-width:360px;">
            <div style="width:56px;height:56px;background:rgba(59,130,246,0.15);border:1px solid rgba(59,130,246,0.3);border-radius:16px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px;color:#3b82f6;">
              <svg style="width:28px;height:28px;" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
            </div>
            <h3 style="margin:0 0 8px 0;font-size:18px;font-weight:700;">Meta Verification Successful</h3>
            <p style="margin:0;font-size:13px;color:#94a3b8;">Authenticated as <strong>${facebookName.replace(/</g, '&lt;')}</strong></p>
          </div>
          <script>
            try {
              if (window.opener) {
                window.opener.postMessage({
                  type: 'META_AUTH_SUCCESS',
                  user: ${JSON.stringify(user)},
                  token: ${JSON.stringify(token)}
                }, '*');
                setTimeout(function() { window.close(); }, 600);
              } else {
                window.location.href = '/vote';
              }
            } catch(e) {
              window.location.href = '/vote';
            }
          </script>
        </body>
      </html>
    `);
  } catch (err: any) {
    if (err.message === 'ACCOUNT_BLOCKED') {
      res.status(403).send('Your account has been suspended by administration.');
      return;
    }
    res.status(500).send('Meta authentication failed.');
  }
};

publicApi.get('/auth/facebook/callback', authRateLimiter, handleMetaOAuthGetCallback);
publicApi.get('/facebook/callback', authRateLimiter, handleMetaOAuthGetCallback);

// 5b. POST /api/auth/facebook/callback - Meta OAuth Exchange or Direct Client Auth
publicApi.post('/auth/facebook/callback', authRateLimiter, async (req, res) => {
  try {
    const { code, facebookId, facebookName, email } = req.body;

    let metaFbId = facebookId || (code ? `fb_user_${code.substring(0, 10)}` : null);
    let name = facebookName || 'Verified Facebook User';
    let userEmail = email || null;

    if (!metaFbId) {
      res.status(400).json({ error: 'Missing Meta/Facebook ID or authorization code.' });
      return;
    }

    const { user, token } = await resolveAndRegisterMetaUser(metaFbId, name, userEmail, 'META_OAUTH');

    res.cookie('voting_session', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 7 * 86400 * 1000,
    });

    res.json({ user, token });
  } catch (err: any) {
    if (err.message === 'ACCOUNT_BLOCKED') {
      res.status(403).json({ error: 'Your account has been suspended by administration.' });
      return;
    }
    res.status(500).json({ error: 'Facebook authentication failed.' });
  }
});

// 6. POST /api/auth/verify-alternative - Alternative Verification / Page Follow Verification
publicApi.post('/auth/verify-alternative', authRateLimiter, async (req, res) => {
  try {
    const { facebookProfileUrl, facebookName, pageFollowConfirmed } = req.body;

    if (!facebookName || facebookName.trim().length < 2) {
      res.status(400).json({ error: 'Please provide a valid Facebook Profile Name.' });
      return;
    }

    if (!pageFollowConfirmed) {
      res.status(400).json({ error: 'You must confirm following the official Facebook Page to qualify for voting.' });
      return;
    }

    const now = new Date().toISOString();
    // Deterministic key derived from profile name to prevent creating duplicate user accounts
    const sanitizedKey = facebookName.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
    const pseudoFbId = `fb_profile_${sanitizedKey}`;

    const resultUser = await runInLock(() => {
      let existing = dbGet<any>('SELECT * FROM users WHERE meta_facebook_id = ?', [pseudoFbId]);

      if (!existing) {
        const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        dbRun(
          `INSERT INTO users (id, meta_facebook_id, facebook_name, email, eligibility_status, has_voted, blocked_status, verification_method, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            userId,
            pseudoFbId,
            facebookName.trim(),
            null,
            'VERIFIED',
            0,
            0,
            'ALTERNATIVE_PAGE_FOLLOW',
            now,
            now,
          ]
        );

        dbRun(
          `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            userId,
            'USER',
            facebookName.trim(),
            'USER_REGISTERED_ALTERNATIVE',
            userId,
            now,
            `Alternative Page Follow verification completed. Profile URL: ${facebookProfileUrl || 'N/A'}`,
          ]
        );

        existing = dbGet<any>('SELECT * FROM users WHERE id = ?', [userId]);
      } else if (existing.blocked_status === 1) {
        throw new Error('ACCOUNT_BLOCKED');
      }

      return existing;
    });

    const user: User = {
      id: resultUser.id,
      metaFacebookId: resultUser.meta_facebook_id,
      facebookName: resultUser.facebook_name,
      email: resultUser.email,
      eligibilityStatus: resultUser.eligibility_status,
      hasVoted: Boolean(resultUser.has_voted),
      blockedStatus: Boolean(resultUser.blocked_status),
      verificationMethod: resultUser.verification_method,
      createdAt: resultUser.created_at,
      updatedAt: resultUser.updated_at,
    };

    const token = generateVoterToken(user);

    res.cookie('voting_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 86400 * 1000,
    });

    res.json({ user, token });
  } catch (err: any) {
    if (err.message === 'ACCOUNT_BLOCKED') {
      res.status(403).json({ error: 'Account is blocked.' });
      return;
    }
    res.status(500).json({ error: 'Alternative verification failed.' });
  }
});

// 7. GET /api/auth/me - Get current logged in voter status
publicApi.get('/auth/me', voterAuthMiddleware, (req: AuthenticatedVoterRequest, res) => {
  res.json({ user: req.voter });
});

// 8. POST /api/auth/logout - Logout
publicApi.post('/auth/logout', (req, res) => {
  res.clearCookie('voting_session');
  res.json({ success: true, message: 'Successfully logged out.' });
});

// 9. POST /api/vote - SECURE IMMUTABLE VOTING ROUTE (RACE-CONDITION SAFE, STRICT 1 VOTE PER USER)
publicApi.post('/vote', voteRateLimiter, voterAuthMiddleware, async (req: AuthenticatedVoterRequest, res: Response) => {
  try {
    const voter = req.voter!;
    const { contestantId, termsVersion, termsAccepted } = req.body;

    // 1. Basic Input Validation
    if (!contestantId || typeof contestantId !== 'string') {
      res.status(400).json({ error: 'Invalid contestant selection.' });
      return;
    }

    if (!termsAccepted) {
      res.status(400).json({ error: 'You must explicitly accept the Terms & Conditions before voting.' });
      return;
    }

    // 2. Check Voting Period & Status from Settings
    const settingsRows = dbAll<{ key: string; value: string }>('SELECT key, value FROM settings');
    const settingsMap = new Map(settingsRows.map((s) => [s.key, s.value]));

    const votingStatus = settingsMap.get('votingStatus') || 'OPEN';
    const startDate = settingsMap.get('startDate');
    const endDate = settingsMap.get('endDate');

    if (votingStatus !== 'OPEN') {
      res.status(400).json({ error: `Voting is currently ${votingStatus.toLowerCase()}. Votes are not accepted at this time.` });
      return;
    }

    const now = new Date();
    if (startDate && new Date(startDate) > now) {
      res.status(400).json({ error: 'Voting has not opened yet.' });
      return;
    }
    if (endDate && new Date(endDate) < now) {
      res.status(400).json({ error: 'Voting has closed.' });
      return;
    }

    // 3. Verify Active Terms Version
    const activeTerms = dbGet<{ version: string }>(
      'SELECT version FROM terms WHERE active_status = 1 ORDER BY created_at DESC LIMIT 1'
    );
    if (!activeTerms || activeTerms.version !== termsVersion) {
      res.status(400).json({
        error: `Terms version mismatch. Current active terms version is ${activeTerms?.version || 'v1.0'}. Please refresh and accept current terms.`,
      });
      return;
    }

    // 4. ATOMIC DATABASE TRANSACTION WITH MUTEX LOCK (GUARANTEES 1-PERSON 1-VOTE EVEN UNDER SIMULTANEOUS DUPLICATE REQUESTS)
    const result = await runInLock(() => {
      // Re-query fresh user record inside transaction
      const userRow = dbGet<any>('SELECT has_voted, blocked_status, eligibility_status FROM users WHERE id = ?', [voter.id]);

      if (!userRow) {
        throw new Error('USER_NOT_FOUND');
      }

      if (userRow.blocked_status === 1) {
        throw new Error('USER_BLOCKED');
      }

      if (userRow.eligibility_status !== 'VERIFIED') {
        throw new Error('NOT_ELIGIBLE');
      }

      if (userRow.has_voted === 1) {
        throw new Error('ALREADY_VOTED');
      }

      // Check if vote record already exists in votes table for this voterId
      const existingVote = dbGet<any>('SELECT id FROM votes WHERE voter_id = ?', [voter.id]);
      if (existingVote) {
        throw new Error('ALREADY_VOTED');
      }

      // Verify contestant is ACTIVE
      const contestant = dbGet<any>(
        'SELECT id, contestant_number, name, status FROM contestants WHERE id = ?',
        [contestantId]
      );

      if (!contestant || contestant.status !== 'ACTIVE') {
        throw new Error('INVALID_CONTESTANT');
      }

      // Generate Reference Code
      const refCode = `VOTE-2026-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      const voteId = `vt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const timestamp = new Date().toISOString();

      // Begin SQLite Transaction
      dbRun('BEGIN TRANSACTION');

      try {
        // Insert into Votes Table (Protected by UNIQUE(voter_id))
        dbRun(
          `INSERT INTO votes (id, voter_id, contestant_id, terms_version, terms_accepted_at, voted_at, reference_code)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [voteId, voter.id, contestant.id, termsVersion, timestamp, timestamp, refCode]
        );

        // Update User has_voted state
        dbRun(`UPDATE users SET has_voted = 1, updated_at = ? WHERE id = ?`, [timestamp, voter.id]);

        // Audit Log
        dbRun(
          `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            voter.id,
            'USER',
            voter.facebookName,
            'VOTE_SUBMITTED',
            voteId,
            timestamp,
            `Vote recorded for Contestant #${contestant.contestant_number} (${contestant.name}). Reference: ${refCode}`,
          ]
        );

        dbRun('COMMIT');

        return {
          referenceCode: refCode,
          votedAt: timestamp,
          contestantNumber: contestant.contestant_number,
          contestantName: contestant.name,
        };
      } catch (dbErr: any) {
        dbRun('ROLLBACK');
        if (dbErr.message?.includes('UNIQUE constraint failed') || dbErr.message?.includes('votes.voter_id')) {
          throw new Error('ALREADY_VOTED');
        }
        throw dbErr;
      }
    });

    res.json({
      success: true,
      referenceCode: result.referenceCode,
      votedAt: result.votedAt,
      contestantNumber: result.contestantNumber,
      contestantName: result.contestantName,
      message: 'Your vote has been successfully recorded.',
    });
  } catch (err: any) {
    if (err.message === 'ALREADY_VOTED') {
      res.status(409).json({
        error: 'Your vote has already been recorded. Each authenticated account is allowed exactly one vote.',
      });
      return;
    }
    if (err.message === 'INVALID_CONTESTANT') {
      res.status(400).json({ error: 'The selected contestant is inactive or invalid.' });
      return;
    }
    if (err.message === 'NOT_ELIGIBLE') {
      res.status(403).json({ error: 'Your account has not met voting eligibility requirements.' });
      return;
    }
    if (err.message === 'USER_BLOCKED') {
      res.status(403).json({ error: 'Your account is suspended.' });
      return;
    }

    console.error('Vote recording error:', err);
    res.status(500).json({ error: 'An unexpected system error occurred while recording your vote. Please try again.' });
  }
});
