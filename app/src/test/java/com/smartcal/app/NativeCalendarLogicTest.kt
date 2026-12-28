package com.smartcal.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class NativeCalendarLogicTest {

    @Test fun persianDigits() {
        assertEquals("۱۴۰۵", NativeCalendarLogic.toFaDigits(1405))
        assertEquals("۷ دی", NativeCalendarLogic.toFaDigits("7 دی"))
    }

    @Test fun dey1405StartsOnSunday() {
        // 1 Dey 1405 = 22 December 2026, a Tuesday in the Gregorian calendar.
        // Saturday-first offset for Tuesday is 3.
        assertEquals(3, NativeCalendarLogic.firstDayOffset(1405, 10))
    }

    @Test fun monthCellsDey1405() {
        val cells = NativeCalendarLogic.monthCells(1405, 10)
        assertEquals(30, cells.size)
        // 7 Dey 1405 = 28 December 2026 (Monday).
        val day7 = cells[6]
        assertEquals(28, day7.gregorianDay)
        assertEquals(12, day7.gregorianMonth)
        assertEquals(2, day7.weekdayIndex) // Monday, Saturday-first
        assertTrue(cells.any { it.isFriday })
    }

    @Test fun shiftMonthRollsYear() {
        assertEquals(Pair(1406, 1), NativeCalendarLogic.shiftMonth(1405, 12, 1))
        assertEquals(Pair(1404, 12), NativeCalendarLogic.shiftMonth(1405, 1, -1))
        assertEquals(Pair(1405, 10), NativeCalendarLogic.shiftMonth(1405, 9, 1))
    }

    @Test fun fontScaleClamp() {
        assertEquals(90, NativeCalendarLogic.clampFontScalePct(50))
        assertEquals(118, NativeCalendarLogic.clampFontScalePct(200))
        assertEquals(100, NativeCalendarLogic.clampFontScalePct(100))
    }
}
