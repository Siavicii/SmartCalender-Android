package com.smartcal.app

import android.content.Context
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.json.JSONObject

/**
 * Native (Kotlin + Jetpack Compose) prototype main screen.
 *
 * Prototype only: it lives next to the existing WebView [MainActivity],
 * which stays the launcher app. This activity gets its own launcher entry
 * ("SmartCal Native") so the two can be compared side by side on a phone.
 *
 * What it proves:
 *  - Persian month grid rendered natively (Saturday-first, RTL, fa digits)
 *  - Today highlighting and month navigation
 *  - Holidays + emergency entries read from the bundled www/holidays.json
 *  - Font-scale setting persisted natively in SharedPreferences
 *    (same "smartcal_prefs"/"font_scale" the WebView bridge already uses),
 *    applied immediately and restored on cold start — no WebView storage.
 */
class NativeMainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(
                colorScheme = darkColorScheme(
                    primary = Color(0xFF7ED6A5),
                    onPrimary = Color(0xFF06281A),
                    background = Color(0xFF101418),
                    surface = Color(0xFF1A2027),
                    onSurface = Color(0xFFE8EEF2),
                    error = Color(0xFFFF8A80)
                )
            ) {
                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                    Surface(
                        modifier = Modifier.fillMaxSize(),
                        color = MaterialTheme.colorScheme.background
                    ) {
                        NativeCalendarScreen()
                    }
                }
            }
        }
    }
}

private data class HolidayEntry(val title: String, val isHoliday: Boolean)

private class HolidayData(
    /** "1405-10-7" style keys are split: regular by year -> "month-day". */
    private val regularByYear: Map<Int, Map<String, List<HolidayEntry>>>,
    /** Emergency entries keyed "year-month-day". */
    private val emergency: Map<String, List<HolidayEntry>>
) {
    fun entriesFor(year: Int, month: Int, day: Int): List<HolidayEntry> {
        val regular = regularByYear[year]?.get("$month-$day").orEmpty()
        val emg = emergency["$year-$month-$day"].orEmpty()
        return regular + emg
    }

    companion object {
        fun load(context: Context): HolidayData {
            return try {
                val text = context.assets.open("www/holidays.json")
                    .bufferedReader(Charsets.UTF_8).use { it.readText() }
                parse(JSONObject(text))
            } catch (_: Exception) {
                HolidayData(emptyMap(), emptyMap())
            }
        }

        private fun parse(root: JSONObject): HolidayData {
            val regular = mutableMapOf<Int, Map<String, List<HolidayEntry>>>()
            val yearKeys = root.keys()
            while (yearKeys.hasNext()) {
                val key = yearKeys.next()
                val year = key.toIntOrNull() ?: continue
                val yearObj = root.optJSONObject(key) ?: continue
                val byDay = mutableMapOf<String, List<HolidayEntry>>()
                val dayKeys = yearObj.keys()
                while (dayKeys.hasNext()) {
                    val dayKey = dayKeys.next()
                    val arr = yearObj.optJSONArray(dayKey) ?: continue
                    val entries = mutableListOf<HolidayEntry>()
                    for (i in 0 until arr.length()) {
                        // Format: [title, isHolidayFlag]
                        val pair = arr.optJSONArray(i) ?: continue
                        val title = pair.optString(0)
                        if (title.isNotBlank()) {
                            entries.add(HolidayEntry(title, pair.optInt(1, 0) == 1))
                        }
                    }
                    if (entries.isNotEmpty()) byDay[dayKey] = entries
                }
                regular[year] = byDay
            }

            val emergency = mutableMapOf<String, List<HolidayEntry>>()
            val emgObj = root.optJSONObject("emergency")
            if (emgObj != null) {
                val keys = emgObj.keys()
                while (keys.hasNext()) {
                    val key = keys.next()
                    val arr = emgObj.optJSONArray(key) ?: continue
                    val entries = mutableListOf<HolidayEntry>()
                    for (i in 0 until arr.length()) {
                        val item = arr.optJSONObject(i) ?: continue
                        val title = item.optString("title")
                        if (title.isNotBlank()) {
                            entries.add(HolidayEntry(title, item.optBoolean("isHoliday", false)))
                        }
                    }
                    if (entries.isNotEmpty()) emergency[key] = entries
                }
            }
            return HolidayData(regular, emergency)
        }
    }
}

@Composable
private fun NativeCalendarScreen() {
    val context = LocalContext.current
    val prefs = remember {
        context.getSharedPreferences("smartcal_prefs", Context.MODE_PRIVATE)
    }
    var fontScalePct by remember {
        val stored = prefs.getInt("font_scale", 0)
        mutableStateOf(
            NativeCalendarLogic.clampFontScalePct(if (stored == 0) 100 else stored)
        )
    }
    val holidays = remember { HolidayData.load(context) }
    val today = remember { JalaliHelper.todayJalali() }

    var shownYear by remember { mutableStateOf(today.year) }
    var shownMonth by remember { mutableStateOf(today.month) }
    var selectedDay by remember { mutableStateOf(today.day) }

    val baseDensity = LocalDensity.current
    CompositionLocalProvider(
        LocalDensity provides Density(baseDensity.density, fontScalePct / 100f)
    ) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 16.dp, vertical = 20.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item {
                Text(
                    text = "اسمارت‌کال نیتیو (نمونه اولیه)",
                    fontSize = 15.sp,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.Bold
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    text = "امروز: ${NativeCalendarLogic.weekdayNamesFa[weekdayIndexOf(today)]} " +
                        "${NativeCalendarLogic.toFaDigits(today.day)} " +
                        "${NativeCalendarLogic.monthNamesFa[today.month - 1]} " +
                        NativeCalendarLogic.toFaDigits(today.year),
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onSurface
                )
            }

            item {
                MonthHeader(
                    year = shownYear,
                    month = shownMonth,
                    onPrev = {
                        val (y, m) = NativeCalendarLogic.shiftMonth(shownYear, shownMonth, -1)
                        shownYear = y; shownMonth = m; selectedDay = 1
                    },
                    onNext = {
                        val (y, m) = NativeCalendarLogic.shiftMonth(shownYear, shownMonth, 1)
                        shownYear = y; shownMonth = m; selectedDay = 1
                    },
                    onToday = {
                        shownYear = today.year; shownMonth = today.month
                        selectedDay = today.day
                    }
                )
            }

            item {
                MonthGrid(
                    year = shownYear,
                    month = shownMonth,
                    today = today,
                    selectedDay = selectedDay,
                    holidays = holidays,
                    onSelect = { selectedDay = it }
                )
            }

            item {
                SelectedDayCard(
                    year = shownYear,
                    month = shownMonth,
                    day = selectedDay,
                    entries = holidays.entriesFor(shownYear, shownMonth, selectedDay)
                )
            }

            item {
                Card(
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surface
                    ),
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Column(Modifier.padding(16.dp)) {
                        Text(
                            text = "اندازه فونت: ${NativeCalendarLogic.toFaDigits(fontScalePct)}٪",
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = "این تنظیم به‌صورت نیتیو ذخیره می‌شود و بعد از بستن کامل برنامه هم می‌ماند.",
                            fontSize = 13.sp,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
                        )
                        Slider(
                            value = fontScalePct.toFloat(),
                            onValueChange = { value ->
                                val pct = NativeCalendarLogic.clampFontScalePct(
                                    value.toInt()
                                )
                                fontScalePct = pct
                                prefs.edit().putInt("font_scale", pct).apply()
                            },
                            valueRange = 90f..118f,
                            steps = 27
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            listOf(92, 100, 108, 116).forEach { preset ->
                                OutlinedButton(onClick = {
                                    fontScalePct = preset
                                    prefs.edit().putInt("font_scale", preset).apply()
                                }) {
                                    Text(NativeCalendarLogic.toFaDigits("$preset٪"))
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

private fun weekdayIndexOf(date: JalaliHelper.JalaliDate): Int {
    val offset = NativeCalendarLogic.firstDayOffset(date.year, date.month)
    return (offset + date.day - 1) % 7
}

@Composable
private fun MonthHeader(
    year: Int,
    month: Int,
    onPrev: () -> Unit,
    onNext: () -> Unit,
    onToday: () -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        // In RTL the first item sits on the right: "previous month" belongs there.
        OutlinedButton(onClick = onPrev) { Text("ماه قبل") }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = "${NativeCalendarLogic.monthNamesFa[month - 1]} " +
                    NativeCalendarLogic.toFaDigits(year),
                fontSize = 22.sp,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onSurface
            )
            Button(onClick = onToday) { Text("امروز") }
        }
        OutlinedButton(onClick = onNext) { Text("ماه بعد") }
    }
}

@Composable
private fun MonthGrid(
    year: Int,
    month: Int,
    today: JalaliHelper.JalaliDate,
    selectedDay: Int,
    holidays: HolidayData,
    onSelect: (Int) -> Unit
) {
    val cells = remember(year, month) { NativeCalendarLogic.monthCells(year, month) }
    val offset = remember(year, month) { NativeCalendarLogic.firstDayOffset(year, month) }

    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = RoundedCornerShape(20.dp)
    ) {
        Column(Modifier.padding(12.dp)) {
            Row(Modifier.fillMaxWidth()) {
                NativeCalendarLogic.weekdayNamesFa.forEach { name ->
                    Text(
                        text = name,
                        modifier = Modifier.weight(1f),
                        textAlign = TextAlign.Center,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (name == "جمعه") {
                            MaterialTheme.colorScheme.error
                        } else {
                            MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
                        }
                    )
                }
            }
            Spacer(Modifier.height(8.dp))

            val slots: List<NativeCalendarLogic.DayCell?> =
                List(offset) { null } + cells
            slots.chunked(7).forEach { week ->
                Row(Modifier.fillMaxWidth()) {
                    week.forEach { cell ->
                        Box(Modifier.weight(1f)) {
                            if (cell != null) {
                                DayCellView(
                                    cell = cell,
                                    isToday = year == today.year &&
                                        month == today.month &&
                                        cell.jalaliDay == today.day,
                                    isSelected = cell.jalaliDay == selectedDay,
                                    isHoliday = holidays
                                        .entriesFor(year, month, cell.jalaliDay)
                                        .any { it.isHoliday },
                                    hasEvent = holidays
                                        .entriesFor(year, month, cell.jalaliDay)
                                        .isNotEmpty(),
                                    onClick = { onSelect(cell.jalaliDay) }
                                )
                            } else {
                                Spacer(Modifier.aspectRatio(0.82f))
                            }
                        }
                    }
                    repeat(7 - week.size) {
                        Box(Modifier.weight(1f)) {
                            Spacer(Modifier.aspectRatio(0.82f))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun DayCellView(
    cell: NativeCalendarLogic.DayCell,
    isToday: Boolean,
    isSelected: Boolean,
    isHoliday: Boolean,
    hasEvent: Boolean,
    onClick: () -> Unit
) {
    val primary = MaterialTheme.colorScheme.primary
    val error = MaterialTheme.colorScheme.error
    val onSurface = MaterialTheme.colorScheme.onSurface
    val shape = RoundedCornerShape(12.dp)

    var modifier = Modifier
        .fillMaxWidth()
        .aspectRatio(0.82f)
        .padding(2.dp)
        .clip(shape)
    modifier = when {
        isToday -> modifier.background(primary)
        isSelected -> modifier.border(2.dp, primary, shape)
        else -> modifier
    }
    modifier = modifier.clickable(onClick = onClick)

    val dayColor = when {
        isToday -> MaterialTheme.colorScheme.onPrimary
        cell.isFriday || isHoliday -> error
        else -> onSurface
    }

    Column(
        modifier = modifier,
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Text(
            text = NativeCalendarLogic.toFaDigits(cell.jalaliDay),
            fontSize = 17.sp,
            fontWeight = if (isToday || isSelected) FontWeight.Bold else FontWeight.Normal,
            color = dayColor
        )
        Text(
            text = cell.gregorianDay.toString(),
            fontSize = 10.sp,
            color = dayColor.copy(alpha = 0.65f)
        )
        Box(
            Modifier
                .padding(top = 2.dp)
                .height(5.dp)
        ) {
            if (hasEvent) {
                Box(
                    Modifier
                        .height(5.dp)
                        .aspectRatio(1f)
                        .clip(CircleShape)
                        .background(if (isToday) MaterialTheme.colorScheme.onPrimary else primary)
                )
            }
        }
    }
}

@Composable
private fun SelectedDayCard(
    year: Int,
    month: Int,
    day: Int,
    entries: List<HolidayEntry>
) {
    val gregorian = remember(year, month, day) {
        JalaliHelper.jalaliToGregorian(year, month, day)
    }
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(Modifier.padding(16.dp)) {
            Text(
                text = "${NativeCalendarLogic.toFaDigits(day)} " +
                    "${NativeCalendarLogic.monthNamesFa[month - 1]} " +
                    "${NativeCalendarLogic.toFaDigits(year)}" +
                    "  •  ${gregorian.year}/${gregorian.month}/${gregorian.day}",
                fontSize = 17.sp,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(Modifier.height(6.dp))
            if (entries.isEmpty()) {
                Text(
                    text = "مناسبتی برای این روز ثبت نشده است.",
                    fontSize = 14.sp,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
                )
            } else {
                entries.forEach { entry ->
                    Text(
                        text = (if (entry.isHoliday) "🔴 " else "🟢 ") + entry.title,
                        fontSize = 14.sp,
                        color = if (entry.isHoliday) {
                            MaterialTheme.colorScheme.error
                        } else {
                            MaterialTheme.colorScheme.onSurface
                        },
                        modifier = Modifier.padding(vertical = 2.dp)
                    )
                }
            }
        }
    }
}
