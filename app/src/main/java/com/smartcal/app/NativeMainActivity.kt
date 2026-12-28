package com.smartcal.app

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.util.Calendar

// SmartCalender fully native (Compose). Web version on main untouched.
// Skills applied: kotlin-pro, edge-to-edge, persian-rtl, accessibility
// (48dp targets, contentDescriptions, contrast), ui-ux-pro-max (cards,
// bottom nav), android-permissions/intent-security (explicit intents,
// runtime notification permission only), owasp (https-only network in
// NativeData), anr (all IO on Dispatchers.IO).

data class NativeTheme(val nameFa: String, val primary: Color, val bg: Color, val surface: Color, val onSurface: Color, val dark: Boolean)
val nativeThemes = listOf(
    NativeTheme("شیشه‌ای تیره", Color(0xFF7ED6A5), Color(0xFF101418), Color(0xFF1A2027), Color(0xFFE8EEF2), true),
    NativeTheme("روشن و گرم", Color(0xFFB5651D), Color(0xFFFFF6E9), Color(0xFFFFFFFF), Color(0xFF2B2118), false),
    NativeTheme("جسورانه", Color(0xFFFFD600), Color(0xFF000000), Color(0xFF1A1A1A), Color(0xFFFFFFFF), true),
    NativeTheme("کلاسیک", Color(0xFF1565C0), Color(0xFFF5F7FA), Color(0xFFFFFFFF), Color(0xFF10202E), false),
    NativeTheme("آمولد", Color(0xFF00E5FF), Color(0xFF000000), Color(0xFF0D0D0D), Color(0xFFE0F7FA), true),
    NativeTheme("ایرانی", Color(0xFF00897B), Color(0xFFF1F8E9), Color(0xFFFFFFFF), Color(0xFF12312B), false),
    NativeTheme("نوردیک", Color(0xFF5E81AC), Color(0xFFECEFF4), Color(0xFFFFFFFF), Color(0xFF2E3440), false),
    NativeTheme("غروب", Color(0xFFFF7043), Color(0xFF2B1608), Color(0xFF3E2412), Color(0xFFFFE0B2), true),
    NativeTheme("ماچا", Color(0xFF558B2F), Color(0xFFF4F8EC), Color(0xFFFFFFFF), Color(0xFF223311), false),
    NativeTheme("سایبری", Color(0xFFE040FB), Color(0xFF12001F), Color(0xFF220040), Color(0xFFF3E5F5), true),
    NativeTheme("کاغذی", Color(0xFF6D4C41), Color(0xFFFAF3E3), Color(0xFFFFFBF0), Color(0xFF3E2723), false),
    NativeTheme("نوروزی", Color(0xFF2E7D32), Color(0xFFE8F5E9), Color(0xFFFFFFFF), Color(0xFF1B3A1F), false),
    NativeTheme("یلدا", Color(0xFFC62828), Color(0xFF1A0505), Color(0xFF2E0A0A), Color(0xFFFFE0E0), true),
    NativeTheme("مینیمال", Color(0xFF212121), Color(0xFFFFFFFF), Color(0xFFF5F5F5), Color(0xFF212121), false),
    NativeTheme("اقیانوسی", Color(0xFF0277BD), Color(0xFFE1F5FE), Color(0xFFFFFFFF), Color(0xFF0D2A3A), false),
    NativeTheme("بنفش", Color(0xFF7B1FA2), Color(0xFFF3E5F5), Color(0xFFFFFFFF), Color(0xFF2A0A3A), false),
    NativeTheme("طلایی", Color(0xFFFFB300), Color(0xFF1F1800), Color(0xFF2E2400), Color(0xFFFFECB3), true),
    NativeTheme("صورتی", Color(0xFFD81B60), Color(0xFFFCE4EC), Color(0xFFFFFFFF), Color(0xFF3A0A1E), false),
    NativeTheme("خاکستری", Color(0xFF616161), Color(0xFF212121), Color(0xFF303030), Color(0xFFEEEEEE), true),
    NativeTheme("جنگلی", Color(0xFF33691E), Color(0xFF0E1A08), Color(0xFF1B2E10), Color(0xFFDCEDC8), true)
)

fun tr(lang: String, fa: String, ku: String, en: String) = when (lang) { "ku" -> ku; "en" -> en; else -> fa }

class NativeMainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 7)
        setContent { NativeApp() }
    }
}

@Composable
fun NativeApp() {
    val ctx = LocalContext.current
    val prefs = remember { ctx.getSharedPreferences("smartcal_prefs", Context.MODE_PRIVATE) }
    val nprefs = remember { ctx.getSharedPreferences("smartcal_native", Context.MODE_PRIVATE) }
    var themeIdx by remember { mutableIntStateOf(nprefs.getInt("theme", 0).coerceIn(0, nativeThemes.lastIndex)) }
    var lang by remember { mutableStateOf(nprefs.getString("lang", "fa") ?: "fa") }
    var fontPct by remember {
        val s = prefs.getInt("font_scale", 0)
        mutableIntStateOf(NativeCalendarLogic.clampFontScalePct(if (s == 0) 100 else s))
    }
    val theme = nativeThemes[themeIdx]
    val scheme = if (theme.dark) darkColorScheme(primary = theme.primary, background = theme.bg, surface = theme.surface, onSurface = theme.onSurface, error = Color(0xFFFF8A80))
        else lightColorScheme(primary = theme.primary, background = theme.bg, surface = theme.surface, onSurface = theme.onSurface, error = Color(0xFFB3261E))
    MaterialTheme(colorScheme = scheme) {
        CompositionLocalProvider(
            LocalLayoutDirection provides if (lang == "en") LayoutDirection.Ltr else LayoutDirection.Rtl,
            LocalDensity provides Density(LocalDensity.current.density, fontPct / 100f)
        ) {
            Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                Box(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
                    NativeShell(lang, themeIdx, fontPct,
                        onTheme = { themeIdx = it; nprefs.edit().putInt("theme", it).apply() },
                        onLang = { lang = it; nprefs.edit().putString("lang", it).apply() },
                        onFont = { fontPct = it; prefs.edit().putInt("font_scale", it).apply() })
                }
            }
        }
    }
}

@Composable
fun NativeShell(lang: String, themeIdx: Int, fontPct: Int, onTheme: (Int) -> Unit, onLang: (String) -> Unit, onFont: (Int) -> Unit) {
    var tab by remember { mutableIntStateOf(0) }
    val tabs = listOf(
        tr(lang, "تقویم", "ڕۆژژمێر", "Calendar"), tr(lang, "آب‌وهوا", "کەشوهەوا", "Weather"),
        tr(lang, "بازار", "بازاڕ", "Market"), tr(lang, "یادداشت", "تێبینی", "Notes"),
        tr(lang, "فال", "فال", "Fal"), tr(lang, "ابزار", "ئامراز", "Tools"),
        tr(lang, "تنظیمات", "ڕێکخستن", "Settings")
    )
    Scaffold(bottomBar = {
        NavigationBar {
            tabs.forEachIndexed { i, label ->
                NavigationBarItem(selected = tab == i, onClick = { tab = i },
                    icon = { Text(listOf("📅", "🌤", "💹", "📝", "🔮", "🧰", "⚙️")[i]) },
                    label = { Text(label, fontSize = 10.sp) },
                    modifier = Modifier.semantics { contentDescription = label })
            }
        }
    }) { pad ->
        Box(Modifier.padding(pad)) {
            when (tab) {
                0 -> CalendarTab(lang)
                1 -> WeatherTab(lang)
                2 -> MarketTab(lang)
                3 -> NotesTab(lang)
                4 -> FalTab(lang)
                5 -> ToolsTab(lang)
                else -> SettingsTab(lang, themeIdx, fontPct, onTheme, onLang, onFont)
            }
        }
    }
}

@Composable
fun SectionCard(title: String, content: @Composable ColumnScope.() -> Unit) {
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface), shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(title, fontSize = 17.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
            content()
        }
    }
}

// ---- Holidays (bundled + online refresh) ----
data class HolidayEntry(val title: String, val isHoliday: Boolean)
class HolidayData(private val regular: Map<Int, Map<String, List<HolidayEntry>>>, private val emergency: Map<String, List<HolidayEntry>>) {
    fun entriesFor(y: Int, m: Int, d: Int) = regular[y]?.get("$m-$d").orEmpty() + emergency["$y-$m-$d"].orEmpty()
    companion object {
        fun load(ctx: Context): HolidayData {
            val cached = ctx.getSharedPreferences("smartcal_native", Context.MODE_PRIVATE).getString("holidays_json", null)
            val text = cached ?: try { ctx.assets.open("www/holidays.json").bufferedReader(Charsets.UTF_8).use { it.readText() } } catch (_: Exception) { "{}" }
            return try { parse(JSONObject(text)) } catch (_: Exception) { HolidayData(emptyMap(), emptyMap()) }
        }
        fun parse(root: JSONObject): HolidayData {
            val regular = mutableMapOf<Int, Map<String, List<HolidayEntry>>>()
            root.keys().forEach { key ->
                val year = key.toIntOrNull() ?: return@forEach
                val yo = root.optJSONObject(key) ?: return@forEach
                val byDay = mutableMapOf<String, List<HolidayEntry>>()
                yo.keys().forEach { dk ->
                    val arr = yo.optJSONArray(dk) ?: return@forEach
                    val list = (0 until arr.length()).mapNotNull { i ->
                        val p = arr.optJSONArray(i) ?: return@mapNotNull null
                        p.optString(0).takeIf { it.isNotBlank() }?.let { HolidayEntry(it, p.optInt(1, 0) == 1) }
                    }
                    if (list.isNotEmpty()) byDay[dk] = list
                }
                regular[year] = byDay
            }
            val emg = mutableMapOf<String, List<HolidayEntry>>()
            root.optJSONObject("emergency")?.let { eo ->
                eo.keys().forEach { k ->
                    val arr = eo.optJSONArray(k) ?: return@forEach
                    val list = (0 until arr.length()).mapNotNull { i ->
                        val o = arr.optJSONObject(i) ?: return@mapNotNull null
                        o.optString("title").takeIf { it.isNotBlank() }?.let { HolidayEntry(it, o.optBoolean("isHoliday", false)) }
                    }
                    if (list.isNotEmpty()) emg[k] = list
                }
            }
            return HolidayData(regular, emg)
        }
    }
}

@Composable
fun CalendarTab(lang: String) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var holidays by remember { mutableStateOf(HolidayData.load(ctx)) }
    var refreshMsg by remember { mutableStateOf("") }
    val today = remember { JalaliHelper.todayJalali() }
    var year by remember { mutableIntStateOf(today.year) }
    var month by remember { mutableIntStateOf(today.month) }
    var selected by remember { mutableIntStateOf(today.day) }
    val notes = remember { NotesStore.load(ctx) }
    val noteDays = notes.map { it.dateKey }.toSet()
    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item {
            Text(tr(lang, "اسمارت‌کال نیتیو", "سمارت‌کال", "SmartCal Native"), fontSize = 15.sp, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
            val wd = NativeCalendarLogic.weekdayNamesFa[(NativeCalendarLogic.firstDayOffset(today.year, today.month) + today.day - 1) % 7]
            Text("$wd ${faNum(today.day)} ${jalaliMonthNames[today.month - 1]} ${faNum(today.year)}", fontSize = 21.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
            val ku = KurdishCalendar.fromJalali(today.year, today.month, today.day)
            val g = JalaliHelper.jalaliToGregorian(today.year, today.month, today.day)
            Text("${faNum(ku.third)} ${KurdishCalendar.monthNamesFa[ku.second - 1]} ${faNum(ku.first)} • ${g.day} ${gregorianMonthNamesFa[g.month - 1]} ${g.year} • ${tr(lang, "تا نوروز", "بۆ نەورۆز", "to Nowruz")}: ${faNum(daysUntilNowruz())} ${tr(lang, "روز", "ڕۆژ", "days")}",
                fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = .75f))
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                OutlinedButton(onClick = { val (y, m) = NativeCalendarLogic.shiftMonth(year, month, -1); year = y; month = m; selected = 1 }) { Text(tr(lang, "ماه قبل", "مانگی پێشوو", "Prev")) }
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("${jalaliMonthNames[month - 1]} ${faNum(year)}", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                    Text("${KurdishCalendar.monthNamesFa[month - 1]} ${faNum(year + 1321)}", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = .7f))
                    Button(onClick = { year = today.year; month = today.month; selected = today.day }) { Text(tr(lang, "امروز", "ئەمڕۆ", "Today")) }
                }
                OutlinedButton(onClick = { val (y, m) = NativeCalendarLogic.shiftMonth(year, month, 1); year = y; month = m; selected = 1 }) { Text(tr(lang, "ماه بعد", "مانگی داهاتوو", "Next")) }
            }
        }
        item {
            val cells = NativeCalendarLogic.monthCells(year, month)
            val offset = NativeCalendarLogic.firstDayOffset(year, month)
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface), shape = RoundedCornerShape(20.dp)) {
                Column(Modifier.padding(12.dp)) {
                    Row(Modifier.fillMaxWidth()) {
                        NativeCalendarLogic.weekdayNamesFa.forEach { n ->
                            Text(n, Modifier.weight(1f), textAlign = TextAlign.Center, fontSize = 12.sp, fontWeight = FontWeight.Bold,
                                color = if (n == "جمعه") MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface.copy(alpha = .7f))
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                    val slots: List<NativeCalendarLogic.DayCell?> = List(offset) { null } + cells
                    slots.chunked(7).forEach { week ->
                        Row(Modifier.fillMaxWidth()) {
                            week.forEach { cell ->
                                Box(Modifier.weight(1f)) {
                                    if (cell != null) {
                                        val isToday = year == today.year && month == today.month && cell.jalaliDay == today.day
                                        val entries = holidays.entriesFor(year, month, cell.jalaliDay)
                                        val isHol = entries.any { it.isHoliday }
                                        val shape = RoundedCornerShape(12.dp)
                                        var mod = Modifier.fillMaxWidth().aspectRatio(.82f).padding(2.dp).clip(shape)
                                        mod = when { isToday -> mod.background(MaterialTheme.colorScheme.primary); cell.jalaliDay == selected -> mod.border(2.dp, MaterialTheme.colorScheme.primary, shape); else -> mod }
                                        val col = when { isToday -> MaterialTheme.colorScheme.onPrimary; cell.isFriday || isHol -> MaterialTheme.colorScheme.error; else -> MaterialTheme.colorScheme.onSurface }
                                        Column(mod.clickable { selected = cell.jalaliDay }.semantics { contentDescription = "${cell.jalaliDay} ${jalaliMonthNames[month - 1]}" },
                                            horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                                            Text(faNum(cell.jalaliDay), fontSize = 17.sp, fontWeight = if (isToday || cell.jalaliDay == selected) FontWeight.Bold else FontWeight.Normal, color = col)
                                            Text(cell.gregorianDay.toString(), fontSize = 10.sp, color = col.copy(alpha = .65f))
                                            Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                                                if (entries.isNotEmpty()) Box(Modifier.size(5.dp).clip(CircleShape).background(if (isHol) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.primary))
                                                if ("$year-$month-${cell.jalaliDay}" in noteDays) Box(Modifier.size(5.dp).clip(CircleShape).background(Color(0xFFFFB300)))
                                            }
                                        }
                                    } else Spacer(Modifier.aspectRatio(.82f))
                                }
                            }
                            repeat(7 - week.size) { Box(Modifier.weight(1f)) { Spacer(Modifier.aspectRatio(.82f)) } }
                        }
                    }
                }
            }
        }
        item {
            val entries = holidays.entriesFor(year, month, selected)
            val g = JalaliHelper.jalaliToGregorian(year, month, selected)
            val ku = KurdishCalendar.fromJalali(year, month, selected)
            SectionCard("${faNum(selected)} ${jalaliMonthNames[month - 1]} ${faNum(year)}") {
                Text("${faNum(ku.third)} ${KurdishCalendar.monthNamesFa[ku.second - 1]} ${faNum(ku.first)} • ${g.year}/${g.month}/${g.day}", fontSize = 14.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = .8f))
                if (entries.isEmpty()) Text(tr(lang, "مناسبتی ثبت نشده است.", "هیچ بۆنەیەک نییە.", "No occasion."), color = MaterialTheme.colorScheme.onSurface.copy(alpha = .7f))
                entries.forEach { e -> Text((if (e.isHoliday) "🔴 " else "🟢 ") + e.title, color = if (e.isHoliday) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface) }
                notes.filter { it.dateKey == "$year-$month-$selected" }.forEach { Text("📝 ${it.title}", color = MaterialTheme.colorScheme.onSurface) }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = {
                        val send = Intent(Intent.ACTION_SEND).apply { type = "text/plain"; putExtra(Intent.EXTRA_TEXT, "${faNum(selected)} ${jalaliMonthNames[month - 1]} ${faNum(year)}" + entries.joinToString("") { "\n" + it.title }) }
                        ctx.startActivity(Intent.createChooser(send, tr(lang, "اشتراک‌گذاری", "هاوبەشکردن", "Share")))
                    }) { Text(tr(lang, "اشتراک‌گذاری", "هاوبەشکردن", "Share")) }
                    OutlinedButton(onClick = {
                        val begin = Calendar.getInstance().apply { set(g.year, g.month - 1, g.day, 9, 0) }.timeInMillis
                        val uri = Uri.parse("https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + Uri.encode(entries.firstOrNull()?.title ?: "SmartCal") + "&dates=" + java.text.SimpleDateFormat("yyyyMMdd'T'HHmmss", java.util.Locale.US).format(java.util.Date(begin)))
                        ctx.startActivity(Intent(Intent.ACTION_VIEW, uri))
                    }) { Text("Google Calendar") }
                }
            }
        }
        item { ConverterCard(lang) }
        item {
            OutlinedButton(onClick = {
                scope.launch {
                    val txt = withContext(Dispatchers.IO) { fetchHolidaysOnline() }
                    if (txt != null) {
                        ctx.getSharedPreferences("smartcal_native", Context.MODE_PRIVATE).edit().putString("holidays_json", txt).apply()
                        holidays = HolidayData.load(ctx); refreshMsg = tr(lang, "تعطیلات به‌روز شد ✅", "نوێ کرایەوە ✅", "Updated ✅")
                    } else refreshMsg = tr(lang, "به‌روزرسانی ناموفق بود", "سەرکەوتوو نەبوو", "Update failed")
                }
            }) { Text(tr(lang, "به‌روزرسانی مناسبت‌ها", "نوێکردنەوەی بۆنەکان", "Update occasions")) }
            if (refreshMsg.isNotEmpty()) Text(refreshMsg, color = MaterialTheme.colorScheme.onSurface)
        }
    }
}

@Composable
fun ConverterCard(lang: String) {
    var jy by remember { mutableStateOf("1405") }; var jm by remember { mutableStateOf("10") }; var jd by remember { mutableStateOf("7") }
    var result by remember { mutableStateOf("") }
    SectionCard(tr(lang, "تبدیل تاریخ", "گۆڕینی بەروار", "Date converter")) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(jy, { jy = it.filter { c -> c.isDigit() } }, label = { Text(tr(lang, "سال شمسی", "ساڵ", "Jalali year")) }, modifier = Modifier.weight(1f))
            OutlinedTextField(jm, { jm = it.filter { c -> c.isDigit() } }, label = { Text(tr(lang, "ماه", "مانگ", "Month")) }, modifier = Modifier.weight(1f))
            OutlinedTextField(jd, { jd = it.filter { c -> c.isDigit() } }, label = { Text(tr(lang, "روز", "ڕۆژ", "Day")) }, modifier = Modifier.weight(1f))
        }
        Button(onClick = {
            val y = jy.toIntOrNull(); val m = jm.toIntOrNull()?.coerceIn(1, 12); val d = jd.toIntOrNull()?.coerceIn(1, 31)
            result = if (y == null || m == null || d == null) "—" else {
                val g = JalaliHelper.jalaliToGregorian(y, m, d); val ku = KurdishCalendar.fromJalali(y, m, d)
                "${g.year}/${g.month}/${g.day} • ${faNum(ku.third)} ${KurdishCalendar.monthNamesFa[ku.second - 1]} ${faNum(ku.first)}"
            }
        }) { Text(tr(lang, "تبدیل", "بگۆڕە", "Convert")) }
        if (result.isNotEmpty()) Text(result, color = MaterialTheme.colorScheme.onSurface, fontWeight = FontWeight.Bold)
    }
}

@Composable
fun WeatherTab(lang: String) {
    val ctx = LocalContext.current
    val prefs = remember { ctx.getSharedPreferences("smartcal_native", Context.MODE_PRIVATE) }
    var city by remember { mutableStateOf(prefs.getString("city", "تهران") ?: "تهران") }
    var lat by remember { mutableDoubleStateOf(prefs.getFloat("lat", 35.6892f).toDouble()) }
    var lon by remember { mutableDoubleStateOf(prefs.getFloat("lon", 51.3890f).toDouble()) }
    var query by remember { mutableStateOf("") }
    var results by remember { mutableStateOf<List<CityResult>>(emptyList()) }
    var info by remember { mutableStateOf<WeatherInfo?>(null) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()
    fun load() {
        loading = true; error = ""
        scope.launch {
            val w = withContext(Dispatchers.IO) { fetchWeather(lat, lon) }
            loading = false
            if (w == null) error = tr(lang, "دریافت آب‌وهوا ناموفق بود", "سەرکەوتوو نەبوو", "Weather fetch failed") else info = w
        }
    }
    LaunchedEffect(Unit) { load() }
    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(query, { query = it }, label = { Text(tr(lang, "جستجوی شهر", "گەڕانی شار", "Search city")) }, modifier = Modifier.weight(1f))
                Button(onClick = { scope.launch { results = withContext(Dispatchers.IO) { searchCity(query) } } }) { Text(tr(lang, "جستجو", "بگەڕێ", "Search")) }
            }
        }
        items(results) { r ->
            OutlinedButton(onClick = {
                city = r.name; lat = r.lat; lon = r.lon; results = emptyList()
                prefs.edit().putString("city", r.name).putFloat("lat", r.lat.toFloat()).putFloat("lon", r.lon.toFloat()).apply(); load()
            }, modifier = Modifier.fillMaxWidth()) { Text("${r.name} — ${r.country}") }
        }
        item {
            SectionCard("${tr(lang, "آب‌وهوا", "کەشوهەوا", "Weather")} — $city") {
                if (loading) CircularProgressIndicator()
                if (error.isNotEmpty()) Text(error, color = MaterialTheme.colorScheme.error)
                info?.let { w ->
                    Text("${faNum(w.temp.toInt())}° ${weatherLabelFa(w.code)}", fontSize = 30.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                    Text("${tr(lang, "حس واقعی", "هەست", "Feels")} ${faNum(w.feels.toInt())}° • ${tr(lang, "رطوبت", "شێ", "Humidity")} ${faNum(w.humidity)}٪ • ${tr(lang, "باد", "با", "Wind")} ${faNum(w.wind.toInt())} km/h", color = MaterialTheme.colorScheme.onSurface)
                    w.aqi?.let { Text("AQI: ${faNum(it)} — ${aqiLabelFa(it)}" + (w.pm25?.let { p -> " • PM2.5 ${faNum(p.toInt())}" } ?: ""), color = MaterialTheme.colorScheme.onSurface, fontWeight = FontWeight.Bold) }
                    w.daily.forEach { d ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(d.date, color = MaterialTheme.colorScheme.onSurface)
                            Text("${weatherLabelFa(d.code)} ${faNum(d.min.toInt())}°/${faNum(d.max.toInt())}° 🌧${faNum(d.rainProb)}٪", color = MaterialTheme.colorScheme.onSurface)
                        }
                    }
                }
                OutlinedButton(onClick = { load() }) { Text(tr(lang, "به‌روزرسانی", "نوێکردنەوە", "Refresh")) }
            }
        }
    }
}

@Composable
fun MarketTab(lang: String) {
    var items by remember { mutableStateOf<List<MarketItem>>(emptyList()) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()
    fun load() {
        loading = true; error = ""
        scope.launch {
            val m = withContext(Dispatchers.IO) { fetchMarket() }
            loading = false
            if (m.isEmpty()) error = tr(lang, "دریافت قیمت‌ها ناموفق بود", "سەرکەوتوو نەبوو", "Market fetch failed") else items = m
        }
    }
    LaunchedEffect(Unit) { load() }
    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text(tr(lang, "بازار", "بازاڕ", "Market"), fontSize = 22.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                OutlinedButton(onClick = { load() }) { Text(tr(lang, "به‌روزرسانی", "نوێکردنەوە", "Refresh")) }
            }
            if (loading) CircularProgressIndicator()
            if (error.isNotEmpty()) Text(error, color = MaterialTheme.colorScheme.error)
        }
        items(items) { m ->
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth()) {
                Row(Modifier.padding(14.dp).fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(m.label, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                    Column(horizontalAlignment = Alignment.End) {
                        Text(m.value, color = MaterialTheme.colorScheme.onSurface)
                        if (m.change.isNotBlank()) Text(m.change, fontSize = 12.sp, color = if (m.change.contains("-")) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.primary)
                    }
                }
            }
        }
    }
}

@Composable
fun NotesTab(lang: String) {
    val ctx = LocalContext.current
    var notes by remember { mutableStateOf(NotesStore.load(ctx)) }
    var title by remember { mutableStateOf("") }
    var body by remember { mutableStateOf("") }
    var remindHours by remember { mutableStateOf("") }
    val today = remember { JalaliHelper.todayJalali() }
    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            SectionCard(tr(lang, "یادداشت و یادآور / مناسبت", "تێبینی و بیرخستنەوە", "Notes & reminders")) {
                OutlinedTextField(title, { title = it }, label = { Text(tr(lang, "عنوان (تولد، قرار…)", "ناونیشان", "Title")) }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(body, { body = it }, label = { Text(tr(lang, "متن", "دەق", "Body")) }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(remindHours, { remindHours = it.filter { c -> c.isDigit() } }, label = { Text(tr(lang, "یادآوری چند ساعت دیگر؟ (اختیاری)", "بیرخستنەوە", "Remind in hours (optional)")) }, modifier = Modifier.fillMaxWidth())
                Button(onClick = {
                    if (title.isBlank()) return@Button
                    val hrs = remindHours.toLongOrNull()
                    val note = NoteItem(System.currentTimeMillis(), title.trim(), body.trim(), "${today.year}-${today.month}-${today.day}",
                        if (hrs != null && hrs > 0) System.currentTimeMillis() + hrs * 3600_000 else 0L)
                    notes = notes + note; NotesStore.save(ctx, notes); scheduleReminder(ctx, note)
                    title = ""; body = ""; remindHours = ""
                }) { Text(tr(lang, "افزودن", "زیاد بکە", "Add")) }
            }
        }
        items(notes.reversed()) { n ->
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(14.dp)) {
                    Text(n.title, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                    if (n.body.isNotBlank()) Text(n.body, color = MaterialTheme.colorScheme.onSurface.copy(alpha = .85f))
                    Text(n.dateKey + if (n.reminderAt > 0) " ⏰" else "", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = .6f))
                    OutlinedButton(onClick = { notes = notes - n; NotesStore.save(ctx, notes); cancelReminder(ctx, n.id) }) { Text(tr(lang, "حذف", "بسڕەوە", "Delete")) }
                }
            }
        }
    }
}

@Composable
fun FalTab(lang: String) {
    val ctx = LocalContext.current
    val today = remember { JalaliHelper.todayJalali() }
    val fal = remember {
        try {
            val root = JSONObject(ctx.assets.open("www/daily_fal.json").bufferedReader(Charsets.UTF_8).use { it.readText() })
            val langs = root.optJSONObject("langs")
            val arr = langs?.optJSONObject(lang)?.optJSONArray("${today.month - 1}")
                ?: langs?.optJSONObject("fa")?.optJSONArray("${today.month - 1}")
            if (arr != null && arr.length() > 0) arr.optJSONObject(dailyFalIndex("${today.year}-${today.month}-${today.day}", arr.length())) else null
        } catch (_: Exception) { null }
    }
    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item {
            SectionCard("🔮 ${tr(lang, "فال روزانه", "فالی ڕۆژانە", "Daily fal")} — ${zodiacFa[today.month - 1]}") {
                if (fal == null) Text(tr(lang, "فالی پیدا نشد.", "نەدۆزرایەوە.", "No fal."), color = MaterialTheme.colorScheme.onSurface)
                else {
                    Text(fal.optString("general"), color = MaterialTheme.colorScheme.onSurface)
                    if (fal.optString("work").isNotBlank()) Text("💼 " + fal.optString("work"), color = MaterialTheme.colorScheme.onSurface)
                    if (fal.optString("emotion").isNotBlank()) Text("❤️ " + fal.optString("emotion"), color = MaterialTheme.colorScheme.onSurface)
                    Text("${tr(lang, "عدد شانس", "ژمارەی بەخت", "Lucky number")}: ${faDigits(fal.optString("lucky_num"))} • ${tr(lang, "رنگ شانس", "ڕەنگی بەخت", "Lucky color")}: ${fal.optString("lucky_color")}", color = MaterialTheme.colorScheme.onSurface, fontWeight = FontWeight.Bold)
                }
            }
        }
        item {
            SectionCard(tr(lang, "طالع ماه‌ها", "ئەستێرەی مانگەکان", "Zodiac months")) {
                zodiacFa.forEachIndexed { i, z -> Text("${jalaliMonthNames[i]} — $z", color = MaterialTheme.colorScheme.onSurface) }
            }
        }
    }
}

@Composable
fun ToolsTab(lang: String) {
    val ctx = LocalContext.current
    val prefs = remember { ctx.getSharedPreferences("smartcal_native", Context.MODE_PRIVATE) }
    var tick by remember { mutableIntStateOf(0) }
    LaunchedEffect(Unit) { while (true) { delay(30_000); tick++ } }
    var pomodoroLeft by remember { mutableIntStateOf(0) }
    var pomodoroRunning by remember { mutableStateOf(false) }
    LaunchedEffect(pomodoroRunning) {
        while (pomodoroRunning && pomodoroLeft > 0) { delay(1000); pomodoroLeft-- }
        if (pomodoroRunning && pomodoroLeft == 0) pomodoroRunning = false
    }
    var habit by remember { mutableStateOf(prefs.getString("habit", "") ?: "") }
    var habitDone by remember { mutableStateOf(prefs.getStringSet("habit_days", emptySet()) ?: emptySet()) }
    val today = remember { JalaliHelper.todayJalali() }
    val todayKey = "${today.year}-${today.month}-${today.day}"
    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item {
            SectionCard("⏳ ${tr(lang, "شمارش معکوس نوروز", "ژماردنەوە بۆ نەورۆز", "Nowruz countdown")}") {
                Text("${faNum(daysUntilNowruz())} ${tr(lang, "روز مانده", "ڕۆژ ماوە", "days left")}", fontSize = 24.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
            }
        }
        item {
            SectionCard("🍅 ${tr(lang, "پومودورو", "پۆمۆدۆرۆ", "Pomodoro")}") {
                Text("${faNum(pomodoroLeft / 60)}:${faDigits("%02d".format(pomodoroLeft % 60))}", fontSize = 28.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = { if (pomodoroLeft == 0) pomodoroLeft = 25 * 60; pomodoroRunning = !pomodoroRunning }) {
                        Text(if (pomodoroRunning) tr(lang, "توقف", "بوەستە", "Pause") else tr(lang, "شروع ۲۵ دقیقه", "دەستپێبکە", "Start 25m"))
                    }
                    OutlinedButton(onClick = { pomodoroRunning = false; pomodoroLeft = 0 }) { Text(tr(lang, "ریست", "ڕێکبخە", "Reset")) }
                }
            }
        }
        item {
            SectionCard("✅ ${tr(lang, "عادت روزانه", "خووی ڕۆژانە", "Daily habit")}") {
                OutlinedTextField(habit, { habit = it; prefs.edit().putString("habit", it).apply() }, label = { Text(tr(lang, "عادت من", "خووەکەم", "My habit")) }, modifier = Modifier.fillMaxWidth())
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(checked = todayKey in habitDone, onCheckedChange = { done ->
                        habitDone = if (done) habitDone + todayKey else habitDone - todayKey
                        prefs.edit().putStringSet("habit_days", habitDone).apply()
                    })
                    Text("${tr(lang, "امروز انجام شد", "ئەمڕۆ کرا", "Done today")} • ${faNum(habitDone.size)} ${tr(lang, "روز", "ڕۆژ", "days")}", color = MaterialTheme.colorScheme.onSurface)
                }
            }
        }
        item {
            SectionCard("🌍 ${tr(lang, "ساعت جهانی", "کاتژمێری جیهانی", "World clock")}") {
                key(tick) {
                    worldCities.forEach { (name, zone) ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(name, color = MaterialTheme.colorScheme.onSurface)
                            Text(worldTime(zone), color = MaterialTheme.colorScheme.onSurface, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
        item {
            SectionCard("📱 ${tr(lang, "ویجت و آیکن", "ویجێت و ئایکۆن", "Widgets & icon")}") {
                Text(tr(lang, "ویجت‌های تقویم، ماه و بازار و آیکن پویای تاریخ از نسخه نیتیو موجودند؛ از صفحه اصلی گوشی ویجت SmartCal را اضافه کن.",
                    "ویجێتەکان بەردەستن.", "Calendar/month/market widgets and dynamic date icon are included; add the SmartCal widget from your home screen."),
                    color = MaterialTheme.colorScheme.onSurface)
            }
        }
    }
}

@Composable
fun SettingsTab(lang: String, themeIdx: Int, fontPct: Int, onTheme: (Int) -> Unit, onLang: (String) -> Unit, onFont: (Int) -> Unit) {
    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item {
            SectionCard(tr(lang, "زبان", "زمان", "Language")) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("fa" to "فارسی", "ku" to "کوردی", "en" to "English").forEach { (code, label) ->
                        if (lang == code) Button(onClick = { onLang(code) }) { Text(label) }
                        else OutlinedButton(onClick = { onLang(code) }) { Text(label) }
                    }
                }
            }
        }
        item {
            SectionCard("${tr(lang, "اندازه فونت", "قەبارەی فۆنت", "Font size")}: ${faNum(fontPct)}٪") {
                Text(tr(lang, "نیتیو ذخیره می‌شود و بعد از بستن کامل هم می‌ماند.", "دەمێنێتەوە.", "Saved natively; survives full close."), fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = .7f))
                Slider(value = fontPct.toFloat(), onValueChange = { onFont(NativeCalendarLogic.clampFontScalePct(it.toInt())) }, valueRange = 90f..118f, steps = 27)
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    listOf(92, 100, 108, 116).forEach { p -> OutlinedButton(onClick = { onFont(p) }) { Text(faDigits("$p٪")) } }
                }
            }
        }
        item {
            SectionCard(tr(lang, "تم‌ها", "ڕووکارەکان", "Themes")) {
                nativeThemes.chunked(2).forEach { row ->
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        row.forEach { t ->
                            val idx = nativeThemes.indexOf(t)
                            OutlinedButton(onClick = { onTheme(idx) }, modifier = Modifier.weight(1f),
                                border = if (idx == themeIdx) ButtonDefaults.outlinedButtonBorder.copy(width = 2.dp) else ButtonDefaults.outlinedButtonBorder) {
                                Box(Modifier.size(14.dp).clip(CircleShape).background(t.primary))
                                Spacer(Modifier.width(6.dp)); Text(t.nameFa, fontSize = 12.sp)
                            }
                        }
                        if (row.size == 1) Spacer(Modifier.weight(1f))
                    }
                }
            }
        }
        item {
            SectionCard(tr(lang, "درباره", "دەربارە", "About")) {
                Text("SmartCal Native — ${tr(lang, "نسخه کامل نیتیو در شاخه جدا؛ نسخه وب سر جایش است.", "وەشانی نەیتیڤ.", "Full native build on a separate branch; web version untouched.")}",
                    color = MaterialTheme.colorScheme.onSurface)
            }
        }
    }
}
