import { MemoryStore } from '../../src/lib/server/store/memoryStore.ts';
import { storeContract } from './storeContract.ts';

storeContract('memory', async () => new MemoryStore());
