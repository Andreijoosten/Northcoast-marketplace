import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { brand } from "@/config/brand";
import { ImportError } from "./types";

/** The name our importer uses in robots.txt and the User-Agent header. */
export const IMPORTER_NAME = `${brand.name.replace(/[^A-Za-z0-9]/g, "")}Importer`;
const USER_AGENT = `${IMPORTER_NAME}/1.0 (+listing import requested by the listing owner)`;

/** Private, loopback and link-local ranges: never fetched, so a feed URL can't reach internal services. */
function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::") return true;
    if (v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80")) return true;
    const mapped = v.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return mapped ? isPrivateAddress(mapped[1]) : false;
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

/** Tests can allow localhost feeds by setting IMPORT_ALLOW_PRIVATE_HOSTS=1. */
const allowPrivate = process.env.IMPORT_ALLOW_PRIVATE_HOSTS === "1" && process.env.NODE_ENV !== "production";

async function assertPublicUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ImportError(`Not a valid web address: ${raw}`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new ImportError("Only http and https addresses work.");
  if (url.username || url.password) throw new ImportError("Addresses with a username or password are not supported.");
  if (allowPrivate) return url;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (!addresses.length) throw new ImportError(`Could not find the website ${url.hostname}.`);
  if (addresses.some((a) => isPrivateAddress(a.address))) throw new ImportError("That address is not reachable from the internet.");
  return url;
}

export type SafeFetchOptions = {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string | URLSearchParams;
  /** Largest response accepted, in bytes. */
  maxBytes?: number;
  timeoutMs?: number;
};

/**
 * Fetch a public URL with a timeout, a size limit and redirects checked one by one.
 * Returns the body as text and the final URL.
 */
export async function safeFetch(raw: string, opts: SafeFetchOptions = {}) {
  const { maxBytes = 20 * 1024 * 1024, timeoutMs = 25_000 } = opts;
  let current = raw;
  for (let hop = 0; hop < 6; hop++) {
    const url = await assertPublicUrl(current);
    const res = await fetch(url, {
      method: opts.method ?? "GET",
      headers: { "user-agent": USER_AGENT, ...opts.headers },
      body: opts.body,
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    }).catch((e: unknown) => {
      throw new ImportError(`Could not connect to ${url.hostname} (${e instanceof Error ? e.message : "network error"}).`);
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      current = new URL(res.headers.get("location")!, url).toString();
      continue;
    }
    const length = Number(res.headers.get("content-length") ?? 0);
    if (length > maxBytes) throw new ImportError(`The response from ${url.hostname} is too large.`);
    const reader = res.body?.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (reader) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxBytes) {
          await reader.cancel();
          throw new ImportError(`The response from ${url.hostname} is too large.`);
        }
        chunks.push(value);
      }
    }
    const text = Buffer.concat(chunks).toString("utf8");
    return { status: res.status, ok: res.ok, text, url: url.toString(), contentType: res.headers.get("content-type") ?? "" };
  }
  throw new ImportError("Too many redirects.");
}

/** Fetch and parse JSON, with a readable error for a wrong key or address. */
export async function fetchJson<T>(raw: string, opts: SafeFetchOptions = {}): Promise<T> {
  const res = await safeFetch(raw, { ...opts, headers: { accept: "application/json", ...opts.headers } });
  if (res.status === 401 || res.status === 403) throw new ImportError("The CRM refused the key. Check that you copied the whole key.");
  if (!res.ok) throw new ImportError(`The CRM answered with error ${res.status}.`);
  try {
    return JSON.parse(res.text) as T;
  } catch {
    throw new ImportError("The CRM did not send valid data.");
  }
}
