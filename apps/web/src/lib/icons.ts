/** The few Phosphor icons the site uses, inlined at build so nothing loads from another host (FR-036). */
import check from '@phosphor-icons/core/assets/bold/check-bold.svg?raw';
import menu from '@phosphor-icons/core/assets/bold/list-bold.svg?raw';
import share from '@phosphor-icons/core/assets/regular/share-network.svg?raw';
import x from '@phosphor-icons/core/assets/bold/x-bold.svg?raw';

export const ICONS = { check, menu, share, x } as const;
