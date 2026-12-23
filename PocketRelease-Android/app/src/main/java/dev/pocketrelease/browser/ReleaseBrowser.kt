package dev.pocketrelease.browser

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import androidx.browser.customtabs.CustomTabsClient
import androidx.browser.customtabs.CustomTabsIntent
import java.net.URI

private const val CHROME = "com.android.chrome"

internal enum class BrowserMode { CUSTOM_TAB, FULL_BROWSER }

// Handing off a URL says nothing about wallet approval or the answer.
internal fun Activity.openCompanion(url: URI, mode: BrowserMode): Boolean {
    val uri = Uri.parse(url.toASCIIString())
    return try {
        when (mode) {
            BrowserMode.CUSTOM_TAB -> {
                val provider = CustomTabsClient.getPackageName(this, listOf(CHROME), true)
                    ?: CustomTabsClient.getPackageName(this, null)
                    ?: return false
                val tab = CustomTabsIntent.Builder().setShowTitle(true).build()
                tab.intent.setPackage(provider)
                tab.launchUrl(this, uri)
            }
            BrowserMode.FULL_BROWSER -> {
                val view = Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE)
                val chrome = Intent(view).setPackage(CHROME)
                val browser = if (chrome.resolveActivity(packageManager) != null) chrome else view
                startActivity(CustomTabsIntent.setAlwaysUseBrowserUI(browser))
            }
        }
        true
    } catch (_: ActivityNotFoundException) {
        false
    } catch (_: SecurityException) {
        false
    }
}
