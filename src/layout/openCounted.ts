import { signal } from '../signal';

const asked = signal();

/** Opens the window of the competitions counted, from anywhere on the page. */
export const openCounted = asked.tell;
export const onOpenCounted = asked.subscribe;
