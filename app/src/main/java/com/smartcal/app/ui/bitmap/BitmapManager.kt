package com.smartcal.app.ui.bitmap

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import android.util.LruCache
import com.smartcal.app.utils.AppLogger
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class BitmapManager @Inject constructor() {
    
    // Cache for day number bitmaps (max 31 days * 2 for different themes)
    private val bitmapCache = LruCache<String, Bitmap>(64)
    
    /**
     * Get or create a bitmap for a day number with caching
     */
    fun getDayNumberBitmap(dayText: String, forceRecreate: Boolean = false): Bitmap {
        val cacheKey = "day_$dayText"
        
        if (!forceRecreate) {
            bitmapCache.get(cacheKey)?.let { 
                AppLogger.d("BitmapManager", "Using cached bitmap for $dayText")
                return it.copy(Bitmap.Config.ARGB_8888, true)
            }
        }
        
        return createDayNumberBitmap(dayText).also { bitmap ->
            bitmapCache.put(cacheKey, bitmap)
            AppLogger.d("BitmapManager", "Created and cached bitmap for $dayText")
        }
    }
    
    /**
     * Create a bitmap for a day number (private implementation)
     */
    private fun createDayNumberBitmap(dayText: String): Bitmap {
        val size = 192
        val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        
        // Background
        val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            style = Paint.Style.FILL
        }
        canvas.drawRect(0f, 0f, size.toFloat(), size.toFloat(), bgPaint)
        
        // Text
        val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#1E293B")
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            textSize = size * 0.5f
        }
        
        val textBounds = Rect()
        textPaint.getTextBounds(dayText, 0, dayText.length, textBounds)
        val x = size / 2f
        val y = (size / 2f) - textBounds.exactCenterY()
        
        canvas.drawText(dayText, x, y, textPaint)
        
        return bitmap
    }
    
    /**
     * Recycle a bitmap safely
     */
    fun recycleBitmap(bitmap: Bitmap?) {
        try {
            if (bitmap != null && !bitmap.isRecycled) {
                bitmap.recycle()
                AppLogger.d("BitmapManager", "Bitmap recycled")
            }
        } catch (e: Exception) {
            AppLogger.logError(e, "BitmapManager.recycleBitmap")
        }
    }
    
    /**
     * Clear all cached bitmaps
     */
    fun clearCache() {
        try {
            bitmapCache.evictAll()
            AppLogger.d("BitmapManager", "Bitmap cache cleared")
        } catch (e: Exception) {
            AppLogger.logError(e, "BitmapManager.clearCache")
        }
    }
    
    /**
     * Get cache statistics
     */
    fun getCacheStats(): String {
        return "Bitmap Cache - Size: ${bitmapCache.size()}, Max: ${bitmapCache.maxSize()}, " +
               "Hits: ${bitmapCache.hitCount()}, Misses: ${bitmapCache.missCount()}"
    }
}
