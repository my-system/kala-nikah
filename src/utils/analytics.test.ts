import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildCommitteeReportHtml, computeWeddingAnalytics } from './analytics';
import { createDefaultProject } from '../data/defaultInvitation';
import type { GuestItem, RsvpWish } from '../types/invitation';

describe('wedding catering & seating analytics', () => {
  const guests: GuestItem[] = [
    { id: '1', name: 'Ibu Siti', group: 'VIP', phone: '6281', sent: true, isVip: true, tableLabel: 'Meja VIP 01', checkedInAt: '2026-12-19T08:15:00Z' },
    { id: '2', name: 'Raka', group: 'Sahabat', phone: '6282', sent: true, isVip: false, tableLabel: 'Meja 02', checkedInAt: null },
    { id: '3', name: 'Budi', group: 'Keluarga', phone: '6283', sent: false, isVip: true, tableLabel: 'Meja VIP 01', checkedInAt: null },
    { id: '4', name: 'Nadia', group: 'Kantor', phone: '6284', sent: false, isVip: false, tableLabel: '', checkedInAt: null },
  ];

  const wishes: RsvpWish[] = [
    { id: 'w1', guestName: 'Ibu Siti', attendance: 'hadir', guestCount: 2, sessionChoice: 'keduanya', message: 'Selamat!', createdAt: '2026-12-01', hidden: false },
    { id: 'w2', guestName: 'Raka', attendance: 'hadir', guestCount: 3, sessionChoice: 'resepsi', message: 'Hadir resepsi', createdAt: '2026-12-01', hidden: false },
    { id: 'w3', guestName: 'Budi', attendance: 'hadir', guestCount: 1, sessionChoice: 'akad', message: 'Hadir akad', createdAt: '2026-12-01', hidden: false },
    { id: 'w4', guestName: 'Dimas', attendance: 'tidak_hadir', guestCount: 0, sessionChoice: 'resepsi', message: 'Maaf', createdAt: '2026-12-01', hidden: false },
  ];

  it('computes accurate pax, session split, catering +10% buffer, and table breakdown', () => {
    const stats = computeWeddingAnalytics(guests, wishes, []);
    assert.equal(stats.totalInvitedGuests, 4);
    assert.equal(stats.vipGuestCount, 2);
    assert.equal(stats.assignedTableCount, 3);
    assert.equal(stats.waSentCount, 2);
    assert.equal(stats.waSentRatePercent, 50);
    assert.equal(stats.checkedInCount, 1);
    assert.equal(stats.checkInRatePercent, 25);
    assert.equal(stats.confirmedTotalPax, 6);
    assert.equal(stats.akadPax, 3); // 2 (keduanya) + 1 (akad)
    assert.equal(stats.resepsiPax, 5); // 2 (keduanya) + 3 (resepsi)
    assert.equal(stats.recommendedCateringPortions, 7); // ceil(6 * 1.1) = 7
    assert.equal(stats.tableBreakdown[0].tableLabel, 'Meja 02');
    assert.equal(stats.tableBreakdown[1].tableLabel, 'Meja VIP 01');
    assert.equal(stats.tableBreakdown[1].vipCount, 2);
    assert.equal(stats.tableBreakdown[2].tableLabel, 'Belum Diatur');
  });

  it('builds a clean HTML committee report with escaped guest names', () => {
    const project = createDefaultProject();
    const html = buildCommitteeReportHtml(
      project,
      [{ ...guests[0], name: 'Bpk. <Script> & Ibu' }],
      wishes,
      []
    );
    assert.ok(html.includes('Laporan Panitia & Katering'));
    assert.ok(html.includes('Bpk. &lt;Script&gt; &amp; Ibu'));
    assert.ok(html.includes('7 porsi'));
  });
});
