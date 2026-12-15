// Rules for claimed server pages. Client-safe.

/** Cfx.re join codes: lower case letters and digits. */
export const SERVER_ID = /^[a-z0-9]{3,12}$/;
/** The convar owners add to their server config to prove they run it: sets ggshard_verify "<token>". */
export const VERIFY_VAR = "ggshard_verify";
/** Claims a member can have open (started but not yet verified) at once. */
export const MAX_PENDING_CLAIMS = 20;
export const DESCRIPTION_MAX = 500;
