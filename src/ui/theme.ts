export const colors = {
  brand: 'cyan',
  accent: 'magenta',
  success: 'green',
  warning: 'yellow',
  danger: 'red',
  muted: 'gray',
  highlight: 'white',
} as const;

export function priorityColor(priority: string): string {
  switch (priority) {
    case 'urgent':
      return colors.danger;
    case 'high':
      return 'redBright';
    case 'medium':
      return colors.warning;
    case 'low':
      return colors.muted;
    default:
      return colors.muted;
  }
}

export function statusColor(status: string): string {
  switch (status) {
    case 'open':
      return 'blue';
    case 'in_progress':
      return colors.brand;
    case 'pending':
      return colors.warning;
    case 'resolved':
      return colors.success;
    case 'closed':
      return colors.muted;
    default:
      return colors.muted;
  }
}

export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}
