/**
 * Returns 1-2 uppercase initials from a user's full name for avatar badges.
 */
export function getInitials(fullName) {
  if (!fullName) return 'LM';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const ROLE_VISUALS = {
  ADMIN: { badgeClass: 'badge-pink', avatarClass: 'avatar-chip-pink' },
  TEACHER: { badgeClass: 'badge-violet', avatarClass: 'avatar-chip-violet' },
  STUDENT: { badgeClass: 'badge-primary', avatarClass: 'avatar-chip-blue' },
};

export function getRoleVisual(role) {
  return ROLE_VISUALS[role] || ROLE_VISUALS.STUDENT;
}

const GRADE_BADGES = {
  10: 'badge-cyan',
  11: 'badge-violet',
  12: 'badge-pink',
};

export function getGradeBadgeClass(grade) {
  return GRADE_BADGES[Number(grade)] || 'badge-primary';
}
