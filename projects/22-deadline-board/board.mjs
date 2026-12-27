// Hackathon deadlines, soonest first, in your local time, with days left.
// Run: node board.mjs [--now 2027-01-10T12:00:00Z]
// Guide: README.md in this folder
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Clock reading of an instant in an IANA zone, written as if it were UTC.
function wallClock(ms, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  });
  const p = Object.fromEntries(fmt.formatToParts(ms).map((x) => [x.type, x.value]));
  return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
}

export function toUtc(date, time, zone) {
  const wanted = Date.parse(`${date}T${time}:00Z`);
  // Try the offsets in force a day before and a day after, and keep those that read back as asked.
  const matches = [-86_400_000, 86_400_000]
    .map((step) => wanted - (wallClock(wanted + step, zone) - (wanted + step)))
    .filter((at) => wallClock(at, zone) === wanted);
  if (matches.length === 0) throw new Error(`${date} ${time} does not exist in ${zone}`);
  // A repeated hour has two matches. A deadline means the earlier one.
  return Math.min(...matches);
}

const dayNumber = (ms, timeZone) => Math.floor(wallClock(ms, timeZone) / 86_400_000);

export function upcoming(entries, now, timeZone) {
  const today = dayNumber(now, timeZone);
  return entries
    .map((e) => {
      const at = e.time ? toUtc(e.date, e.time, e.zone) : null;
      const day = at === null ? Date.parse(e.date) / 86_400_000 : dayNumber(at, timeZone);
      return { ...e, at, daysLeft: day - today };
    })
    .filter((e) => (e.at === null ? e.daysLeft >= 0 : e.at > now))
    // Untimed entries sort first on their day, without assuming an hour.
    .sort((a, b) => a.daysLeft - b.daysLeft || (a.at ?? 0) - (b.at ?? 0));
}

export function line(e, timeZone) {
  const when = e.at === null
    ? `${e.date} (time not confirmed)`
    : new Intl.DateTimeFormat('en-US', {
      timeZone, weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short',
    }).format(e.at);
  const left = e.daysLeft === 0 ? 'today' : `${e.daysLeft} day${e.daysLeft === 1 ? '' : 's'}`;
  return `${left.padStart(8)}  ${when}  ${e.event}: ${e.what} (${e.source})`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const flag = process.argv.indexOf('--now');
  const now = flag > 0 ? Date.parse(process.argv[flag + 1]) : Date.now();
  if (Number.isNaN(now)) throw new Error('--now needs an ISO time, for example 2027-01-10T12:00:00Z');
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const entries = JSON.parse(await readFile(path.join(import.meta.dirname, 'deadlines.json'), 'utf8'));
  for (const e of upcoming(entries, now, zone)) console.log(line(e, zone));
}
