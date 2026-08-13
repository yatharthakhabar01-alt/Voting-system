/**
 * Authentication & Authorization Middleware Layer
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { dbGet } from './db.js';
import { User, AdminUser, Role } from '../src/types.js';

const JWT_SECRET = process.env.JWT_SECRET || 'voter-jwt-secret-key-32chars-minimum-prod';
const ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET || 'admin-jwt-secret-key-32chars-minimum-prod';

export interface AuthenticatedVoterRequest extends Request {
  voter?: User;
}

export interface AuthenticatedAdminRequest extends Request {
  admin?: AdminUser;
}

// Generate JWT token for Voter
export function generateVoterToken(user: User): string {
  return jwt.sign(
    {
      sub: user.id,
      metaFacebookId: user.metaFacebookId,
      facebookName: user.facebookName,
      eligibilityStatus: user.eligibilityStatus,
      hasVoted: user.hasVoted,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Generate JWT token for Admin
export function generateAdminToken(admin: AdminUser): string {
  return jwt.sign(
    {
      sub: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    },
    ADMIN_JWT_SECRET,
    { expiresIn: '24h' }
  );
}

// Voter Authentication Middleware
export function voterAuthMiddleware(
  req: AuthenticatedVoterRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    let token = req.cookies?.voting_session;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      res.status(401).json({ error: 'Authentication required. Please sign in with your Meta account.' });
      return;
    }

    const payload = jwt.verify(token, JWT_SECRET) as { sub: string };
    
    // Fetch fresh user record from database
    const row = dbGet<any>(
      `SELECT id, meta_facebook_id, facebook_name, email, eligibility_status, has_voted, blocked_status, verification_method, created_at, updated_at
       FROM users WHERE id = ?`,
      [payload.sub]
    );

    if (!row) {
      res.status(401).json({ error: 'User session invalid or expired.' });
      return;
    }

    if (row.blocked_status === 1) {
      res.status(403).json({ error: 'Account has been suspended due to policy violation.' });
      return;
    }

    req.voter = {
      id: row.id,
      metaFacebookId: row.meta_facebook_id,
      facebookName: row.facebook_name,
      email: row.email,
      eligibilityStatus: row.eligibility_status,
      hasVoted: Boolean(row.has_voted),
      blockedStatus: Boolean(row.blocked_status),
      verificationMethod: row.verification_method,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };

    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
  }
}

// Admin Authentication Middleware
export function adminAuthMiddleware(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    let token = req.cookies?.admin_session;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }

    const payload = jwt.verify(token, ADMIN_JWT_SECRET) as { sub: string };

    const row = dbGet<any>(
      `SELECT id, name, email, role, status, created_at FROM admins WHERE id = ?`,
      [payload.sub]
    );

    if (!row) {
      res.status(401).json({ error: 'Admin session invalid.' });
      return;
    }

    if (row.status !== 'ACTIVE') {
      res.status(403).json({ error: 'Admin account is suspended.' });
      return;
    }

    req.admin = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role as Role,
      status: row.status,
      createdAt: row.created_at,
    };

    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
  }
}

// Role-Based Authorization Middleware
export function requireAdminRoles(allowedRoles: Role[]) {
  return (req: AuthenticatedAdminRequest, res: Response, next: NextFunction) => {
    if (!req.admin) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    if (!allowedRoles.includes(req.admin.role)) {
      res.status(403).json({
        error: `Permission denied. Access restricted to roles: ${allowedRoles.join(', ')}. Your role: ${req.admin.role}`,
      });
      return;
    }

    next();
  };
}
