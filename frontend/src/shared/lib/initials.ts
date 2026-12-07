const MAX_INITIALS = 2;

/** STY-15: Extract 1–2 uppercase initials from a person or team name. */
export const getInitials = (name: string): string => {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  if (parts.length === 0) {
    return '?';
  }
  return parts
    .slice(0, MAX_INITIALS)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
};
