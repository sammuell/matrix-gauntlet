/** The few Phosphor icons the site uses, inlined at build so nothing loads from another host (FR-036). */
import check from '@phosphor-icons/core/assets/bold/check-bold.svg?raw';
import selected from '@phosphor-icons/core/assets/fill/radio-button-fill.svg?raw';
import share from '@phosphor-icons/core/assets/regular/share-network.svg?raw';
import x from '@phosphor-icons/core/assets/bold/x-bold.svg?raw';

export const ICONS = { check, selected, share, x } as const;
