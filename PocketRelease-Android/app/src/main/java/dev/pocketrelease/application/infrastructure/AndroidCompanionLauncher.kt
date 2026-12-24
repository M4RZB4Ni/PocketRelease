package dev.pocketrelease.application.infrastructure

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import androidx.browser.customtabs.CustomTabsClient
import androidx.browser.customtabs.CustomTabsIntent
import dev.pocketrelease.application.navigation.CompanionRoute
import dev.pocketrelease.domain.companion.CompanionLauncher
import dev.pocketrelease.domain.companion.LaunchMode
import dev.pocketrelease.domain.model.ReleaseId

private const val CHROME = "com.android.chrome"

internal class AndroidCompanionLauncher(
    private val activity: Activity,
    private val route: CompanionRoute,
) : CompanionLauncher {
    override fun launch(id: ReleaseId, mode: LaunchMode): Boolean {
        val uri = Uri.parse(route.urlFor(id).toASCIIString())
        return try {
            when (mode) {
                LaunchMode.FULL_BROWSER -> openBrowser(uri)
                LaunchMode.DEFAULT -> openTab(uri)
            }
        } catch (_: ActivityNotFoundException) {
            false
        } catch (_: SecurityException) {
            false
        }
    }

    private fun openBrowser(uri: Uri): Boolean {
        val view = Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE)
        val chrome = Intent(view).setPackage(CHROME)
        val browser = if (chrome.resolveActivity(activity.packageManager) != null) chrome else view
        activity.startActivity(CustomTabsIntent.setAlwaysUseBrowserUI(browser))
        return true
    }

    private fun openTab(uri: Uri): Boolean {
        val provider = CustomTabsClient.getPackageName(activity, listOf(CHROME), true)
            ?: CustomTabsClient.getPackageName(activity, null)
            ?: return false
        val tab = CustomTabsIntent.Builder().setShowTitle(true).build()
        tab.intent.setPackage(provider)
        tab.launchUrl(activity, uri)
        return true
    }
}
