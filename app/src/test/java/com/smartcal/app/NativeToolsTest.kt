package com.smartcal.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class NativeToolsTest {

    @Test
    fun kurdishYearIsJalaliPlus1321() {
        assertEquals(Triple(2726, 1, 1), KurdishCalendar.fromJalali(1405, 1, 1))
        assertEquals(Triple(2725, 12, 29), KurdishCalendar.fromJalali(1404, 12, 29))
        assertEquals(Triple(2726, 10, 7), KurdishCalendar.fromJalali(1405, 10, 7))
    }

    @Test
    fun kurdishMonthNamesCoverTwelveMonths() {
        assertEquals(12, KurdishCalendar.monthNamesFa.size)
        assertEquals(12, KurdishCalendar.monthNamesKu.size)
        assertEquals("خاکەلێوە", KurdishCalendar.monthNamesFa[0])
        assertEquals("ڕەشەمێ", KurdishCalendar.monthNamesFa[11])
        assertEquals(12, jalaliMonthNames.size)
        assertEquals(12, gregorianMonthNamesFa.size)
        assertEquals(12, zodiacFa.size)
    }

    @Test
    fun faDigitsConvertsAsciiAndArabicIndic() {
        assertEquals("۱۴۰۵", faDigits("1405"))
        assertEquals("۰۱۲۳۴۵۶۷۸۹", faDigits("0123456789"))
        assertEquals("۱۲۳", faDigits("١٢٣"))
        assertEquals("سال ۱۴۰۵", faDigits("سال 1405"))
        assertEquals("", faDigits(""))
        // Idempotent: already-Persian digits pass through.
        assertEquals("۱۴۰۵", faDigits("۱۴۰۵"))
    }

    @Test
    fun faNumGroupsThousandsWithPersianDigits() {
        assertEquals("۰", faNum(0))
        assertEquals("۹۹۹", faNum(999))
        assertEquals("۱٬۰۰۰", faNum(1000))
        assertEquals("۱۲٬۵۰۰", faNum(12500))
        assertEquals("۳٬۰۰۰٬۰۰۰", faNum(3_000_000L))
        assertEquals("-۱٬۲۳۴", faNum(-1234))
        assertEquals("۱٬۲۳۴٫۵", faNum(1234.5))
        assertEquals("۴۲", faNum(42.0))
    }

    @Test
    fun dailyFalIndexIsDeterministicAndInRange() {
        val first = dailyFalIndex("1405-10-07", 50)
        repeat(5) { assertEquals(first, dailyFalIndex("1405-10-07", 50)) }
        assertTrue(first in 0 until 50)
        for (day in 1..28) {
            val idx = dailyFalIndex("1405-10-%02d".format(day), 12)
            assertTrue("day $day -> $idx", idx in 0 until 12)
        }
        assertEquals(0, dailyFalIndex("1405-10-07", 1))
        assertEquals(0, dailyFalIndex("1405-10-07", 0))
    }

    @Test
    fun daysUntilNowruzWithinOneYear() {
        val days = daysUntilNowruz()
        assertTrue("daysUntilNowruz=$days", days in 0..365)
    }

    @Test
    fun worldCitiesAndTimeFormat() {
        assertEquals(12, worldCities.size)
        assertEquals("تهران" to "Asia/Tehran", worldCities.first())
        val tehran = worldTime("Asia/Tehran")
        assertTrue(tehran, tehran.matches(Regex("[۰-۹]{2}:[۰-۹]{2}")))
    }
}
