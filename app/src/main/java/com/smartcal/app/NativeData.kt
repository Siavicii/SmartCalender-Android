package com.smartcal.app

import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.nio.charset.StandardCharsets
import java.util.Locale
import kotlin.math.roundToLong

/**
 * Native data layer for SmartCalender (weather, city search, market, holidays).
 *
 * Threading (ANR): every function here performs blocking network I/O.
 * Callers MUST invoke them off the main thread, e.g. from
 * `withContext(Dispatchers.IO) { fetchWeather(...) }`. Never call from the
 * UI/main thread — that would freeze the UI and risk an ANR.
 *
 * Security (OWASP MASVS-NETWORK): HTTPS only (cleartext and downgrade
 * redirects are refused), bounded timeouts, bounded response size,
 * URL-encoded user input, defensive JSON parsing, no secrets and no logging
 * of response bodies.
 *
 * Dependencies: Android SDK (org.json) + java.net only.
 */

/** Minimal HTTPS GET helper. Returns the body as text, or null on any failure. */
object NativeNet {

    private const val CONNECT_TIMEOUT_MS = 8_000
    private const val READ_TIMEOUT_MS = 10_000
    private const val MAX_REDIRECTS = 3

    // Hard cap so a hostile/broken endpoint cannot exhaust memory.
    private const val MAX_BODY_BYTES = 5 * 1024 * 1024

    private const val USER_AGENT = "SmartCalender-Native/1.0 (Android)"

    /**
     * Blocking HTTPS GET. Returns null for non-HTTPS URLs, non-2xx status,
     * oversized bodies, timeouts, and any I/O error. Redirects are followed
     * manually (max [MAX_REDIRECTS]) and only to HTTPS targets.
     * Must be called off the main thread.
     */
    fun get(url: String): String? {
        var current = url
        repeat(MAX_REDIRECTS + 1) {
            val parsed = try {
                URL(current)
            } catch (e: Exception) {
                return null
            }
            // HTTPS only: refuse cleartext and exotic schemes outright.
            if (!parsed.protocol.equals("https", ignoreCase = true)) return null

            var connection: HttpURLConnection? = null
            try {
                connection = (parsed.openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = CONNECT_TIMEOUT_MS
                    readTimeout = READ_TIMEOUT_MS
                    instanceFollowRedirects = false // handled manually, HTTPS-only
                    setRequestProperty("User-Agent", USER_AGENT)
                    setRequestProperty("Accept", "application/json, text/plain, */*")
                }

                when (connection.responseCode) {
                    in 200..299 -> return readBody(connection)
                    301, 302, 303, 307, 308 -> {
                        val location = connection.getHeaderField("Location") ?: return null
                        // Resolve relative redirects, then re-validate scheme next loop.
                        current = URL(parsed, location).toString()
                    }
                    else -> return null
                }
            } catch (e: Exception) {
                return null
            } finally {
                connection?.disconnect()
            }
        }
        return null // too many redirects
    }

    private fun readBody(connection: HttpURLConnection): String? {
        if (connection.contentLengthLong > MAX_BODY_BYTES) return null
        val builder = StringBuilder()
        var totalChars = 0
        BufferedReader(
            InputStreamReader(connection.inputStream, StandardCharsets.UTF_8)
        ).use { reader ->
            val buffer = CharArray(8_192)
            while (true) {
                val read = reader.read(buffer)
                if (read < 0) break
                totalChars += read
                if (totalChars > MAX_BODY_BYTES) return null
                builder.append(buffer, 0, read)
            }
        }
        return builder.toString()
    }
}

// ---------------------------------------------------------------------------
// Weather
// ---------------------------------------------------------------------------

data class DayForecast(
    val date: String,
    val code: Int,
    val max: Double,
    val min: Double,
    val rainProb: Int
)

data class WeatherInfo(
    val temp: Double,
    val feels: Double,
    val humidity: Int,
    val wind: Double,
    val code: Int,
    val isDay: Boolean,
    val daily: List<DayForecast>,
    val aqi: Int?,
    val pm25: Double?
)

/**
 * Current weather + 5-day forecast (Open-Meteo) merged with air quality.
 * AQI/PM2.5 are best-effort: if that request fails they are null while the
 * weather still returns. Returns null if the weather request itself fails.
 * Blocking — call from Dispatchers.IO.
 */
fun fetchWeather(lat: Double, lon: Double): WeatherInfo? {
    if (lat.isNaN() || lon.isNaN() || lat !in -90.0..90.0 || lon !in -180.0..180.0) return null
    val latStr = String.format(Locale.US, "%.6f", lat)
    val lonStr = String.format(Locale.US, "%.6f", lon)

    val weatherUrl = "https://api.open-meteo.com/v1/forecast" +
        "?latitude=$latStr&longitude=$lonStr" +
        "&current=temperature_2m,apparent_temperature,relative_humidity_2m," +
        "precipitation,weather_code,wind_speed_10m,is_day" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min," +
        "precipitation_probability_max" +
        "&forecast_days=5&timezone=auto"

    val body = NativeNet.get(weatherUrl) ?: return null
    val root = try {
        JSONObject(body)
    } catch (e: Exception) {
        return null
    }
    val current = root.optJSONObject("current") ?: return null

    val temp = current.optDouble("temperature_2m", Double.NaN)
    if (temp.isNaN()) return null

    val daily = mutableListOf<DayForecast>()
    root.optJSONObject("daily")?.let { d ->
        val dates = d.optJSONArray("time")
        val codes = d.optJSONArray("weather_code")
        val maxes = d.optJSONArray("temperature_2m_max")
        val mins = d.optJSONArray("temperature_2m_min")
        val rains = d.optJSONArray("precipitation_probability_max")
        val count = dates?.length() ?: 0
        for (i in 0 until count) {
            val date = dates?.optString(i).orEmpty()
            if (date.isEmpty()) continue
            daily += DayForecast(
                date = date,
                code = codes?.optInt(i, -1) ?: -1,
                max = maxes?.optDouble(i, Double.NaN) ?: Double.NaN,
                min = mins?.optDouble(i, Double.NaN) ?: Double.NaN,
                rainProb = rains?.optInt(i, 0) ?: 0
            )
        }
    }

    // Air quality is optional enrichment; never fail the weather for it.
    var aqi: Int? = null
    var pm25: Double? = null
    try {
        val aqiUrl = "https://air-quality-api.open-meteo.com/v1/air-quality" +
            "?latitude=$latStr&longitude=$lonStr&current=pm2_5,us_aqi&timezone=auto"
        val aqiBody = NativeNet.get(aqiUrl)
        if (aqiBody != null) {
            val aqiCurrent = JSONObject(aqiBody).optJSONObject("current")
            if (aqiCurrent != null) {
                val aqiValue = aqiCurrent.optDouble("us_aqi", Double.NaN)
                if (!aqiValue.isNaN()) aqi = aqiValue.roundToLong().toInt()
                val pmValue = aqiCurrent.optDouble("pm2_5", Double.NaN)
                if (!pmValue.isNaN()) pm25 = pmValue
            }
        }
    } catch (e: Exception) {
        // Keep aqi/pm25 null.
    }

    return WeatherInfo(
        temp = temp,
        feels = current.optDouble("apparent_temperature", temp),
        humidity = current.optInt("relative_humidity_2m", 0),
        wind = current.optDouble("wind_speed_10m", 0.0),
        code = current.optInt("weather_code", -1),
        isDay = current.optInt("is_day", 1) == 1,
        daily = daily,
        aqi = aqi,
        pm25 = pm25
    )
}

// ---------------------------------------------------------------------------
// City search
// ---------------------------------------------------------------------------

data class CityResult(
    val name: String,
    val lat: Double,
    val lon: Double,
    val country: String
)

/**
 * Geocoding search (Open-Meteo, Persian names). Returns up to 6 results,
 * empty list on no match or any failure. Blocking — call from Dispatchers.IO.
 */
fun searchCity(q: String): List<CityResult> {
    val query = q.trim()
    if (query.isEmpty()) return emptyList()
    val encoded = URLEncoder.encode(query, StandardCharsets.UTF_8.name())
    val url = "https://geocoding-api.open-meteo.com/v1/search" +
        "?name=$encoded&count=6&language=fa&format=json"
    val body = NativeNet.get(url) ?: return emptyList()
    return try {
        val results = JSONObject(body).optJSONArray("results") ?: return emptyList()
        buildList {
            for (i in 0 until results.length()) {
                val item = results.optJSONObject(i) ?: continue
                val name = item.optString("name").trim()
                val lat = item.optDouble("latitude", Double.NaN)
                val lon = item.optDouble("longitude", Double.NaN)
                if (name.isEmpty() || lat.isNaN() || lon.isNaN()) continue
                val country = item.optString("country").trim()
                    .ifEmpty { item.optString("admin1").trim() }
                add(CityResult(name = name, lat = lat, lon = lon, country = country))
            }
        }
    } catch (e: Exception) {
        emptyList()
    }
}

// ---------------------------------------------------------------------------
// Market
// ---------------------------------------------------------------------------

data class MarketItem(
    val label: String,
    val value: String,
    val change: String
)

/**
 * Live market items from the same real endpoints as the web version:
 * Nobitex (tether/BTC/ETH in تومان), gold-api (gold/silver ounce in USD) and
 * open.er-api (EUR/GBP/AED, converted to تومان via the tether price when
 * available, like the web version). Each source is isolated in try/catch —
 * whatever succeeded is returned, possibly an empty list.
 * Blocking — call from Dispatchers.IO.
 */
fun fetchMarket(): List<MarketItem> {
    val items = mutableListOf<MarketItem>()
    var usdtToman: Double? = null

    // 1) Nobitex: prices are in rials (rls); تومان = rials / 10.
    try {
        val body = NativeNet.get(
            "https://api.nobitex.ir/market/stats" +
                "?srcCurrency=usdt,btc,eth&dstCurrency=rls"
        )
        if (body != null) {
            val stats = JSONObject(body).optJSONObject("stats")
            if (stats != null) {
                val rows = listOf(
                    Triple("usdt-rls", "دلار (تتر)", true),
                    Triple("btc-rls", "بیت‌کوین", false),
                    Triple("eth-rls", "اتریوم", false)
                )
                for ((key, label, isUsdt) in rows) {
                    val entry = stats.optJSONObject(key) ?: continue
                    val latestRials = entry.optDouble("latest", Double.NaN)
                    if (latestRials.isNaN() || latestRials <= 0.0) continue
                    val toman = latestRials / 10.0
                    if (isUsdt) usdtToman = toman
                    items += MarketItem(
                        label = label,
                        value = "${formatGrouped(toman)} تومان",
                        change = formatChange(entry.optDouble("dayChange", Double.NaN))
                    )
                }
            }
        }
    } catch (e: Exception) {
        // Source failed; keep whatever other sources return.
    }

    // 2) Gold / silver ounce (USD).
    for ((symbol, label) in listOf("XAU" to "طلای جهانی (اونس)", "XAG" to "نقره جهانی (اونس)")) {
        try {
            val body = NativeNet.get("https://api.gold-api.com/price/$symbol") ?: continue
            val json = JSONObject(body)
            val price = json.optDouble("price", Double.NaN)
            if (price.isNaN() || price <= 0.0) continue
            val change = json.optDouble("changePercent", Double.NaN)
                .takeUnless { it.isNaN() }
                ?: json.optDouble("chp", Double.NaN)
            items += MarketItem(
                label = label,
                value = "$" + formatGrouped(price, decimals = 2),
                change = formatChange(change)
            )
        } catch (e: Exception) {
            // Skip this metal only.
        }
    }

    // 3) FX rates per 1 USD. With a tether (dollar) price we can express
    //    EUR/GBP/AED in تومان exactly like the web version; otherwise fall
    //    back to showing the raw rate so the source still contributes.
    try {
        val body = NativeNet.get("https://open.er-api.com/v6/latest/USD")
        if (body != null) {
            val rates = JSONObject(body).optJSONObject("rates")
            if (rates != null) {
                val fxRows = listOf("EUR" to "یورو", "GBP" to "پوند", "AED" to "درهم امارات")
                for ((code, label) in fxRows) {
                    val rate = rates.optDouble(code, Double.NaN)
                    if (rate.isNaN() || rate <= 0.0) continue
                    val base = usdtToman
                    items += if (base != null) {
                        MarketItem(
                            label = label,
                            value = "${formatGrouped(base / rate)} تومان",
                            change = ""
                        )
                    } else {
                        MarketItem(
                            label = "$label/دلار",
                            value = String.format(Locale.US, "%.4f", rate),
                            change = ""
                        )
                    }
                }
            }
        }
    } catch (e: Exception) {
        // Source failed; return whatever succeeded above.
    }

    return items
}

// ---------------------------------------------------------------------------
// Holidays
// ---------------------------------------------------------------------------

/**
 * Raw holidays.json from the SmartCalender-Android repo via jsDelivr CDN.
 * Returns null on network failure or if the payload is not valid JSON.
 * Blocking — call from Dispatchers.IO.
 */
fun fetchHolidaysOnline(): String? {
    val body = NativeNet.get(
        "https://cdn.jsdelivr.net/gh/Siavicii/SmartCalender-Android@main/holidays.json"
    ) ?: return null
    val trimmed = body.trim()
    if (trimmed.isEmpty()) return null
    return try {
        // Validate shape before handing it to callers; accept object or array.
        if (trimmed.startsWith("[")) JSONArray(trimmed) else JSONObject(trimmed)
        body
    } catch (e: Exception) {
        null
    }
}

// ---------------------------------------------------------------------------
// Persian labels
// ---------------------------------------------------------------------------

/** Persian label for an Open-Meteo / WMO weather code. */
fun weatherLabelFa(code: Int): String = when (code) {
    0 -> "آفتابی"
    1 -> "عمدتاً صاف"
    2 -> "نیمه‌ابری"
    3 -> "ابری"
    45, 48 -> "مه"
    51, 53, 55 -> "نم‌نم باران"
    56, 57 -> "نم‌نم یخ‌زده"
    61 -> "باران خفیف"
    63 -> "باران"
    65 -> "باران شدید"
    66, 67 -> "باران یخ‌زده"
    71 -> "برف خفیف"
    73 -> "برف"
    75 -> "برف شدید"
    77 -> "دانه‌های برف"
    80 -> "رگبار خفیف"
    81 -> "رگبار باران"
    82 -> "رگبار شدید"
    85, 86 -> "رگبار برف"
    95 -> "رعدوبرق"
    96, 99 -> "رعدوبرق با تگرگ"
    else -> "نامشخص"
}

/** Persian label for a US AQI value. */
fun aqiLabelFa(aqi: Int): String = when {
    aqi < 0 -> "نامشخص"
    aqi <= 50 -> "خوب"
    aqi <= 100 -> "متوسط"
    aqi <= 150 -> "ناسالم برای گروه‌های حساس"
    aqi <= 200 -> "ناسالم"
    aqi <= 300 -> "بسیار ناسالم"
    else -> "خطرناک"
}

// ---------------------------------------------------------------------------
// Private formatting helpers
// ---------------------------------------------------------------------------

/** "1234567.89" -> "1,234,568" (decimals = 0) or "1,234,567.89" (decimals = 2). */
private fun formatGrouped(value: Double, decimals: Int = 0): String {
    if (value.isNaN() || value.isInfinite()) return "—"
    return if (decimals <= 0) {
        String.format(Locale.US, "%,d", value.roundToLong())
    } else {
        String.format(Locale.US, "%,.${decimals}f", value)
    }
}

/** Signed percent change, e.g. "+1.23%" / "-0.45%"; empty when unknown. */
private fun formatChange(change: Double): String {
    if (change.isNaN() || change.isInfinite()) return ""
    return String.format(Locale.US, "%+.2f%%", change)
}
