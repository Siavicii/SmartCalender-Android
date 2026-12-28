package com.smartcal.app

import java.util.Calendar

/**
 * Pure calendar logic for the native (Compose) prototype.
 *
 * Kept free of Android/Compose types so it can be unit-tested on the JVM
 * (see NativeCalendarLogicTest). Date conversion itself is delegated to the
 * existing [JalaliHelper], which the WebView shell and widgets already use.
 */
object NativeCalendarLogic {

    val monthNamesFa = listOf(
        "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
        "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
    )

    /** Week starts on Saturday in the Persian calendar. */
    val weekdayNamesFa = listOf("شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه")

    data class DayCell(
        val jalaliDay: Int,
        val gregorianDay: Int,
        val gregorianMonth: Int,
        /** 0 = Saturday … 6 = Friday. */
        val weekdayIndex: Int,
        val isFriday: Boolean
    )

    /** Converts Latin digits in [value] to Persian digits; other chars pass through. */
    fun toFaDigits(value: Any): String {
        val fa = charArrayOf('۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹')
        return value.toString().map { c -> if (c in '0'..'9') fa[c - '0'] else c }.joinToString("")
    }

    /**
     * Column index (0 = Saturday) of the first day of the given Jalali month,
     * i.e. how many blank cells precede day 1 in a Saturday-first grid.
     */
    fun firstDayOffset(jalaliYear: Int, jalaliMonth: Int): Int {
        val g = JalaliHelper.jalaliToGregorian(jalaliYear, jalaliMonth, 1)
        val cal = Calendar.getInstance().apply {
            clear()
            set(g.year, g.month - 1, g.day, 12, 0, 0)
        }
        // Calendar: Sunday=1 … Saturday=7. Saturday-first offset: Sat=0, Sun=1, …, Fri=6.
        return cal.get(Calendar.DAY_OF_WEEK) % 7
    }

    /** All day cells of a Jalali month, in order. */
    fun monthCells(jalaliYear: Int, jalaliMonth: Int): List<DayCell> {
        val length = JalaliHelper.jalaliMonthLength(jalaliYear, jalaliMonth)
        val offset = firstDayOffset(jalaliYear, jalaliMonth)
        return (1..length).map { day ->
            val g = JalaliHelper.jalaliToGregorian(jalaliYear, jalaliMonth, day)
            val weekday = (offset + day - 1) % 7
            DayCell(
                jalaliDay = day,
                gregorianDay = g.day,
                gregorianMonth = g.month,
                weekdayIndex = weekday,
                isFriday = weekday == 6
            )
        }
    }

    /** Previous/next month as (year, month), rolling the year at the edges. */
    fun shiftMonth(jalaliYear: Int, jalaliMonth: Int, delta: Int): Pair<Int, Int> {
        val total = (jalaliYear * 12 + (jalaliMonth - 1)) + delta
        return Pair(total / 12, total % 12 + 1)
    }

    /** Font scale is stored as a percent in the same range the WebView UI uses. */
    fun clampFontScalePct(pct: Int): Int = pct.coerceIn(90, 118)
}
