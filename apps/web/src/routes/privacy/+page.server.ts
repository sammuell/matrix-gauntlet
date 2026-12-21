import { privacyText } from '$lib/server/privacyText.ts';
import { serverConfig } from '$lib/server/runtime.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ sections: privacyText(serverConfig().contact) });
