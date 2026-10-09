/** Website endpoints. Use the WEBSITE base URL, never the mobile API gateway. */
export const API = {
  USER: {
    /** Public intake for manual deletion; does not disable or delete an account. */
    ACCOUNT_DELETION_REQUESTS: "/user-ms/v1/user/account-deletion-requests",
  },
} as const;
