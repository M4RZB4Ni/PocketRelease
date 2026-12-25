package dev.pocketrelease

import android.app.Activity
import android.app.Instrumentation.ActivityResult
import android.content.Intent
import androidx.browser.customtabs.CustomTabsClient
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.hasScrollToIndexAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.test.espresso.intent.Intents
import androidx.test.espresso.intent.matcher.IntentMatchers.hasAction
import androidx.test.espresso.intent.matcher.IntentMatchers.hasData
import androidx.test.ext.junit.runners.AndroidJUnit4
import dev.pocketrelease.application.MainActivity
import dev.pocketrelease.application.navigation.CompanionRoute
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

    private fun scrollToListItem(text: String) {
        // Asset loading happens on an IO dispatcher, outside Compose's test clock.
        ui.waitUntil(timeoutMillis = 5_000) {
            ui.onAllNodes(hasScrollToIndexAction()).fetchSemanticsNodes().isNotEmpty()
        }
        ui.onNode(hasScrollToIndexAction()).performScrollToNode(hasText(text))
    }

    private fun selectIntegrationRelease() {
        scrollToListItem("Ask about a release")
        ui.onNodeWithText("Ask about a release").performClick()
        ui.onNodeWithText("What changed").performScrollTo().assertIsDisplayed()
    }

    @Test fun selectionSurvivesRecreationAndSystemBackReturnsToList() {
        waitForText("Android and web milestones")
        ui.onNodeWithText("PocketRelease").assertIsDisplayed()
        selectIntegrationRelease()
        ui.activityRule.scenario.recreate()
        waitForText("What changed")
        ui.onNodeWithText("read_release_notes", substring = true).performScrollTo().assertIsDisplayed()
        ui.runOnUiThread { ui.activity.onBackPressedDispatcher.onBackPressed() }
        scrollToListItem("Releases")
        ui.onNodeWithText("Releases").assertIsDisplayed()
    }

    @Test fun unconfiguredBuildCannotSendVisitorToAnExampleHost() {
        assumeTrue(CompanionRoute.from(BuildConfig.COMPANION_ORIGIN) == null)
        selectIntegrationRelease()
        ui.onNodeWithText("Ask about this release").performScrollTo().assertIsNotEnabled()
    }

    // The intents are intercepted. No external activity or wallet approval is required.
    @Test fun fullBrowserReceivesOnlyTheSelectedReleaseAndCancellationKeepsIt() {
        assumeTrue(CompanionRoute.from(BuildConfig.COMPANION_ORIGIN) != null)
        assertHandoff("Open in full browser")
    }

    @Test fun primaryActionOpensTheConfiguredReleaseInACustomTab() {
        assumeTrue(CompanionRoute.from(BuildConfig.COMPANION_ORIGIN) != null)
        assumeTrue(CustomTabsClient.getPackageName(ui.activity, listOf("com.android.chrome")) != null)
        assertHandoff("Ask about this release", customTab = true)
    }

    private fun assertHandoff(label: String, customTab: Boolean = false) {
        Intents.init()
        try {
            Intents.intending(hasAction(Intent.ACTION_VIEW))
                .respondWith(ActivityResult(Activity.RESULT_CANCELED, null))
            selectIntegrationRelease()
            ui.onNodeWithText(label).performScrollTo().performClick()
            val expected = BuildConfig.COMPANION_ORIGIN.trimEnd('/') + "/?release=v1.1.0"
            Intents.intended(hasData(expected))
            if (customTab) {
                val launch = Intents.getIntents().single { it.dataString == expected }
                assertTrue(launch.hasExtra(CustomTabsIntent.EXTRA_SESSION))
            }
            ui.onNodeWithText("Ask about a release").performScrollTo().assertIsDisplayed()
            ui.onNodeWithText("What changed").assertExists()
        } finally {
            Intents.release()
        }
    }
}
