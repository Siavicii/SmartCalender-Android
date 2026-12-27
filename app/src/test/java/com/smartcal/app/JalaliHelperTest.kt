package com.smartcal.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class JalaliHelperTest {
    @Test fun nowruz1405() {
        val j = JalaliHelper.gregorianToJalali(2026, 3, 21)
        assertEquals(1405, j.year); assertEquals(1, j.month); assertEquals(1, j.day)
    }
    @Test fun roundTrip() {
        val g = JalaliHelper.jalaliToGregorian(1405, 10, 4)
        assertEquals(2026, g.year); assertEquals(12, g.month); assertEquals(25, g.day)
    }
    @Test fun leapYears() {
        assertTrue(JalaliHelper.isJalaliLeap(1403))
        assertFalse(JalaliHelper.isJalaliLeap(1404))
        assertEquals(30, JalaliHelper.jalaliMonthLength(1403, 12))
        assertEquals(29, JalaliHelper.jalaliMonthLength(1404, 12))
    }
}
