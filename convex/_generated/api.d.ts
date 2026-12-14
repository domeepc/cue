/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as crons from "../crons.js";
import type * as http from "../http.js";
import type * as lib from "../lib.js";
import type * as listHelpers from "../listHelpers.js";
import type * as lists from "../lists.js";
import type * as migrations from "../migrations.js";
import type * as notify from "../notify.js";
import type * as reviews from "../reviews.js";
import type * as shared from "../shared.js";
import type * as stats from "../stats.js";
import type * as tmdb from "../tmdb.js";
import type * as tmdbMap from "../tmdbMap.js";
import type * as users from "../users.js";
import type * as webpush from "../webpush.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  crons: typeof crons;
  http: typeof http;
  lib: typeof lib;
  listHelpers: typeof listHelpers;
  lists: typeof lists;
  migrations: typeof migrations;
  notify: typeof notify;
  reviews: typeof reviews;
  shared: typeof shared;
  stats: typeof stats;
  tmdb: typeof tmdb;
  tmdbMap: typeof tmdbMap;
  users: typeof users;
  webpush: typeof webpush;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
