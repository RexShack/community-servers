// Member boosting rules. Client-safe: the UI reads these to explain the rules.

/** Free boosts each member gets per day (UTC). They stack: all on one server, or split up. */
export const FREE_BOOSTS_PER_DAY = 3;
/** Free boosts a single network (IP address) can give per day, across all accounts. */
export const IP_BOOSTS_PER_DAY = 9;
/** Boost totals count the last this-many days, so rankings stay current. */
export const BOOST_WINDOW_DAYS = 30;
/** Discord accounts younger than this can't boost (stops freshly made alt accounts). */
export const MIN_DISCORD_ACCOUNT_AGE_DAYS = 14;
