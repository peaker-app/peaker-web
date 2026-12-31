import "server-only";
import { headers } from "next/headers";
import { readAccessToken } from "@/lib/auth/cookies";
import { ApiError, readProblem } from "./client";
import { withForwardedFor } from "./forwarded";
import { gatewayUrl } from "./gateway";

export interface ServerFetchOptions {
  authenticated?: boolean;
  revalidate?: number | false;
}

const authorization = async (
  authenticated: boolean,
): Promise<Record<string, string>> => {
  if (!authenticated) {
    return {};
  }

  const token = await readAccessToken();

  return token ? { Authorization: `Bearer ${token}` } : {};
};

type Revalidate = ServerFetchOptions["revalidate"];

const isShared = (revalidate: Revalidate): revalidate is number =>
  typeof revalidate === "number";

const cacheOptions = (revalidate: Revalidate): RequestInit =>
  isShared(revalidate) ? { next: { revalidate } } : { cache: "no-store" };

const visitorAddress = async (
  revalidate: Revalidate,
): Promise<Record<string, string>> =>
  isShared(revalidate) ? {} : withForwardedFor({}, await headers());

export const serverFetch = async <T>(
  path: string,
  options: ServerFetchOptions = {},
): Promise<T> => {
  const response = await fetch(`${gatewayUrl()}/api/${path}`, {
    headers: {
      Accept: "application/json",
      ...(await visitorAddress(options.revalidate)),
      ...(await authorization(options.authenticated ?? false)),
    },
    ...cacheOptions(options.revalidate),
  });

  if (!response.ok) {
    throw new ApiError(await readProblem(response));
  }

  return response.status === 204
    ? (undefined as T)
    : ((await response.json()) as T);
};
