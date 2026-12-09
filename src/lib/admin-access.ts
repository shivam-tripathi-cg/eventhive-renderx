type RoleEntry = { role: string };

export function hasAdminRole(roles: readonly RoleEntry[] | null | undefined): boolean {
  return roles?.some((entry) => entry.role === 'admin') ?? false;
}