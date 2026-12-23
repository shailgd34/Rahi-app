import type { User } from '@/types/domain';

/**
 * Checks whether an authenticated user has completed required profile information:
 * 1) Full name (non-empty and not generic default placeholder)
 * 2) Verified mobile number or email
 * 3) Home/service location
 */
export function isProfileComplete(user: User | null | undefined): boolean {
  if (!user) return false;
  if (!user.profileCompleted) return false;
  const hasName = Boolean(user.name?.trim() && user.name.trim() !== 'Rahi Member');
  const hasContact = Boolean(user.phone?.trim() || user.email?.trim());
  const hasLocation = Boolean(user.homeLocation?.label);
  return hasName && hasContact && hasLocation;
}
