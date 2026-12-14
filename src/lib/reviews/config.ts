// Member review rules. Client-safe: the UI reads these to explain the rules.

export const REVIEW_MIN_LENGTH = 20;
export const REVIEW_MAX_LENGTH = 1000;
/** New reviews one member can post per day (UTC). Editing doesn't count. */
export const REVIEWS_PER_DAY = 5;
/** How many reviews a server page shows, newest first. */
export const REVIEWS_SHOWN = 50;
