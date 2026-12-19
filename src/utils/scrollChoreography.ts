import type { ThemeId } from '../types/invitation';

export type ThemeScrollConcept =
  | 'shoji-zen'
  | 'gunungan-wayang'
  | 'floral-breeze'
  | 'candi-carving'
  | 'kubah-lentera'
  | 'editorial-shutter'
  | 'ballroom-prism'
  | 'minang-diorama';

export type ScrollObjectRole =
  | 'heading'
  | 'quote'
  | 'portrait-left'
  | 'portrait-right'
  | 'ampersand'
  | 'card'
  | 'photo'
  | 'timeline-node'
  | 'stat'
  | 'cta'
  | 'divider'
  | 'closing';

export interface ScrollMotionSpec {
  concept: ThemeScrollConcept;
  role: ScrollObjectRole;
  initial: Record<string, string | number>;
  whileInView: Record<string, string | number>;
  transition: {
    duration: number;
    delay: number;
    ease?: [number, number, number, number];
    type?: 'spring' | 'tween';
    stiffness?: number;
    damping?: number;
    mass?: number;
  };
  once: boolean;
  amount: number;
  perspectivePx?: number;
}

const THEME_CONCEPT_MAP: Record<ThemeId, ThemeScrollConcept> = {
  'minimalis-japandi': 'shoji-zen',
  'keraton-jawa-25d': 'gunungan-wayang',
  'pendopo-cahaya-cinematic': 'gunungan-wayang',
  'floral-garden-25d': 'floral-breeze',
  'adat-sunda-melati': 'floral-breeze',
  'adat-bali-pawiwahan': 'candi-carving',
  'adat-minang-emas': 'candi-carving',
  'islami-syari': 'kubah-lentera',
  'editorial-monokrom': 'editorial-shutter',
  'layar-kisah-cinema': 'editorial-shutter',
  'exclusive-3d-royal': 'ballroom-prism',
  'ranah-minang-diorama': 'minang-diorama',
  'istana-kaca-botani': 'ballroom-prism',
};

const ZEN_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const WAYANG_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const CANDI_EASE: [number, number, number, number] = [0.2, 0.9, 0.25, 1];
const SHUTTER_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const PRISM_EASE: [number, number, number, number] = [0.19, 1, 0.22, 1];
const LANTERN_EASE: [number, number, number, number] = [0.25, 0.85, 0.35, 1];

export function resolveThemeScrollConcept(themeId: ThemeId): ThemeScrollConcept {
  return THEME_CONCEPT_MAP[themeId] ?? 'shoji-zen';
}

export function getConceptDisplayMeta(
  concept: ThemeScrollConcept,
  themeId?: ThemeId
): {
  closingEyebrow: string;
  closingNote: string;
} {
  if (themeId === 'adat-bali-pawiwahan') {
    return {
      closingEyebrow: 'OM SHANTI · SUKSMA',
      closingNote:
        'Atas kehadiran dan doa restu Bapak/Ibu/Saudara/i pada upacara Pawiwahan kami, kami haturkan terima kasih.',
    };
  }
  if (themeId === 'adat-minang-emas' || themeId === 'ranah-minang-diorama') {
    return {
      closingEyebrow: 'TARIMO KASIAH',
      closingNote:
        'Merupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberi doa restu.',
    };
  }
  if (themeId === 'adat-sunda-melati') {
    return {
      closingEyebrow: 'HATUR NUHUN · WILUJENG',
      closingNote:
        'Hatur nuhun kana kasumpingan sareng pidu’a ti Bapa/Ibu/Saderek sadayana dina dinten bagja sim kuring.',
    };
  }
  if (themeId === 'istana-kaca-botani') {
    return {
      closingEyebrow: 'BOTANICAL GRATITUDE',
      closingNote:
        'Suatu kehormatan besar menyambut kehadiran dan doa restu Anda di bawah naungan konservatori kami.',
    };
  }

  switch (concept) {
    case 'shoji-zen':
      return {
        closingEyebrow: 'TERIMA KASIH · ARIGATOU',
        closingNote: 'Kehadiran dan doa restu Anda adalah kehormatan terdalam bagi kami.',
      };
    case 'gunungan-wayang':
      return {
        closingEyebrow: 'MATUR NUWUN · PENDOPO RESTU',
        closingNote: 'Atas rawuh lan donga pangestu panjenengan, kami haturkan terima kasih.',
      };
    case 'floral-breeze':
      return {
        closingEyebrow: 'WITH LOVE & GRATITUDE',
        closingNote: 'Terima kasih telah menjadi bagian dari mekarnya babak baru hidup kami.',
      };
    case 'candi-carving':
      return {
        closingEyebrow: 'OM SHANTI · SUKSMA',
        closingNote: 'Merupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.',
      };
    case 'kubah-lentera':
      return {
        closingEyebrow: 'JAZAKUMULLAHU KHAIRAN',
        closingNote: 'Semoga Allah menghimpun yang terserak dari keduanya dan memberkahi langkah kami.',
      };
    case 'editorial-shutter':
      return {
        closingEyebrow: 'FIN · END OF REEL',
        closingNote: 'Terima kasih atas doa restu dan kehadiran Anda di hari istimewa kami.',
      };
    case 'ballroom-prism':
      return {
        closingEyebrow: 'ROYAL APPRECIATION',
        closingNote: 'Suatu kehormatan besar menyambut kehadiran Anda di malam perayaan kami.',
      };
    default:
      return {
        closingEyebrow: 'TERIMA KASIH',
        closingNote: 'Terima kasih atas doa restu dan kehadiran Anda.',
      };
  }
}

/**
 * Pure choreography matrix producing genuinely distinct scroll motion signatures
 * for each cultural/aesthetic theme concept and object role.
 */
export function getScrollMotionSpec(
  concept: ThemeScrollConcept,
  role: ScrollObjectRole,
  index = 0
): ScrollMotionSpec {
  const safeIndex = Math.max(0, Math.min(index, 6));
  const baseDelay = Number((safeIndex * 0.075).toFixed(3));
  // Tall containers (cards, closing stage) stay visible once revealed so forms/long text never flicker;
  // individual visual objects (photos, portraits, stats, headings, dividers) replay cleanly on scroll!
  const once = role === 'card' || role === 'closing';
  const amount = role === 'card' ? 0.08 : role === 'closing' ? 0.12 : 0.16;

  switch (concept) {
    // 1. SHOJI-ZEN (Minimalis Japandi): Sliding shoji curtain wipes & architectural drafting lines
    case 'shoji-zen': {
      if (role === 'photo' || role === 'quote') {
        return {
          concept,
          role,
          initial: { opacity: 0.25, clipPath: 'inset(100% 0% 0% 0%)', y: 12 },
          whileInView: { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', y: 0 },
          transition: { duration: 0.78, delay: baseDelay, ease: ZEN_EASE },
          once,
          amount,
        };
      }
      if (role === 'portrait-left') {
        return {
          concept,
          role,
          initial: { opacity: 0, x: -24, clipPath: 'inset(0% 18% 0% 0%)' },
          whileInView: { opacity: 1, x: 0, clipPath: 'inset(0% 0% 0% 0%)' },
          transition: { duration: 0.72, delay: baseDelay, ease: ZEN_EASE },
          once,
          amount,
        };
      }
      if (role === 'portrait-right') {
        return {
          concept,
          role,
          initial: { opacity: 0, x: 24, clipPath: 'inset(0% 0% 0% 18%)' },
          whileInView: { opacity: 1, x: 0, clipPath: 'inset(0% 0% 0% 0%)' },
          transition: { duration: 0.72, delay: baseDelay, ease: ZEN_EASE },
          once,
          amount,
        };
      }
      if (role === 'divider') {
        return {
          concept,
          role,
          initial: { opacity: 0, scaleX: 0 },
          whileInView: { opacity: 1, scaleX: 1 },
          transition: { duration: 0.75, delay: baseDelay, ease: ZEN_EASE },
          once,
          amount,
        };
      }
      if (role === 'stat' || role === 'ampersand') {
        return {
          concept,
          role,
          initial: { opacity: 0, y: 14 },
          whileInView: { opacity: 1, y: 0 },
          transition: { duration: 0.56, delay: baseDelay, ease: ZEN_EASE },
          once,
          amount,
        };
      }
      return {
        concept,
        role,
        initial: { opacity: 0, y: 18, clipPath: 'inset(12% 0% 0% 0%)' },
        whileInView: { opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0%)' },
        transition: { duration: 0.68, delay: baseDelay, ease: ZEN_EASE },
        once,
        amount,
      };
    }

    // 2. GUNUNGAN-WAYANG (Keraton Jawa & Pendopo Cahaya): 3D kelir tilt-up & shadow-puppet stage entrance
    case 'gunungan-wayang': {
      if (role === 'portrait-left') {
        return {
          concept,
          role,
          initial: { opacity: 0, x: -34, rotateY: 16, scale: 0.94 },
          whileInView: { opacity: 1, x: 0, rotateY: 0, scale: 1 },
          transition: { duration: 0.8, delay: baseDelay, ease: WAYANG_EASE },
          once,
          amount,
          perspectivePx: 900,
        };
      }
      if (role === 'portrait-right') {
        return {
          concept,
          role,
          initial: { opacity: 0, x: 34, rotateY: -16, scale: 0.94 },
          whileInView: { opacity: 1, x: 0, rotateY: 0, scale: 1 },
          transition: { duration: 0.8, delay: baseDelay, ease: WAYANG_EASE },
          once,
          amount,
          perspectivePx: 900,
        };
      }
      if (role === 'card' || role === 'photo' || role === 'timeline-node') {
        return {
          concept,
          role,
          initial: { opacity: 0, rotateX: 18, y: 28, scale: 0.96 },
          whileInView: { opacity: 1, rotateX: 0, y: 0, scale: 1 },
          transition: { duration: 0.78, delay: baseDelay, ease: WAYANG_EASE },
          once,
          amount,
          perspectivePx: 920,
        };
      }
      if (role === 'ampersand' || role === 'stat') {
        return {
          concept,
          role,
          initial: { opacity: 0, rotateX: 28, scale: 0.82, y: 14 },
          whileInView: { opacity: 1, rotateX: 0, scale: 1, y: 0 },
          transition: { duration: 0.64, delay: baseDelay, ease: WAYANG_EASE },
          once,
          amount,
          perspectivePx: 800,
        };
      }
      if (role === 'divider') {
        return {
          concept,
          role,
          initial: { opacity: 0, scaleX: 0.25, y: 6 },
          whileInView: { opacity: 1, scaleX: 1, y: 0 },
          transition: { duration: 0.72, delay: baseDelay, ease: WAYANG_EASE },
          once,
          amount,
        };
      }
      return {
        concept,
        role,
        initial: { opacity: 0, rotateX: 14, y: 24 },
        whileInView: { opacity: 1, rotateX: 0, y: 0 },
        transition: { duration: 0.72, delay: baseDelay, ease: WAYANG_EASE },
        once,
        amount,
        perspectivePx: 900,
      };
    }

    // 3. FLORAL-BREEZE (Floral Garden & Adat Sunda Melati): Organic botanical bloom + gentle wind tilt
    case 'floral-breeze': {
      const swaySign = safeIndex % 2 === 0 ? -1 : 1;
      if (role === 'photo') {
        return {
          concept,
          role,
          initial: { opacity: 0, scale: 0.86, rotate: swaySign * 3.5, y: 26 },
          whileInView: { opacity: 1, scale: 1, rotate: 0, y: 0 },
          transition: {
            duration: 0.76,
            delay: baseDelay,
            type: 'spring',
            stiffness: 115,
            damping: 18,
            mass: 0.9,
          },
          once,
          amount,
        };
      }
      if (role === 'portrait-left' || role === 'portrait-right') {
        const dir = role === 'portrait-left' ? -1 : 1;
        return {
          concept,
          role,
          initial: { opacity: 0, scale: 0.88, rotate: dir * 4, x: dir * 20, y: 18 },
          whileInView: { opacity: 1, scale: 1, rotate: 0, x: 0, y: 0 },
          transition: {
            duration: 0.78,
            delay: baseDelay,
            type: 'spring',
            stiffness: 110,
            damping: 17,
          },
          once,
          amount,
        };
      }
      if (role === 'ampersand' || role === 'stat') {
        return {
          concept,
          role,
          initial: { opacity: 0, scale: 0.72, rotate: swaySign * 8, y: 14 },
          whileInView: { opacity: 1, scale: 1, rotate: 0, y: 0 },
          transition: {
            duration: 0.65,
            delay: baseDelay,
            type: 'spring',
            stiffness: 150,
            damping: 16,
          },
          once,
          amount,
        };
      }
      if (role === 'divider') {
        return {
          concept,
          role,
          initial: { opacity: 0, scale: 0.7, rotate: -3 },
          whileInView: { opacity: 1, scale: 1, rotate: 0 },
          transition: { duration: 0.7, delay: baseDelay, ease: ZEN_EASE },
          once,
          amount,
        };
      }
      return {
        concept,
        role,
        initial: { opacity: 0, scale: 0.93, rotate: swaySign * 1.8, y: 24 },
        whileInView: { opacity: 1, scale: 1, rotate: 0, y: 0 },
        transition: {
          duration: 0.74,
          delay: baseDelay,
          type: 'spring',
          stiffness: 120,
          damping: 19,
        },
        once,
        amount,
      };
    }

    // 4. CANDI-CARVING (Adat Bali Pawiwahan & Adat Minang Songket): Split-gate symmetric reveal + chiseled relief pop
    case 'candi-carving': {
      if (role === 'portrait-left') {
        return {
          concept,
          role,
          initial: { opacity: 0, x: 26, scale: 0.92 },
          whileInView: { opacity: 1, x: 0, scale: 1 },
          transition: { duration: 0.72, delay: baseDelay, ease: CANDI_EASE },
          once,
          amount,
        };
      }
      if (role === 'portrait-right') {
        return {
          concept,
          role,
          initial: { opacity: 0, x: -26, scale: 0.92 },
          whileInView: { opacity: 1, x: 0, scale: 1 },
          transition: { duration: 0.72, delay: baseDelay, ease: CANDI_EASE },
          once,
          amount,
        };
      }
      if (role === 'photo' || role === 'card' || role === 'closing') {
        return {
          concept,
          role,
          initial: { opacity: 0, clipPath: 'inset(0% 18% 0% 18%)', scale: 0.94, y: 22 },
          whileInView: { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', scale: 1, y: 0 },
          transition: { duration: 0.76, delay: baseDelay, ease: CANDI_EASE },
          once,
          amount,
        };
      }
      if (role === 'stat' || role === 'ampersand') {
        return {
          concept,
          role,
          initial: { opacity: 0, scale: 0.76, y: 20 },
          whileInView: { opacity: 1, scale: 1, y: 0 },
          transition: { duration: 0.56, delay: baseDelay, ease: CANDI_EASE },
          once,
          amount,
        };
      }
      if (role === 'divider') {
        return {
          concept,
          role,
          initial: { opacity: 0, scaleX: 0 },
          whileInView: { opacity: 1, scaleX: 1 },
          transition: { duration: 0.66, delay: baseDelay, ease: CANDI_EASE },
          once,
          amount,
        };
      }
      return {
        concept,
        role,
        initial: { opacity: 0, scale: 0.93, y: 26 },
        whileInView: { opacity: 1, scale: 1, y: 0 },
        transition: { duration: 0.68, delay: baseDelay, ease: CANDI_EASE },
        once,
        amount,
      };
    }

    // 5. KUBAH-LENTERA (Islami Syar'i): Blur-to-sharp lantern glow dissolve + sacred geometric unfold
    case 'kubah-lentera': {
      if (role === 'ampersand' || role === 'divider') {
        return {
          concept,
          role,
          initial: { opacity: 0, scale: 0.78, rotate: -14, filter: 'blur(4px)' },
          whileInView: { opacity: 1, scale: 1, rotate: 0, filter: 'blur(0px)' },
          transition: { duration: 0.78, delay: baseDelay, ease: LANTERN_EASE },
          once,
          amount,
        };
      }
      if (role === 'heading' || role === 'quote') {
        return {
          concept,
          role,
          initial: { opacity: 0, y: 16, filter: 'blur(6px)' },
          whileInView: { opacity: 1, y: 0, filter: 'blur(0px)' },
          transition: { duration: 0.82, delay: baseDelay, ease: LANTERN_EASE },
          once,
          amount,
        };
      }
      return {
        concept,
        role,
        initial: { opacity: 0, y: 20, scale: 0.97, filter: 'blur(5px)' },
        whileInView: { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' },
        transition: { duration: 0.76, delay: baseDelay, ease: LANTERN_EASE },
        once,
        amount,
      };
    }

    // 6. EDITORIAL-SHUTTER (Editorial Monokrom & Layar Kisah): Crisp 35mm film shutter wipe & counter snap
    case 'editorial-shutter': {
      if (role === 'photo' || role === 'portrait-left' || role === 'portrait-right') {
        const fromLeft = safeIndex % 2 === 0;
        return {
          concept,
          role,
          initial: {
            opacity: 0.2,
            clipPath: fromLeft ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)',
            scale: 1.05,
          },
          whileInView: {
            opacity: 1,
            clipPath: 'inset(0% 0% 0% 0%)',
            scale: 1,
          },
          transition: { duration: 0.68, delay: baseDelay, ease: SHUTTER_EASE },
          once,
          amount,
        };
      }
      if (role === 'stat' || role === 'ampersand') {
        return {
          concept,
          role,
          initial: { opacity: 0, y: -14, scale: 0.92 },
          whileInView: { opacity: 1, y: 0, scale: 1 },
          transition: { duration: 0.44, delay: baseDelay, ease: SHUTTER_EASE },
          once,
          amount,
        };
      }
      if (role === 'divider') {
        return {
          concept,
          role,
          initial: { opacity: 0, scaleX: 0 },
          whileInView: { opacity: 1, scaleX: 1 },
          transition: { duration: 0.56, delay: baseDelay, ease: SHUTTER_EASE },
          once,
          amount,
        };
      }
      return {
        concept,
        role,
        initial: { opacity: 0, y: 22, clipPath: 'inset(0% 0% 24% 0%)' },
        whileInView: { opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0%)' },
        transition: { duration: 0.58, delay: baseDelay, ease: SHUTTER_EASE },
        once,
        amount,
      };
    }

    // 7. BALLROOM-PRISM (Exclusive 3D Royal): 3D prism rotateY depth + chandelier card-deck sweep
    case 'ballroom-prism': {
      const prismDir = safeIndex % 2 === 0 ? -1 : 1;
      if (role === 'portrait-left') {
        return {
          concept,
          role,
          initial: { opacity: 0, rotateY: -22, x: -24, scale: 0.9 },
          whileInView: { opacity: 1, rotateY: 0, x: 0, scale: 1 },
          transition: { duration: 0.82, delay: baseDelay, ease: PRISM_EASE },
          once,
          amount,
          perspectivePx: 1000,
        };
      }
      if (role === 'portrait-right') {
        return {
          concept,
          role,
          initial: { opacity: 0, rotateY: 22, x: 24, scale: 0.9 },
          whileInView: { opacity: 1, rotateY: 0, x: 0, scale: 1 },
          transition: { duration: 0.82, delay: baseDelay, ease: PRISM_EASE },
          once,
          amount,
          perspectivePx: 1000,
        };
      }
      if (role === 'photo' || role === 'card' || role === 'timeline-node') {
        return {
          concept,
          role,
          initial: { opacity: 0, rotateY: prismDir * 14, rotateX: 8, y: 26, scale: 0.92 },
          whileInView: { opacity: 1, rotateY: 0, rotateX: 0, y: 0, scale: 1 },
          transition: { duration: 0.8, delay: baseDelay, ease: PRISM_EASE },
          once,
          amount,
          perspectivePx: 1050,
        };
      }
      if (role === 'stat' || role === 'ampersand') {
        return {
          concept,
          role,
          initial: { opacity: 0, rotateY: 36, scale: 0.82 },
          whileInView: { opacity: 1, rotateY: 0, scale: 1 },
          transition: { duration: 0.66, delay: baseDelay, ease: PRISM_EASE },
          once,
          amount,
          perspectivePx: 900,
        };
      }
      return {
        concept,
        role,
        initial: { opacity: 0, rotateX: 12, scale: 0.94, y: 22 },
        whileInView: { opacity: 1, rotateX: 0, scale: 1, y: 0 },
        transition: { duration: 0.74, delay: baseDelay, ease: PRISM_EASE },
        once,
        amount,
        perspectivePx: 1000,
      };
    }

    // 8. MINANG-DIORAMA fallback (handled natively by MinangDioramaStage)
    default:
      return {
        concept: 'minang-diorama',
        role,
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        transition: { duration: 0.68, delay: baseDelay, ease: ZEN_EASE },
        once,
        amount,
      };
  }
}
