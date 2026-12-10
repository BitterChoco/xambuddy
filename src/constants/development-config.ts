export const DEV_CONFIG = {
  grantAllStoreItems: true,
} as const;

export const GRANT_ALL_STORE_ITEMS =
  (__DEV__ && DEV_CONFIG.grantAllStoreItems) ||
  process.env.EXPO_PUBLIC_GRANT_ALL_STORE_ITEMS === "true";
