package dev.pocketrelease

import androidx.lifecycle.SavedStateHandle
import dev.pocketrelease.data.loadReleases
import dev.pocketrelease.ui.ReleaseViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class ReleaseViewModelTest {
    private val dispatcher = StandardTestDispatcher()
    private val saved = SavedStateHandle()
    private val origin = "https://notes.example"
    private val releases = loadReleases {
        checkNotNull(javaClass.getResourceAsStream("/releases.json")).bufferedReader().use { it.readText() }
    }

    @Before fun setUp() = Dispatchers.setMain(dispatcher)

    @After fun tearDown() = Dispatchers.resetMain()

    @Test fun selectionSurvivesRecreationUntilBack() {
        val first = ReleaseViewModel(saved, origin) { releases }
        assertTrue(first.state.loading)
        dispatcher.scheduler.runCurrent()
        first.select("v1.1.0")
        first.select("v9.9.9")
        assertSame(releases[1], first.state.selected)
        assertEquals("$origin/?release=v1.1.0", first.state.companion.toString())

        val restored = ReleaseViewModel(saved, origin) { releases }
        dispatcher.scheduler.runCurrent()
        assertSame(releases[1], restored.state.selected)
        restored.showList()
        assertNull(restored.state.companion)
        val reopened = ReleaseViewModel(saved, origin) { releases }
        dispatcher.scheduler.runCurrent()
        assertNull(reopened.state.selected)
    }

    @Test fun missingReleaseCannotRestoreAnOldRoute() {
        val first = ReleaseViewModel(saved, origin) { releases }
        dispatcher.scheduler.runCurrent()
        first.select("v1.1.0")
        val updated = ReleaseViewModel(saved, origin) { releases.take(1) }
        dispatcher.scheduler.runCurrent()
        assertNull(updated.state.selected)
        assertNull(updated.state.companion)
    }

    @Test fun retryLoadsNotesAndMissingHostOnlyDisablesQuestions() {
        var attempts = 0
        val model = ReleaseViewModel(saved, "") {
            if (++attempts == 1) emptyList() else releases
        }
        model.retry()
        dispatcher.scheduler.runCurrent()
        assertFalse(model.state.loading)
        assertTrue(model.state.releases.isEmpty())
        model.retry()
        dispatcher.scheduler.runCurrent()
        model.select("v1.2.0")
        assertEquals(2, attempts)
        assertSame(releases.first(), model.state.selected)
        assertNull(model.state.companion)
    }
}
