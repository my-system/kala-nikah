import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Gift, Heart, Image as ImageIcon, MessageSquareHeart, QrCode } from 'lucide-react';
import type { BlockConfig, BlockType, InvitationLanguage } from '../../types/invitation';
import { getGuestCopy } from '../../utils/i18n';

interface GuestBottomDockProps {
  blocks: BlockConfig[];
  language?: InvitationLanguage;
  onNavigateBlock: (blockId: BlockType) => void;
  onOpenQrPass: () => void;
}

export const GuestBottomDock: React.FC<GuestBottomDockProps> = ({
  blocks,
  language = 'id',
  onNavigateBlock,
  onOpenQrPass,
}) => {
  const dockCopy = getGuestCopy(language).dock;
  const dockConfig = useMemo<
    { id: BlockType; label: string; Icon: React.FC<{ className?: string }> }[]
  >(
    () => [
      { id: 'couple_profile', label: dockCopy.couple, Icon: Heart },
      { id: 'event_schedule', label: dockCopy.schedule, Icon: Calendar },
      { id: 'gallery', label: dockCopy.gallery, Icon: ImageIcon },
      { id: 'digital_envelope', label: dockCopy.gift, Icon: Gift },
      { id: 'rsvp_wishes', label: dockCopy.rsvp, Icon: MessageSquareHeart },
    ],
    [dockCopy]
  );

  const visibleIds = useMemo(
    () => new Set(blocks.filter((b) => b.visible).map((b) => b.id)),
    [blocks]
  );

  const items = useMemo(
    () => dockConfig.filter((item) => visibleIds.has(item.id)),
    [dockConfig, visibleIds]
  );

  const [activeId, setActiveId] = useState<BlockType>(items[0]?.id ?? 'couple_profile');

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const elements = items
      .map((item) => document.querySelector<HTMLElement>(`[data-block-id="${item.id}"]`))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const blockId = visible?.target.getAttribute('data-block-id') as BlockType | null;
        if (blockId) setActiveId(blockId);
      },
      { threshold: [0.2, 0.45], rootMargin: '-18% 0px -38% 0px' }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Navigasi cepat bagian undangan"
      data-guest-bottom-dock="true"
      className="fixed inset-x-0 bottom-3 z-30 mx-auto flex w-fit max-w-[calc(100%-24px)] items-center gap-0.5 rounded-2xl border px-1.5 py-1 shadow-xl backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in oklab, var(--inv-surface) 92%, transparent)',
        borderColor: 'var(--inv-border)',
        color: 'var(--inv-ink)',
      }}
    >
      {items.map(({ id, label, Icon }) => {
        const isActive = activeId === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => {
              setActiveId(id);
              onNavigateBlock(id);
            }}
            aria-current={isActive ? 'location' : undefined}
            className="flex min-h-[44px] min-w-[48px] flex-col items-center justify-center rounded-xl px-2 py-1 transition-colors"
            style={
              isActive
                ? {
                    backgroundColor: 'color-mix(in oklab, var(--inv-accent) 16%, transparent)',
                    color: 'var(--inv-accent)',
                  }
                : { color: 'var(--inv-ink-muted)' }
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="mt-0.5 text-[10px] font-medium leading-none whitespace-nowrap">
              {label}
            </span>
          </button>
        );
      })}

      <span
        aria-hidden="true"
        className="mx-0.5 h-6 w-[1px] shrink-0 opacity-50"
        style={{ backgroundColor: 'var(--inv-border)' }}
      />

      <button
        type="button"
        onClick={onOpenQrPass}
        aria-label="QR Pass E-Ticket Check-in"
        className="flex min-h-[44px] min-w-[46px] flex-col items-center justify-center rounded-xl px-2 py-1 transition-colors"
        style={{ color: 'var(--inv-accent)' }}
      >
        <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="mt-0.5 text-[10px] font-semibold leading-none whitespace-nowrap">
          {dockCopy.qrPass}
        </span>
      </button>
    </nav>
  );
};
