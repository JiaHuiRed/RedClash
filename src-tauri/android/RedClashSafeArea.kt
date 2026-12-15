// The Android build hook puts this file in the generated app's package.
package __REDCLASH_ANDROID_PACKAGE__

import android.view.View
import androidx.activity.ComponentActivity
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

internal fun ComponentActivity.applyRedClashSafeArea() {
    val content = findViewById<View>(android.R.id.content) ?: return
    val safeTypes = WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()

    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
        val safe = insets.getInsets(safeTypes)
        view.setPadding(safe.left, safe.top, safe.right, safe.bottom)

        // The WebView already lives inside this padding. Forward IME and other
        // insets, but do not ask the WebView to reserve the system bars twice.
        WindowInsetsCompat.Builder(insets)
            .setInsets(safeTypes, Insets.NONE)
            .setInsetsIgnoringVisibility(safeTypes, Insets.NONE)
            .setDisplayCutout(null)
            .build()
    }
    ViewCompat.requestApplyInsets(content)
}
