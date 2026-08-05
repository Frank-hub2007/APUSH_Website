// src/lib/permissions.js
// ----------------------------------------------------------------------------
// Simple role-based permission map for the APUSH Atlas. Two roles: admin (full)
// and visitor (read-only). This is the single source of truth for what each
// role can do on the CLIENT and server surface; it is intentionally a plain
// data table so it can be swapped for a real authorization layer (NextAuth /
// Supabase / custom backend) later without touching call sites.
//
// NOTE: this utility governs UI affordances and client checks only. Security-
// critical mutations are still enforced server-side via requireAdmin()
// (src/lib/auth/session.js) and src/middleware.js — never rely on this alone
// to protect data.
// ----------------------------------------------------------------------------

export const ROLES = ["admin", "visitor"];

// The capability booleans requested by the auth spec.
export const ROLE_PERMISSIONS = {
  admin: {
    canViewAtlas: true,
    canUseSearch: true,
    canUseTimeline: true,
    canUsePeriodFilter: true,
    canViewEventCards: true,
    canManageEvents: true,
    canImportData: true,
    canEditSiteConfig: true,
    // extra gates used across the app
    canAccessAdmin: true,
    canViewStats: true,
    canManageUsers: true,
  },
  visitor: {
    canViewAtlas: true,
    canUseSearch: true,
    canUseTimeline: true,
    canUsePeriodFilter: true,
    canViewEventCards: true,
    canManageEvents: false,
    canImportData: false,
    canEditSiteConfig: false,
    canAccessAdmin: false,
    canViewStats: false,
    canManageUsers: false,
  },
};

// Does this role have the given permission? Unknown role/perm => false.
export function can(role, permission) {
  return Boolean(ROLE_PERMISSIONS[role]?.[permission]);
}

export function isAdmin(role) {
  return role === "admin";
}

export function isVisitor(role) {
  return role === "visitor";
}

// A human label for the role, for badges/UI.
export function roleLabel(role) {
  return role === "admin" ? "Admin" : "Visitor";
}
