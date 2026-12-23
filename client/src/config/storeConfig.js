function parseHours() {
  try {
    const value = JSON.parse(import.meta.env.VITE_STORE_HOURS || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export const storeConfig = {
  name: import.meta.env.VITE_STORE_NAME || "Glu Cake",
  ownerName: "",
  phone: import.meta.env.VITE_STORE_PHONE || "",
  email: import.meta.env.VITE_STORE_EMAIL || "",
  address: import.meta.env.VITE_STORE_ADDRESS || "",
  storeImageUrl: import.meta.env.VITE_STORE_IMAGE_URL || "",
  ownerImageUrl: import.meta.env.VITE_OWNER_IMAGE_URL || "",
  mapUrl: import.meta.env.VITE_STORE_DIRECTIONS_URL || "",
  mapEmbedUrl: import.meta.env.VITE_STORE_MAP_EMBED_URL || "",
  mapQuery: import.meta.env.VITE_STORE_MAP_QUERY || "",
  directionsUrl: import.meta.env.VITE_STORE_DIRECTIONS_URL || "",
  hours: parseHours(),
  social: {
    facebook: import.meta.env.VITE_STORE_FACEBOOK_URL || "",
    messenger: import.meta.env.VITE_STORE_MESSENGER_URL || "",
    zalo: import.meta.env.VITE_STORE_ZALO_URL || "",
    tiktok: import.meta.env.VITE_STORE_TIKTOK_URL || ""
  }
};

export async function loadStoreSettings() {
  try {
    const response = await fetch(`${import.meta.env.VITE_API_URL || ""}/api/store-settings`);
    if (!response.ok) return storeConfig;
    const result = await response.json();
    const settings = result.data;
    if (!settings) return storeConfig;
    storeConfig.name = settings.name ?? "Glu Cake";
    storeConfig.ownerName = settings.ownerName ?? "";
    storeConfig.phone = settings.phone ?? "";
    storeConfig.email = settings.email ?? "";
    storeConfig.address = settings.address ?? "";
    storeConfig.storeImageUrl = settings.storeImageUrl ?? "";
    storeConfig.ownerImageUrl = settings.ownerImageUrl ?? "";
    storeConfig.mapUrl = settings.mapUrl ?? settings.directionsUrl ?? "";
    storeConfig.mapEmbedUrl = settings.mapEmbedUrl ?? "";
    storeConfig.mapQuery = settings.mapQuery ?? "";
    storeConfig.directionsUrl = settings.mapUrl ?? settings.directionsUrl ?? "";
    storeConfig.hours = Array.isArray(settings.schedule)
      ? settings.schedule.map((item) => ({
          day: item.label,
          time: item.isClosed ? "Đóng cửa" : `${item.openTime} - ${item.closeTime}`
        }))
      : [];
    storeConfig.social = {
      facebook: settings.facebookUrl ?? "",
      messenger: settings.messengerUrl ?? "",
      zalo: settings.zaloUrl ?? "",
      tiktok: settings.tiktokUrl ?? ""
    };
  } catch {
    // Keep environment configuration as fallback.
  }
  return storeConfig;
}
