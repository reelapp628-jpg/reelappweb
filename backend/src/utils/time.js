/**
 * Date/time helpers: relative times, formatted dates, time labels and slot sorting.
 */
function timeAgo(value) {
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  const minutes = Math.max(1, Math.floor(diff / 60000));

  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;

  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function formatDate(value) {
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateLong(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function timeLabel(value = new Date()) {
  return new Date(value).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function toIsoDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Converts labels like "10:00 AM" into minutes from midnight for chronological sorting.
function timeRank(label) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(label || '').trim());
  if (!match) return Number.MAX_SAFE_INTEGER;
  const hour = (Number(match[1]) % 12) + (/^pm$/i.test(match[3]) ? 12 : 0);
  return hour * 60 + Number(match[2]);
}

function minutesNow() {
  const date = new Date();
  return date.getHours() * 60 + date.getMinutes();
}

module.exports = {
  timeAgo,
  formatDate,
  formatDateLong,
  timeLabel,
  toIsoDate,
  timeRank,
  minutesNow,
};
