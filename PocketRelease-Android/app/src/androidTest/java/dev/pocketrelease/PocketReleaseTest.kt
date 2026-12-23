package dev.pocketrelease

import android.app.Activity
import android.app.Instrumentation.ActivityResult
import android.content.Intent
import androidx.browser.customtabs.CustomTabsClient
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.espresso.intent.Intents
import androidx.test.espresso.intent.matcher.IntentMatchers.hasAction
import androidx.test.espresso.intent.matcher.IntentMatchers.hasData
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class PocketReleaseTest {
    @get:Rule val ui = createAndroidComposeRule<MainActivity>()

    private fun waitForText(text: String) {
        ui.waitUntil(timeoutMillis = 5_000) {
            ui.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty()
        }
    }

    private fun selectMiddleRelease() {
        waitForText("Find a trail faster")
        ui.onNodeWithText("Find a trail faster").performScrollTo().performClick()
        ui.onNodeWithText("What changed").performScrollTo().assertIsDisplayed()
    }

    @Test fun selectionSurvivesRecreationAndSystemBackReturnsToList() {
        selectMiddleRelease()
        ui.activityRule.scenario.recreate()
        waitForText("What changed")
        ui.onNodeWithText("Pin up to five", substring = true).performScrollTo().assertIsDisplayed()
        ui.runOnUiThread { ui.activity.onBackPressedDispatcher.onBackPressed() }
        ui.onNodeWithText("Releases").performScrollTo().assertIsDisplayed()
    }

    @Test fun unconfiguredBuildCannotSendVisitorToAnExampleHost() {
        assumeTrue(BuildConfig.COMPANION_ORIGIN.isEmpty())
        selectMiddleRelease()
        ui.onNodeWithText("Ask about this release").performScrollTo().assertIsNotEnabled()
    }

    // The intents are intercepted. No external activity or wallet approval is required.
    @Test fun fullBrowserReceivesOnlyTheSelectedReleaseAndCancellationKeepsIt() {
        assumeTrue(BuildConfig.COMPANION_ORIGIN.isNotEmpty())
        assertHandoff("Open in full browser")
    }

    @Test fun primaryActionOpensTheConfiguredReleaseInACustomTab() {
        assumeTrue(BuildConfig.COMPANION_ORIGIN.isNotEmpty())
        assumeTrue(CustomTabsClient.getPackageName(ui.activity, listOf("com.android.chrome")) != null)
        assertHandoff("Ask about this release", customTab = true)
    }

    private fun assertHandoff(label: String, customTab: Boolean = false) {
        Intents.init()
        try {
            Intents.intending(hasAction(Intent.ACTION_VIEW))
                .respondWith(ActivityResult(Activity.RESULT_CANCELED, null))
            selectMiddleRelease()
            ui.onNodeWithText(label).performScrollTo().performClick()
            val expected = BuildConfig.COMPANION_ORIGIN.trimEnd('/') + "/?release=v1.1.0"
            Intents.intended(hasData(expected))
            if (customTab) {
                val launch = Intents.getIntents().single { it.dataString == expected }
                assertTrue(launch.hasExtra(CustomTabsIntent.EXTRA_SESSION))
            }
            ui.onNodeWithText("Find a trail faster").performScrollTo().assertIsDisplayed()
            ui.onNodeWithText("What changed").assertExists()
        } finally {
            Intents.release()
        }
    }
}
