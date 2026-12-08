/* Cle API NASA : definie en haut du fichier pour faciliter son remplacement lors de la correction. */
export const API_KEY = "DEMO_KEY";

const NASA_APOD_ENDPOINT = "https://api.nasa.gov/planetary/apod";
const MAX_LOOKBACK_DAYS = 90;
const WINDOW_SIZE_DAYS = 14;

/* Formate un objet Date local en chaine YYYY-MM-DD attendue par l'API NASA APOD. */
function formatDateIso(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/* Retourne une nouvelle Date decalee de deltaDays jours par rapport a baseDate. */
function addDays(baseDate, deltaDays) {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  copy.setDate(copy.getDate() + deltaDays);
  return copy;
}

/* Construit l'URL APOD pour un intervalle de dates [startDate, endDate] et la cle API. */
function buildApodRangeUrl(startDateStr, endDateStr, apiKey = API_KEY) {
  const url = new URL(NASA_APOD_ENDPOINT);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("start_date", startDateStr);
  url.searchParams.set("end_date", endDateStr);
  url.searchParams.set("thumbs", "true");
  return url.toString();
}

/* Extrait une URL d'image exploitable selon le type de media APOD. */
function resolveApodImageUrl(item) {
  if (!item || typeof item !== "object") {
    return "";
  }

  if (item.media_type === "image") {
    const candidate = item.url || item.hdurl;
    return typeof candidate === "string" && candidate.trim() !== "" ? candidate.trim() : "";
  }

  /* Si l'entree est une video avec une vignette fournie par thumbs=true, on peut l'utiliser en secours. */
  if (item.media_type === "video" && typeof item.thumbnail_url === "string" && item.thumbnail_url.trim() !== "") {
    return item.thumbnail_url.trim();
  }

  return "";
}

/* Ajoute les nouvelles paires uniques dans pairs/seenUrls jusqu'a atteindre neededPairs. */
function collectUniqueImagePairs(rawItems, neededPairs, pairs, seenUrls) {
  if (!Array.isArray(rawItems)) {
    return;
  }

  for (const item of rawItems) {
    if (pairs.length >= neededPairs) {
      break;
    }

    const imageUrl = resolveApodImageUrl(item);
    if (!imageUrl || seenUrls.has(imageUrl)) {
      continue;
    }

    seenUrls.add(imageUrl);
    const title =
      typeof item.title === "string" && item.title.trim() !== ""
        ? item.title.trim()
        : `NASA APOD ${pairs.length + 1}`;

    pairs.push({
      title,
      imageUrl
    });
  }
}

/* Cree une erreur typée pour distinguer panne reseau et erreur du service NASA. */
function createApiError(type, message, status = null) {
  const err = new Error(message);
  err.errorType = type;
  err.status = status;
  return err;
}

/* Recupere neededPairs images uniques en partant d'aujourd'hui et en reculant dans le temps. */
export async function fetchApodPairs(neededPairs, apiKey = API_KEY) {
  const safeNeededPairs = Math.max(1, Number(neededPairs) || 1);
  const pairs = [];
  const seenUrls = new Set();

  const today = new Date();
  let windowEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let totalDaysChecked = 0;

  while (pairs.length < safeNeededPairs && totalDaysChecked < MAX_LOOKBACK_DAYS) {
    const remainingDays = MAX_LOOKBACK_DAYS - totalDaysChecked;
    const currentWindowSpan = Math.min(WINDOW_SIZE_DAYS, remainingDays);
    const windowStart = addDays(windowEnd, -(currentWindowSpan - 1));

    const startStr = formatDateIso(windowStart);
    const endStr = formatDateIso(windowEnd);
    const endpointUrl = buildApodRangeUrl(startStr, endStr, apiKey);

    let response;
    try {
      response = await fetch(endpointUrl);
    } catch (_networkError) {
      throw createApiError(
        "network",
        "Network error: unable to reach the NASA API. Please check your internet connection and try again."
      );
    }

    if (!response.ok) {
      let detail = "";
      try {
        const errorPayload = await response.json();
        if (errorPayload && typeof errorPayload.msg === "string" && errorPayload.msg.trim() !== "") {
          detail = ` (${errorPayload.msg.trim()})`;
        }
      } catch (_jsonError) {
        /* Corps d'erreur non JSON : on garde le code HTTP. */
      }

      throw createApiError(
        "nasa",
        `NASA service error (HTTP ${response.status})${detail}. The NASA API may be temporarily unavailable or rate-limited; please try again.`,
        response.status
      );
    }

    let data;
    try {
      data = await response.json();
    } catch (_parseError) {
      throw createApiError(
        "nasa",
        "NASA service error: invalid response format received from the API. Please try again."
      );
    }

    collectUniqueImagePairs(data, safeNeededPairs, pairs, seenUrls);

    totalDaysChecked += currentWindowSpan;
    windowEnd = addDays(windowStart, -1);
  }

  if (pairs.length < safeNeededPairs) {
    throw createApiError(
      "nasa",
      `NASA service error: only ${pairs.length} unique images found in the last ${MAX_LOOKBACK_DAYS} days (${safeNeededPairs} needed).`
    );
  }

  return pairs;
}