// SmartCal exact location detection.
// Extracted from app.js (Phase 3 modularization). Loaded before app.js.

// ====== HYPER-LOCAL EXACT LOCATION DETECTION (NATIVE GPS + BROWSER HIGH-ACCURACY GPS + NOMINATIM NEIGHBORHOOD GEOCODING) ======
window.__nativeLocSeq = window.__nativeLocSeq || 0;
window.__nativeLocCbs = window.__nativeLocCbs || {};
window.__onNativeLocationResult = function(reqId, jsonStr) {
  const cb = window.__nativeLocCbs && window.__nativeLocCbs[reqId];
  if (!cb) return;
  delete window.__nativeLocCbs[reqId];
  try { cb(JSON.parse(jsonStr || "null")); } catch (e) { cb(null); }
};
window.onNativeLocationPermissionResult = function(granted) {
  if (granted) {
    setTimeout(() => { try { detectUserLocation(true); } catch (e) {} }, 250);
  }
};

function requestNativeAndroidGps(timeoutMs = 9500) {
  if (!window.AndroidBridge || typeof window.AndroidBridge.getExactLocationAsync !== "function") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const reqId = "loc_" + (++window.__nativeLocSeq) + "_" + Date.now();
    const tid = setTimeout(() => {
      if (window.__nativeLocCbs[reqId]) delete window.__nativeLocCbs[reqId];
      resolve(null);
    }, timeoutMs);
    window.__nativeLocCbs[reqId] = (res) => {
      clearTimeout(tid);
      if (res && res.ok && isFinite(Number(res.lat)) && isFinite(Number(res.lon))) {
        resolve({
          lat: Number(res.lat),
          lon: Number(res.lon),
          accuracy: isFinite(Number(res.accuracy)) ? Math.round(Number(res.accuracy)) : null,
          source: "gps"
        });
      } else {
        resolve(null);
      }
    };
    try {
      window.AndroidBridge.getExactLocationAsync(reqId);
    } catch (e) {
      clearTimeout(tid);
      delete window.__nativeLocCbs[reqId];
      resolve(null);
    }
  });
}

function cleanGeoLabel(s) {
  return String(s || "")
    .replace(/ي/g, "ی").replace(/ك/g, "ک")
    .replace(/^شهرستان\s+/, "")
    .replace(/^بخش\s+مرکزی\s*/, "")
    .replace(/^استان\s+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function resolveHyperLocalPlace(lat, lon, fallbackCity = "") {
  const cleanLat = Number(Number(lat).toFixed(5));
  const cleanLon = Number(Number(lon).toFixed(5));
  const langParam = (cfg.lang === "en") ? "en" : ((cfg.lang === "ku") ? "ku,fa,en" : "fa,en");
  const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${cleanLat}&lon=${cleanLon}&zoom=16&addressdetails=1&accept-language=${encodeURIComponent(langParam)}`;
  const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${cleanLat}&longitude=${cleanLon}&localityLanguage=${cfg.lang === "en" ? "en" : (cfg.lang === "ku" ? "ku" : "fa")}`;

  const [nomRes, bdcRes] = await Promise.all([
    fetchJsonWithNativeFallback(nomUrl, 6500, false).catch(() => null),
    fetchJsonWithNativeFallback(bdcUrl, 5500, false).catch(() => null)
  ]);

  let area = "", district = "", city = "", province = "";

  const isGenericZoneName = (s) => {
    const t = cleanGeoLabel(s);
    if (!t) return true;
    return /^(?:ناحیه|بخش|حوزه|زون|zone|sector|nahiyeh)\s*[۰-۹٠-٩0-9]+$/i.test(t);
  };
  const pickMeaningful = (cands) => {
    for (const raw of cands) {
      const cl = cleanGeoLabel(raw);
      if (cl && !isGenericZoneName(cl)) return cl;
    }
    return "";
  };

  if (nomRes && nomRes.address && typeof nomRes.address === "object") {
    const a = nomRes.address;
    area = pickMeaningful([
      a.neighbourhood, a.quarter, a.residential, a.village, a.hamlet,
      a.suburb, a.town, a.city_district, a.borough
    ]);
    district = pickMeaningful([
      a.city_district, a.borough,
      (a.suburb && cleanGeoLabel(a.suburb) !== area ? a.suburb : "")
    ]);
    city = cleanGeoLabel(a.city || a.town || a.municipality || a.county || a.state_district || "");
    province = cleanGeoLabel(a.state || a.province || "");
  }

  if (bdcRes && typeof bdcRes === "object") {
    const bLoc = cleanGeoLabel(bdcRes.locality || "");
    const bCity = cleanGeoLabel(bdcRes.city || "");
    const bProv = cleanGeoLabel(bdcRes.principalSubdivision || "");
    if ((!area || isGenericZoneName(area)) && bLoc && !isGenericZoneName(bLoc)) area = bLoc;
    if (!city && bCity) city = bCity;
    if (!province && bProv) province = bProv;
    // Check BigDataCloud informative administrative levels for district/neighborhood
    if ((!area || area === city || isGenericZoneName(area)) && Array.isArray(bdcRes.localityInfo?.administrative)) {
      const fineAdmins = bdcRes.localityInfo.administrative
        .filter(x => x && x.name && Number(x.adminLevel) >= 8)
        .sort((x, y) => Number(y.adminLevel) - Number(x.adminLevel));
      for (const faItem of fineAdmins) {
        const cand = cleanGeoLabel(faItem.name);
        if (cand && cand !== city && !isGenericZoneName(cand)) {
          area = cand;
          break;
        }
      }
    }
  }
  if ((!area || isGenericZoneName(area)) && district && !isGenericZoneName(district)) {
    area = district;
  }

  if (!city) city = cleanGeoLabel(fallbackCity) || area || tr("مکان فعلی", "شوێنی ئێستا", "Current Location");
  if (!area) area = city;
  if (district === area || district === city) district = "";
  // Normalize Persian "تهران" if Nominatim returns English "Tehran" in FA mode
  if (cfg.lang !== "en") {
    const enToFaCity = { tehran: "تهران", karaj: "کرج", mashhad: "مشهد", isfahan: "اصفهان", shiraz: "شیراز", tabriz: "تبریز", ahvaz: "اهواز", rasht: "رشت", qom: "قم", urmia: "ارومیه", sanandaj: "سنندج", kermanshah: "کرمانشاه" };
    if (enToFaCity[city.toLowerCase()]) city = enToFaCity[city.toLowerCase()];
    if (enToFaCity[province.toLowerCase()]) province = enToFaCity[province.toLowerCase()];
    if (enToFaCity[area.toLowerCase()]) area = enToFaCity[area.toLowerCase()];
  }

  return { lat: cleanLat, lon: cleanLon, area, district, city, province };
}

async function detectUserLocation(manualPrompt = false) {
  if (!manualPrompt && !cfg.autoLoc) return;
  if (window.AndroidBridge && typeof window.AndroidBridge.hasLocationPermission === "function") {
    if (!window.AndroidBridge.hasLocationPermission()) {
      if (manualPrompt) {
        try { if (window.AndroidBridge.requestLocationPermission) window.AndroidBridge.requestLocationPermission(); } catch (e) {}
        showAppNotice(tr("برای تشخیص دقیق محله و هواشناسی محل شما، مجوز موقعیت مکانی (GPS) را تأیید کنید.", "تکایە مۆڵەتی GPS بدە بۆ دیاریکردنی وردی شوێنەکەت.", "Please grant GPS Location permission for neighborhood-level weather & AQI."), 4200);
      }
      return;
    }
  } else if (window.__SMARTCAL_PLATFORM__ !== "chrome" && !manualPrompt && navigator.permissions && navigator.permissions.query) {
    try {
      const pSt = await navigator.permissions.query({ name: "geolocation" });
      if (pSt.state !== "granted") return;
    } catch (e) { return; }
  }

  const btn = document.getElementById("autoLocBtn");
  if (btn && manualPrompt) {
    btn.textContent = "⏳ GPS...";
    btn.style.opacity = "0.75";
  }

  const applyDetectedCoords = async (lat, lon, accuracyM = null, source = "gps", fallbackCityName = "") => {
    // On silent background autoLoc, skip refresh if user moved < 350m and last check was < 15 min ago
    if (!manualPrompt && cfg.exactLoc && isFinite(cfg.exactLoc.lat) && isFinite(cfg.exactLoc.lon)) {
      const movedKm = haversineKm(lat, lon, cfg.exactLoc.lat, cfg.exactLoc.lon);
      if (movedKm < 0.35 && (Date.now() - Number(cfg.exactLoc.updatedAt || 0) < 15 * 60 * 1000)) {
        return;
      }
    }

    const place = await resolveHyperLocalPlace(lat, lon, fallbackCityName);
    const exactLocObj = {
      lat: place.lat,
      lon: place.lon,
      area: place.area,
      district: place.district,
      city: place.city,
      province: place.province,
      accuracyM: (accuracyM !== null && isFinite(Number(accuracyM))) ? Math.round(Number(accuracyM)) : null,
      source: source,
      updatedAt: Date.now()
    };

    // Keep parent city in cfg.city for holiday/province matching while storing exact neighborhood in cfg.exactLoc!
    const storedCityName = place.city || place.area;
    selectCity(place.lat, place.lon, storedCityName, place.province, exactLocObj);

    const shortLbl = (place.area && place.area !== place.city)
      ? `${place.area} (${place.city})`
      : place.area;
    if (btn) {
      btn.textContent = "✅ " + (place.area || place.city).slice(0, 14);
      btn.style.opacity = "1";
      setTimeout(() => { if (btn) btn.textContent = tr("🎯 مکان من", "🎯 شوێنەکەم", "🎯 My Spot"); }, 2600);
    }
    if (manualPrompt && typeof showAppNotice === "function") {
      const srcTxt = source === "gps"
        ? tr(`موقعیت دقیق ثبت شد: ${shortLbl}`, `شوێنی ورد تۆمار کرا: ${shortLbl}`, `Exact GPS location set: ${shortLbl}`)
        : tr(`موقعیت تقریبی (از طریق IP): ${shortLbl} — برای دقت محله‌ای، GPS گوشی را روشن کنید.`, `شوێنی نزیککراوە (IP): ${shortLbl}`, `Approximate IP location: ${shortLbl} — enable GPS for neighborhood precision.`);
      showAppNotice((source === "gps" ? "📡 " : "🌐 ") + srcTxt, 4200);
    }
  };

  // 1. Native Android High-Accuracy LocationManager (GPS + Fused + Network)
  if (window.AndroidBridge && typeof window.AndroidBridge.getExactLocationAsync === "function") {
    const natLoc = await requestNativeAndroidGps(9500);
    if (natLoc && isFinite(natLoc.lat) && isFinite(natLoc.lon)) {
      await applyDetectedCoords(natLoc.lat, natLoc.lon, natLoc.accuracy, "gps");
      return;
    }
  }

  // 2. Browser Geolocation API — Stage A: High-Accuracy GPS, Stage B: Indoor Wi-Fi/Cell fallback
  if (window.__SMARTCAL_PLATFORM__ !== "chrome" && "geolocation" in navigator) {
    const getPos = (highAcc, timeoutMs, maxAgeMs) => new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: highAcc,
        timeout: timeoutMs,
        maximumAge: maxAgeMs
      });
    });
    try {
      const pos = await getPos(true, 9500, 60000);
      if (pos && pos.coords) {
        await applyDetectedCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, "gps");
        return;
      }
    } catch (e1) {
      // Only fall back to low-accuracy if NOT explicitly denied by user (code !== 1)
      if (!e1 || e1.code !== 1) {
        try {
          const pos2 = await getPos(false, 5500, 180000);
          if (pos2 && pos2.coords) {
            await applyDetectedCoords(pos2.coords.latitude, pos2.coords.longitude, pos2.coords.accuracy, "gps");
            return;
          }
        } catch (e2) {}
      }
    }
  }

  // 3. IP Geolocation Fallback (explicitly tagged as approximate IP)
  try {
    const ipData = await fetch("https://ipwho.is/").then(r => r.json()).catch(() => null);
    if (ipData && ipData.success && ipData.latitude && ipData.longitude) {
      await applyDetectedCoords(ipData.latitude, ipData.longitude, null, "ip", ipData.city || "");
      return;
    }
    const ipData2 = await fetch("https://ipapi.co/json/").then(r => r.json()).catch(() => null);
    if (ipData2 && ipData2.latitude && ipData2.longitude) {
      await applyDetectedCoords(ipData2.latitude, ipData2.longitude, null, "ip", ipData2.city || "");
      return;
    }
  } catch (e) {}

  if (btn && manualPrompt) {
    btn.textContent = tr("🎯 مکان من", "🎯 شوێنەکەم", "🎯 My Spot");
    btn.style.opacity = "1";
    openCityModal();
  }
}
