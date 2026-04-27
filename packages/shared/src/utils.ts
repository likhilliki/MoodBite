export type Success<T> = { ok: true; value: T };
export type Failure<E = Error> = { ok: false; error: E };
export type Result<T, E = Error> = Success<T> | Failure<E>;

export function success<T>(value: T): Success<T> {
  return { ok: true, value };
}

export function failure<E = Error>(error: E): Failure<E> {
  return { ok: false, error };
}

export async function wrapAsync<T, E = Error>(
  promise: Promise<T>
): Promise<Result<T, E>> {
  try {
    const value = await promise;
    return success(value);
  } catch (error) {
    return failure(error as E);
  }
}
