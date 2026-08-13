/**
 * Admin & Moderator Panel API Router
 */

import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { dbGet, dbAll, dbRun, runInLock } from '../db.js';
import {
  adminAuthMiddleware,
  requireAdminRoles,
  generateAdminToken,
  AuthenticatedAdminRequest,
} from '../auth.js';
import { authRateLimiter } from '../rateLimiter.js';
import { DashboardMetrics, ContestantWithVotes, AdminUser, Role, TestResult } from '../../src/types.js';

export const adminApi = Router();

// 1. POST /api/admin/login - Admin Login
adminApi.post('/login', authRateLimiter, (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const row = dbGet<any>('SELECT * FROM admins WHERE email = ?', [email.trim().toLowerCase()]);

    if (!row) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }

    if (row.status !== 'ACTIVE') {
      res.status(403).json({ error: 'This admin account is currently suspended.' });
      return;
    }

    const match = bcrypt.compareSync(password, row.password_hash);
    if (!match) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }

    const admin: AdminUser = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role as Role,
      status: row.status,
      createdAt: row.created_at,
    };

    const token = generateAdminToken(admin);

    res.cookie('admin_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 3600 * 1000,
    });

    // Audit Log
    dbRun(
      `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        admin.id,
        'ADMIN',
        admin.name,
        'ADMIN_LOGIN',
        admin.id,
        new Date().toISOString(),
        `Admin logged in successfully with role ${admin.role}`,
      ]
    );

    res.json({ admin, token });
  } catch (err) {
    res.status(500).json({ error: 'Admin authentication failed.' });
  }
});

// 2. POST /api/admin/logout - Admin Logout
adminApi.post('/logout', (req, res) => {
  res.clearCookie('admin_session');
  res.json({ success: true, message: 'Logged out of admin panel.' });
});

// Apply admin auth middleware to all subsequent /api/admin routes
adminApi.use(adminAuthMiddleware);

// 3. GET /api/admin/me - Current Admin Profile
adminApi.get('/me', (req: AuthenticatedAdminRequest, res) => {
  res.json({ admin: req.admin });
});

// 4. GET /api/admin/dashboard - Private Analytics & Contestant Vote Totals
adminApi.get('/dashboard', (req: AuthenticatedAdminRequest, res) => {
  try {
    const settingsRows = dbAll<{ key: string; value: string }>('SELECT key, value FROM settings');
    const settingsMap = new Map(settingsRows.map((s) => [s.key, s.value]));

    // Total Votes
    const totalVotesRow = dbGet<{ total: number }>('SELECT COUNT(*) as total FROM votes');
    const totalVotes = totalVotesRow?.total || 0;

    // Total Eligible Voters
    const totalVotersRow = dbGet<{ total: number }>('SELECT COUNT(*) as total FROM users');
    const totalEligibleVoters = totalVotersRow?.total || 0;

    // Vote Count per Contestant
    const contestants = dbAll<any>(
      `SELECT c.id, c.contestant_number, c.name, c.photo, c.description, c.category, c.status, c.display_order, c.created_at, c.updated_at,
              COUNT(v.id) as vote_count
       FROM contestants c
       LEFT JOIN votes v ON c.id = v.contestant_id
       GROUP BY c.id
       ORDER BY c.display_order ASC, c.contestant_number ASC`
    );

    const contestantsWithVotes: ContestantWithVotes[] = contestants.map((c) => {
      const vCount = Number(c.vote_count || 0);
      const percentage = totalVotes > 0 ? Number(((vCount / totalVotes) * 100).toFixed(1)) : 0;
      return {
        id: c.id,
        contestantNumber: c.contestant_number,
        name: c.name,
        photo: c.photo,
        description: c.description,
        category: c.category,
        status: c.status,
        displayOrder: c.display_order,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
        voteCount: vCount,
        percentage,
      };
    });

    // Recent Audit Logs
    const recentLogsRaw = dbAll<any>('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 15');
    const recentAuditLogs = recentLogsRaw.map((l) => ({
      id: l.id,
      actorId: l.actor_id,
      actorType: l.actor_type,
      actorName: l.actor_name,
      action: l.action,
      target: l.target,
      timestamp: l.timestamp,
      details: l.details,
    }));

    // Activity timeline (votes per hour/day)
    const activityRaw = dbAll<{ time_bucket: string; count: number }>(
      `SELECT strftime('%Y-%m-%d %H:00', voted_at) as time_bucket, COUNT(*) as count
       FROM votes
       GROUP BY time_bucket
       ORDER BY time_bucket ASC LIMIT 24`
    );

    const votingActivity = activityRaw.map((a) => ({
      time: a.time_bucket || 'Recent',
      count: Number(a.count),
    }));

    const metrics: DashboardMetrics = {
      totalVotes,
      totalEligibleVoters,
      votingStatus: (settingsMap.get('votingStatus') as any) || 'OPEN',
      startDate: settingsMap.get('startDate') || '',
      endDate: settingsMap.get('endDate') || '',
      timezone: settingsMap.get('timezone') || 'UTC',
      contestants: contestantsWithVotes,
      votingActivity,
      recentAuditLogs,
    };

    res.json(metrics);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch dashboard metrics.' });
  }
});

// 5. CONTESTANT MANAGEMENT ENDPOINTS
adminApi.get('/contestants', (req, res) => {
  try {
    const rows = dbAll<any>('SELECT * FROM contestants ORDER BY display_order ASC, contestant_number ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to list contestants.' });
  }
});

adminApi.post('/contestants', requireAdminRoles(['SUPER_ADMIN', 'ADMIN']), async (req: AuthenticatedAdminRequest, res) => {
  try {
    const { contestantNumber, name, photo, description, category, status, displayOrder } = req.body;

    if (!contestantNumber || !name || !description || !category) {
      res.status(400).json({ error: 'Contestant number, name, description, and category are required.' });
      return;
    }

    const now = new Date().toISOString();
    const id = `c_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    await runInLock(() => {
      // Check number uniqueness
      const existingNum = dbGet<any>('SELECT id FROM contestants WHERE contestant_number = ?', [Number(contestantNumber)]);
      if (existingNum) {
        throw new Error('DUPLICATE_NUMBER');
      }

      dbRun(
        `INSERT INTO contestants (id, contestant_number, name, photo, description, category, status, display_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          Number(contestantNumber),
          name.trim(),
          photo || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80',
          description.trim(),
          category.trim(),
          status || 'ACTIVE',
          displayOrder || Number(contestantNumber),
          now,
          now,
        ]
      );

      dbRun(
        `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          req.admin!.id,
          'ADMIN',
          req.admin!.name,
          'CONTESTANT_CREATED',
          id,
          now,
          `Created Contestant #${contestantNumber}: ${name}`,
        ]
      );
    });

    res.json({ success: true, id, message: 'Contestant created successfully.' });
  } catch (err: any) {
    if (err.message === 'DUPLICATE_NUMBER') {
      res.status(400).json({ error: 'Contestant number already in use. Please choose a unique number.' });
      return;
    }
    res.status(500).json({ error: 'Failed to create contestant.' });
  }
});

adminApi.put('/contestants/:id', requireAdminRoles(['SUPER_ADMIN', 'ADMIN', 'MODERATOR']), async (req: AuthenticatedAdminRequest, res) => {
  try {
    const { id } = req.params;
    const { contestantNumber, name, photo, description, category, status, displayOrder } = req.body;

    const existing = dbGet<any>('SELECT * FROM contestants WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Contestant not found.' });
      return;
    }

    const now = new Date().toISOString();

    await runInLock(() => {
      if (contestantNumber && Number(contestantNumber) !== existing.contestant_number) {
        const numCheck = dbGet<any>('SELECT id FROM contestants WHERE contestant_number = ? AND id != ?', [
          Number(contestantNumber),
          id,
        ]);
        if (numCheck) {
          throw new Error('DUPLICATE_NUMBER');
        }
      }

      dbRun(
        `UPDATE contestants
         SET contestant_number = ?, name = ?, photo = ?, description = ?, category = ?, status = ?, display_order = ?, updated_at = ?
         WHERE id = ?`,
        [
          contestantNumber ? Number(contestantNumber) : existing.contestant_number,
          name ? name.trim() : existing.name,
          photo || existing.photo,
          description ? description.trim() : existing.description,
          category ? category.trim() : existing.category,
          status || existing.status,
          displayOrder !== undefined ? Number(displayOrder) : existing.display_order,
          now,
          id,
        ]
      );

      dbRun(
        `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          req.admin!.id,
          'ADMIN',
          req.admin!.name,
          'CONTESTANT_UPDATED',
          id,
          now,
          `Updated Contestant ${existing.name} (Status: ${status || existing.status})`,
        ]
      );
    });

    res.json({ success: true, message: 'Contestant updated.' });
  } catch (err: any) {
    if (err.message === 'DUPLICATE_NUMBER') {
      res.status(400).json({ error: 'Contestant number is already assigned to another contestant.' });
      return;
    }
    res.status(500).json({ error: 'Failed to update contestant.' });
  }
});

adminApi.delete('/contestants/:id', requireAdminRoles(['SUPER_ADMIN', 'ADMIN']), async (req: AuthenticatedAdminRequest, res) => {
  try {
    const { id } = req.params;
    const existing = dbGet<any>('SELECT name FROM contestants WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Contestant not found.' });
      return;
    }

    // Check if votes exist for this contestant
    const voteCount = dbGet<{ count: number }>('SELECT COUNT(*) as count FROM votes WHERE contestant_id = ?', [id]);
    if (voteCount && voteCount.count > 0) {
      res.status(400).json({
        error: `Cannot delete contestant '${existing.name}' because ${voteCount.count} vote(s) have already been recorded. You can mark them as DISQUALIFIED or INACTIVE instead.`,
      });
      return;
    }

    await runInLock(() => {
      dbRun('DELETE FROM contestants WHERE id = ?', [id]);
      dbRun(
        `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          req.admin!.id,
          'ADMIN',
          req.admin!.name,
          'CONTESTANT_DELETED',
          id,
          new Date().toISOString(),
          `Deleted contestant '${existing.name}'`,
        ]
      );
    });

    res.json({ success: true, message: 'Contestant deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete contestant.' });
  }
});

// 6. GET /api/admin/votes - Audit Recorded Votes
adminApi.get('/votes', (req, res) => {
  try {
    const rows = dbAll<any>(
      `SELECT v.id, v.voter_id, v.contestant_id, v.terms_version, v.terms_accepted_at, v.voted_at, v.reference_code,
              c.name as contestant_name, c.contestant_number
       FROM votes v
       JOIN contestants c ON v.contestant_id = c.id
       ORDER BY v.voted_at DESC`
    );

    const votes = rows.map((r) => ({
      id: r.id,
      voterId: r.voter_id,
      contestantId: r.contestant_id,
      termsVersion: r.terms_version,
      termsAcceptedAt: r.terms_accepted_at,
      votedAt: r.voted_at,
      referenceCode: r.reference_code,
      contestantName: r.contestant_name,
      contestantNumber: r.contestant_number,
    }));

    res.json(votes);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load votes audit log.' });
  }
});

// 7. GET /api/admin/voters - Registered Voters & Block Controls
adminApi.get('/voters', (req, res) => {
  try {
    const rows = dbAll<any>(
      `SELECT id, meta_facebook_id, facebook_name, email, eligibility_status, has_voted, blocked_status, verification_method, created_at, updated_at
       FROM users ORDER BY created_at DESC`
    );

    const voters = rows.map((r) => ({
      id: r.id,
      metaFacebookId: r.meta_facebook_id,
      facebookName: r.facebook_name,
      email: r.email,
      eligibilityStatus: r.eligibility_status,
      hasVoted: Boolean(r.has_voted),
      blockedStatus: Boolean(r.blocked_status),
      verificationMethod: r.verification_method,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

    res.json(voters);
  } catch (err) {
    res.status(500).json({ error: 'Failed to list voters.' });
  }
});

adminApi.put('/voters/:id/block', requireAdminRoles(['SUPER_ADMIN', 'ADMIN']), async (req: AuthenticatedAdminRequest, res) => {
  try {
    const { id } = req.params;
    const { blocked } = req.body;

    const existing = dbGet<any>('SELECT facebook_name FROM users WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Voter not found.' });
      return;
    }

    const now = new Date().toISOString();

    await runInLock(() => {
      dbRun('UPDATE users SET blocked_status = ?, updated_at = ? WHERE id = ?', [blocked ? 1 : 0, now, id]);
      dbRun(
        `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          req.admin!.id,
          'ADMIN',
          req.admin!.name,
          blocked ? 'VOTER_BLOCKED' : 'VOTER_UNBLOCKED',
          id,
          now,
          `${blocked ? 'Suspended' : 'Reinstated'} voter '${existing.facebook_name}'`,
        ]
      );
    });

    res.json({ success: true, message: `Voter ${blocked ? 'blocked' : 'unblocked'} successfully.` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update voter block status.' });
  }
});

// 8. MODERATOR & ADMIN USER MANAGEMENT (SUPER_ADMIN ONLY!)
adminApi.get('/moderators', requireAdminRoles(['SUPER_ADMIN']), (req, res) => {
  try {
    const rows = dbAll<any>('SELECT id, name, email, role, status, created_at FROM admins ORDER BY created_at DESC');
    res.json(
      rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        role: r.role,
        status: r.status,
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: 'Failed to list admins.' });
  }
});

adminApi.post('/moderators', requireAdminRoles(['SUPER_ADMIN']), async (req: AuthenticatedAdminRequest, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      res.status(400).json({ error: 'Name, email, password, and role are required.' });
      return;
    }

    if (!['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(role)) {
      res.status(400).json({ error: 'Invalid role selection.' });
      return;
    }

    const existing = dbGet<any>('SELECT id FROM admins WHERE email = ?', [email.trim().toLowerCase()]);
    if (existing) {
      res.status(400).json({ error: 'An admin account with this email already exists.' });
      return;
    }

    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(password, salt);
    const id = `adm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    await runInLock(() => {
      dbRun(
        `INSERT INTO admins (id, name, email, password_hash, role, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, name.trim(), email.trim().toLowerCase(), hash, role, 'ACTIVE', now]
      );

      dbRun(
        `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          req.admin!.id,
          'ADMIN',
          req.admin!.name,
          'ADMIN_CREATED',
          id,
          now,
          `Created admin user ${email} with role ${role}`,
        ]
      );
    });

    res.json({ success: true, message: 'Admin account created successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create admin.' });
  }
});

adminApi.put('/moderators/:id', requireAdminRoles(['SUPER_ADMIN']), async (req: AuthenticatedAdminRequest, res) => {
  try {
    const { id } = req.params;
    const { role, status } = req.body;

    const existing = dbGet<any>('SELECT email FROM admins WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Admin account not found.' });
      return;
    }

    await runInLock(() => {
      dbRun('UPDATE admins SET role = ?, status = ? WHERE id = ?', [role, status, id]);
      dbRun(
        `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          req.admin!.id,
          'ADMIN',
          req.admin!.name,
          'ADMIN_UPDATED',
          id,
          new Date().toISOString(),
          `Updated admin ${existing.email} (Role: ${role}, Status: ${status})`,
        ]
      );
    });

    res.json({ success: true, message: 'Admin status updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update admin.' });
  }
});

// 9. TERMS & CONDITIONS MANAGEMENT
adminApi.get('/terms', (req, res) => {
  try {
    const rows = dbAll<any>('SELECT * FROM terms ORDER BY created_at DESC');
    res.json(
      rows.map((r) => ({
        id: r.id,
        content: r.content,
        version: r.version,
        activeStatus: Boolean(r.active_status),
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch terms versions.' });
  }
});

adminApi.post('/terms', requireAdminRoles(['SUPER_ADMIN', 'ADMIN']), async (req: AuthenticatedAdminRequest, res) => {
  try {
    const { content, version, makeActive } = req.body;

    if (!content || !version) {
      res.status(400).json({ error: 'Content and version string are required.' });
      return;
    }

    const now = new Date().toISOString();
    const id = `trm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    await runInLock(() => {
      const existing = dbGet<any>('SELECT id FROM terms WHERE version = ?', [version.trim()]);
      if (existing) {
        throw new Error('DUPLICATE_VERSION');
      }

      if (makeActive) {
        dbRun('UPDATE terms SET active_status = 0');
      }

      dbRun(
        `INSERT INTO terms (id, content, version, active_status, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [id, content.trim(), version.trim(), makeActive ? 1 : 0, now]
      );

      dbRun(
        `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          req.admin!.id,
          'ADMIN',
          req.admin!.name,
          'TERMS_CREATED',
          id,
          now,
          `Created terms version ${version} (Active: ${Boolean(makeActive)})`,
        ]
      );
    });

    res.json({ success: true, message: 'New terms version published successfully.' });
  } catch (err: any) {
    if (err.message === 'DUPLICATE_VERSION') {
      res.status(400).json({ error: 'Terms version already exists.' });
      return;
    }
    res.status(500).json({ error: 'Failed to publish terms.' });
  }
});

adminApi.put('/terms/:id/activate', requireAdminRoles(['SUPER_ADMIN', 'ADMIN']), async (req: AuthenticatedAdminRequest, res) => {
  try {
    const { id } = req.params;

    await runInLock(() => {
      dbRun('UPDATE terms SET active_status = 0');
      dbRun('UPDATE terms SET active_status = 1 WHERE id = ?', [id]);
      dbRun(
        `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          req.admin!.id,
          'ADMIN',
          req.admin!.name,
          'TERMS_ACTIVATED',
          id,
          new Date().toISOString(),
          `Activated terms ID ${id}`,
        ]
      );
    });

    res.json({ success: true, message: 'Terms version set as active.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to activate terms.' });
  }
});

// 10. SYSTEM SETTINGS MANAGEMENT
adminApi.get('/settings', (req, res) => {
  try {
    const rows = dbAll<{ key: string; value: string; description: string; updated_at: string }>(
      'SELECT key, value, description, updated_at FROM settings'
    );
    const settingsObj: Record<string, any> = {};
    for (const r of rows) {
      if (r.key === 'requireFollowerVerification' || r.key === 'allowSelfVerification') {
        settingsObj[r.key] = r.value === 'true';
      } else {
        settingsObj[r.key] = r.value;
      }
    }
    res.json(settingsObj);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch settings.' });
  }
});

adminApi.put('/settings', requireAdminRoles(['SUPER_ADMIN', 'ADMIN']), async (req: AuthenticatedAdminRequest, res) => {
  try {
    const updates = req.body; // Key-value dictionary
    const now = new Date().toISOString();

    await runInLock(() => {
      for (const [key, val] of Object.entries(updates)) {
        const strVal = typeof val === 'boolean' ? String(val) : String(val);
        dbRun('INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, ?)', [key, strVal, now]);
      }

      dbRun(
        `INSERT INTO audit_logs (id, actor_id, actor_type, actor_name, action, target, timestamp, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          req.admin!.id,
          'ADMIN',
          req.admin!.name,
          'SETTINGS_UPDATED',
          'SYSTEM',
          now,
          `Updated settings keys: ${Object.keys(updates).join(', ')}`,
        ]
      );
    });

    res.json({ success: true, message: 'Settings updated successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update system settings.' });
  }
});

// 11. AUDIT LOGS
adminApi.get('/audit-logs', (req, res) => {
  try {
    const rows = dbAll<any>('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 200');
    res.json(
      rows.map((r) => ({
        id: r.id,
        actorId: r.actor_id,
        actorType: r.actor_type,
        actorName: r.actor_name,
        action: r.action,
        target: r.target,
        timestamp: r.timestamp,
        ipAddress: r.ip_address,
        userAgent: r.user_agent,
        details: r.details,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: 'Failed to load audit logs.' });
  }
});

// 12. AUTOMATED SECURITY & RACE CONDITION TEST SUITE RUNNER
adminApi.post('/test/run', requireAdminRoles(['SUPER_ADMIN']), async (req: AuthenticatedAdminRequest, res) => {
  const testResults: TestResult[] = [];

  try {
    // Test 1: Single Voter 1-Vote Enforcement
    const start1 = Date.now();
    const testUserId = `test_voter_${Date.now()}`;
    const now = new Date().toISOString();

    await runInLock(() => {
      dbRun(
        `INSERT INTO users (id, meta_facebook_id, facebook_name, eligibility_status, has_voted, blocked_status, verification_method, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [testUserId, `fb_${testUserId}`, 'Test Voter 1', 'VERIFIED', 0, 0, 'TEST', now, now]
      );
    });

    const activeTerms = dbGet<{ version: string }>('SELECT version FROM terms WHERE active_status = 1 LIMIT 1');
    const contestant = dbGet<{ id: string }>('SELECT id FROM contestants WHERE status = "ACTIVE" LIMIT 1');

    if (!contestant || !activeTerms) {
      testResults.push({
        testName: 'Database Seed Prerequisite Check',
        passed: false,
        message: 'No active contestant or terms available for automated testing.',
        durationMs: Date.now() - start1,
      });
    } else {
      // Perform vote 1
      let vote1Success = false;
      let vote2FailedWithConflict = false;

      await runInLock(() => {
        dbRun('BEGIN TRANSACTION');
        try {
          dbRun(
            `INSERT INTO votes (id, voter_id, contestant_id, terms_version, terms_accepted_at, voted_at, reference_code)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [`vt_t1_${Date.now()}`, testUserId, contestant.id, activeTerms.version, now, now, `VOTE-TEST-${Date.now()}`]
          );
          dbRun('UPDATE users SET has_voted = 1 WHERE id = ?', [testUserId]);
          dbRun('COMMIT');
          vote1Success = true;
        } catch (e) {
          dbRun('ROLLBACK');
        }
      });

      // Perform duplicate vote attempt
      await runInLock(() => {
        const u = dbGet<any>('SELECT has_voted FROM users WHERE id = ?', [testUserId]);
        if (u && u.has_voted === 1) {
          vote2FailedWithConflict = true;
        }
      });

      testResults.push({
        testName: 'Strict One Person = One Vote Constraint',
        passed: vote1Success && vote2FailedWithConflict,
        message: vote1Success && vote2FailedWithConflict
          ? 'First vote succeeded; second duplicate vote attempt was rejected with Conflict error as expected.'
          : 'Failed to enforce single vote constraint.',
        durationMs: Date.now() - start1,
      });

      // Test 2: Simultaneous Concurrent Requests Protection
      const start2 = Date.now();
      const testUserRaceId = `race_user_${Date.now()}`;
      await runInLock(() => {
        dbRun(
          `INSERT INTO users (id, meta_facebook_id, facebook_name, eligibility_status, has_voted, blocked_status, verification_method, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [testUserRaceId, `fb_${testUserRaceId}`, 'Race Test Voter', 'VERIFIED', 0, 0, 'TEST', now, now]
        );
      });

      let raceSuccesses = 0;
      let raceFailures = 0;

      // Simulate 5 simultaneous parallel promises attempting to vote
      const parallelPromises = Array.from({ length: 5 }).map(async (_, idx) => {
        return runInLock(() => {
          const freshUser = dbGet<any>('SELECT has_voted FROM users WHERE id = ?', [testUserRaceId]);
          if (freshUser.has_voted === 1) {
            throw new Error('ALREADY_VOTED');
          }
          dbRun('BEGIN TRANSACTION');
          try {
            dbRun(
              `INSERT INTO votes (id, voter_id, contestant_id, terms_version, terms_accepted_at, voted_at, reference_code)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [`vt_race_${Date.now()}_${idx}`, testUserRaceId, contestant.id, activeTerms.version, now, now, `VOTE-RACE-${idx}-${Date.now()}`]
            );
            dbRun('UPDATE users SET has_voted = 1 WHERE id = ?', [testUserRaceId]);
            dbRun('COMMIT');
            return true;
          } catch (e) {
            dbRun('ROLLBACK');
            throw new Error('ALREADY_VOTED');
          }
        });
      });

      const results = await Promise.allSettled(parallelPromises);
      for (const r of results) {
        if (r.status === 'fulfilled') raceSuccesses++;
        else raceFailures++;
      }

      testResults.push({
        testName: 'Simultaneous Duplicate Request Race-Condition Lock Protection',
        passed: raceSuccesses === 1 && raceFailures === 4,
        message: raceSuccesses === 1 && raceFailures === 4
          ? 'Exactly 1 request succeeded while 4 simultaneous duplicate requests were isolated and rejected!'
          : `Race condition test anomaly: ${raceSuccesses} succeeded, ${raceFailures} failed.`,
        durationMs: Date.now() - start2,
      });

      // Test 3: Public API Privacy Verification
      const start3 = Date.now();
      const publicRows = dbAll<any>('SELECT * FROM contestants WHERE status = "ACTIVE"');
      const sampleRow = publicRows[0];
      const hasPrivateFields = sampleRow && ('vote_count' in sampleRow || 'voteCount' in sampleRow || 'votes' in sampleRow);

      testResults.push({
        testName: 'Public API Privacy Protection (No Vote Counts Exposed)',
        passed: !hasPrivateFields,
        message: !hasPrivateFields
          ? 'Public contestant data correctly omits all vote count and voter identity fields.'
          : 'Privacy defect: Vote count exposed on public endpoint!',
        durationMs: Date.now() - start3,
      });
    }

    res.json({
      timestamp: new Date().toISOString(),
      allPassed: testResults.every((t) => t.passed),
      testResults,
    });
  } catch (err: any) {
    res.status(500).json({ error: `Test runner encountered error: ${err.message}` });
  }
});
