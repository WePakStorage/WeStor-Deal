import { clsx, type ClassValue } from "clsx";
export const cx = (...c: ClassValue[]) => clsx(c);

/** "1 set", "3 sets". */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
