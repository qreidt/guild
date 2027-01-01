/**
 * Checks that turn unknown JSON into typed data. Each one returns the value it was given, or
 * throws and says where the value was.
 */
export type Check<T> = (value: unknown, path: string) => T;

/** What a check returns. */
export type Checked<C> = C extends Check<infer T> ? T : never;

/** A save that cannot be used. */
export class BadSaveError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'BadSaveError';
    }
}

function fail(path: string, expected: string): never {
    throw new BadSaveError(`${path} is not ${expected}`);
}

export const text: Check<string> = (value, path) =>
    typeof value === 'string' ? value : fail(path, 'a text');

export const flag: Check<boolean> = (value, path) =>
    typeof value === 'boolean' ? value : fail(path, 'true or false');

/** An amount, which may have a fraction and may be below 0. */
export const amount: Check<number> = (value, path) =>
    typeof value === 'number' && Number.isFinite(value) ? value : fail(path, 'a number');

/** A whole number from 0 up. */
export const count: Check<number> = (value, path) =>
    Number.isSafeInteger(value) && (value as number) >= 0 ? value as number : fail(path, 'a whole number from 0 up');

/** One of these values. For an enum, pass `valuesOf` it. */
export function oneOf<T extends string | number>(values: readonly T[]): Check<T> {
    const known = new Set<unknown>(values);
    return (value, path) => known.has(value) ? value as T : fail(path, 'a known value');
}

/** The values of an enum. An enum of numbers also lists its names, and those are left out. */
export function valuesOf<T extends string | number>(names: Record<string, T | string>): T[] {
    const values = Object.values(names);
    const numbers = values.filter((value) => typeof value === 'number');
    return (numbers.length > 0 ? numbers : values) as T[];
}

export function nullable<T>(check: Check<T>): Check<T | null> {
    return (value, path) => value === null ? null : check(value, path);
}

export function optional<T>(check: Check<T>): Check<T | undefined> {
    return (value, path) => value === undefined ? undefined : check(value, path);
}

export function list<T>(check: Check<T>): Check<T[]> {
    return (value, path) => Array.isArray(value)
        ? value.map((entry, i) => check(entry, `${path}[${i}]`))
        : fail(path, 'a list');
}

/**
 * The entries of a `Map`, in their order. The order counts: it decides what comes first when
 * something walks through a shelf.
 */
export function entries<K, V>(key: Check<K>, value: Check<V>): Check<[K, V][]> {
    return (given, path) => {
        const pairs = list<[K, V]>((entry, at) => Array.isArray(entry) && entry.length === 2
            ? [key(entry[0], at), value(entry[1], at)]
            : fail(at, 'a pair'))(given, path);

        if (new Set(pairs.map(([k]) => k)).size !== pairs.length) fail(path, 'free of doubles');
        return pairs;
    };
}

/** An object with these fields. Fields that are not in `shape` are dropped. */
export function object<S extends Record<string, Check<unknown>>>(shape: S): Check<{ [K in keyof S]: Checked<S[K]> }> {
    return (value, path) => {
        if (typeof value !== 'object' || value === null) return fail(path, 'an object');

        return Object.fromEntries(Object.entries(shape).map(
            ([key, check]) => [key, check((value as Record<string, unknown>)[key], `${path}.${key}`)],
        )) as { [K in keyof S]: Checked<S[K]> };
    };
}
