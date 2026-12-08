import type {
  GiftConfirmation,
  GuestItem,
  InvitationProject,
  RsvpWish,
} from '../types/invitation';

export interface WeddingAnalyticsSummary {
  totalInvitedGuests: number;
  vipGuestCount: number;
  assignedTableCount: number;
  waSentCount: number;
  waSentRatePercent: number;
  checkedInCount: number;
  checkInRatePercent: number;
  rsvpTotalResponses: number;
  rsvpAttendingResponses: number;
  rsvpMaybeResponses: number;
  rsvpDeclinedResponses: number;
  confirmedTotalPax: number;
  akadPax: number;
  resepsiPax: number;
  recommendedCateringPortions: number;
  giftConfirmationsCount: number;
  tableBreakdown: Array<{
    tableLabel: string;
    guestCount: number;
    checkedInCount: number;
    vipCount: number;
  }>;
}

/**
 * Pure analytics calculator for reception catering, seating tables, WA dispatch,
 * and Hari-H check-in readiness.
 */
export function computeWeddingAnalytics(
  guests: readonly GuestItem[],
  wishes: readonly RsvpWish[],
  giftConfirmations: readonly GiftConfirmation[] = []
): WeddingAnalyticsSummary {
  const totalInvitedGuests = guests.length;
  const vipGuestCount = guests.filter((g) => Boolean(g.isVip)).length;
  const assignedTableCount = guests.filter((g) => Boolean(g.tableLabel?.trim())).length;
  const waSentCount = guests.filter((g) => g.sent).length;
  const checkedInCount = guests.filter((g) => Boolean(g.checkedInAt)).length;

  const waSentRatePercent =
    totalInvitedGuests > 0 ? Math.round((waSentCount / totalInvitedGuests) * 100) : 0;
  const checkInRatePercent =
    totalInvitedGuests > 0 ? Math.round((checkedInCount / totalInvitedGuests) * 100) : 0;

  let rsvpAttendingResponses = 0;
  let rsvpMaybeResponses = 0;
  let rsvpDeclinedResponses = 0;
  let confirmedTotalPax = 0;
  let akadPax = 0;
  let resepsiPax = 0;

  for (const wish of wishes) {
    const pax = Math.max(0, Math.min(20, Number(wish.guestCount) || 0));
    if (wish.attendance === 'hadir') {
      rsvpAttendingResponses += 1;
      const effectivePax = pax > 0 ? pax : 1;
      confirmedTotalPax += effectivePax;
      const choice = wish.sessionChoice ?? 'keduanya';
      if (choice === 'akad') {
        akadPax += effectivePax;
      } else if (choice === 'resepsi') {
        resepsiPax += effectivePax;
      } else {
        akadPax += effectivePax;
        resepsiPax += effectivePax;
      }
    } else if (wish.attendance === 'ragu') {
      rsvpMaybeResponses += 1;
    } else {
      rsvpDeclinedResponses += 1;
    }
  }

  // Standard WO catering buffer: +10% on confirmed pax (minimum +2 if >0)
  const recommendedCateringPortions =
    confirmedTotalPax > 0 ? Math.ceil(confirmedTotalPax * 1.1) : 0;

  const tableMap = new Map<
    string,
    { tableLabel: string; guestCount: number; checkedInCount: number; vipCount: number }
  >();
  for (const g of guests) {
    const label = g.tableLabel?.trim() || 'Belum Diatur';
    const current = tableMap.get(label) ?? {
      tableLabel: label,
      guestCount: 0,
      checkedInCount: 0,
      vipCount: 0,
    };
    current.guestCount += 1;
    if (g.checkedInAt) current.checkedInCount += 1;
    if (g.isVip) current.vipCount += 1;
    tableMap.set(label, current);
  }

  const tableBreakdown = Array.from(tableMap.values()).sort((a, b) => {
    if (a.tableLabel === 'Belum Diatur') return 1;
    if (b.tableLabel === 'Belum Diatur') return -1;
    return a.tableLabel.localeCompare(b.tableLabel, 'id');
  });

  return {
    totalInvitedGuests,
    vipGuestCount,
    assignedTableCount,
    waSentCount,
    waSentRatePercent,
    checkedInCount,
    checkInRatePercent,
    rsvpTotalResponses: wishes.length,
    rsvpAttendingResponses,
    rsvpMaybeResponses,
    rsvpDeclinedResponses,
    confirmedTotalPax,
    akadPax,
    resepsiPax,
    recommendedCateringPortions,
    giftConfirmationsCount: giftConfirmations.length,
    tableBreakdown,
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates a self-contained, print-ready HTML report for the Wedding Organizer / Panitia.
 */
export function buildCommitteeReportHtml(
  project: InvitationProject,
  guests: readonly GuestItem[],
  wishes: readonly RsvpWish[],
  giftConfirmations: readonly GiftConfirmation[]
): string {
  const stats = computeWeddingAnalytics(guests, wishes, giftConfirmations);
  const couple = `${project.draftJson.cover.groomNickname} & ${project.draftJson.cover.brideNickname}`;
  const eventDate = project.draftJson.cover.eventDate;
  const venue = project.draftJson.cover.venueShort;

  const guestRows = guests
    .map(
      (g, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(g.name)}</strong>${g.isVip ? ' <span class="vip">VIP</span>' : ''}</td>
        <td>${escapeHtml(g.group || '-')}</td>
        <td>${escapeHtml(g.tableLabel || '-')}</td>
        <td>${g.sent ? 'Terkirim' : 'Belum'}</td>
        <td>${g.checkedInAt ? 'Hadir ✓' : 'Menunggu'}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan Panitia — ${escapeHtml(couple)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #1A1815; margin: 32px; line-height: 1.5; }
    h1 { font-size: 24px; margin: 0 0 4px; color: #0C3227; }
    .meta { color: #666; font-size: 13px; margin-bottom: 24px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .card { border: 1px solid #DDD6C8; border-radius: 10px; padding: 12px 14px; background: #FAF7F0; }
    .card .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #6B6358; }
    .card .value { font-size: 22px; font-weight: 700; color: #0C3227; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 12px; }
    th, td { border: 1px solid #E2DBCE; padding: 8px 10px; text-align: left; }
    th { background: #0C3227; color: #FAF6EE; font-weight: 600; }
    .vip { display: inline-block; background: #C8A252; color: #1A140A; font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 99px; margin-left: 6px; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <h1>Laporan Panitia & Katering — ${escapeHtml(couple)}</h1>
  <div class="meta">Tanggal Acara: ${escapeHtml(eventDate)} · Lokasi: ${escapeHtml(venue)} · Slug: ${escapeHtml(project.slug)}</div>

  <div class="grid">
    <div class="card"><div class="label">Total Pax Hadir</div><div class="value">${stats.confirmedTotalPax} org</div></div>
    <div class="card"><div class="label">Rekomendasi Katering (+10%)</div><div class="value">${stats.recommendedCateringPortions} porsi</div></div>
    <div class="card"><div class="label">Pax Akad / Resepsi</div><div class="value">${stats.akadPax} / ${stats.resepsiPax}</div></div>
    <div class="card"><div class="label">Tamu Check-in / VIP</div><div class="value">${stats.checkedInCount}/${stats.totalInvitedGuests} (${stats.vipGuestCount} VIP)</div></div>
  </div>

  <h2>Daftar Tamu & Penempatan Meja</h2>
  <table>
    <thead>
      <tr><th>#</th><th>Nama Tamu</th><th>Grup</th><th>Meja</th><th>Status WA</th><th>Check-in</th></tr>
    </thead>
    <tbody>${guestRows}</tbody>
  </table>
</body>
</html>`;
}
