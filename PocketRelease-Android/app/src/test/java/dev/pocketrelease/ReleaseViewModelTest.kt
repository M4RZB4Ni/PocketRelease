package dev.pocketrelease

import androidx.lifecycle.SavedStateHandle
import dev.pocketrelease.application.navigation.launchSelected
import dev.pocketrelease.domain.companion.CompanionLauncher
import dev.pocketrelease.domain.companion.LaunchMode
import dev.pocketrelease.domain.model.Release
import dev.pocketrelease.domain.model.ReleaseCatalog
import dev.pocketrelease.domain.model.ReleaseId
import dev.pocketrelease.domain.repository.ReleaseLoadResult.Failure
import dev.pocketrelease.domain.repository.ReleaseLoadResult.Success
import dev.pocketrelease.domain.repository.ReleaseRepository
import dev.pocketrelease.presentation.release.ReleaseUiState
import dev.pocketrelease.presentation.release.ReleaseViewModel
import java.time.LocalDate
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class ReleaseViewModelTest {
    private val first = release("v2.0.0")
    private val second = release("v1.0.0")
    private val repository = ReleaseRepository { Success(ReleaseCatalog(listOf(first, second))) }
    private val saved = SavedStateHandle()
    private val unexpectedLaunch = CompanionLauncher { _, _ -> error("Unexpected launch") }

    private fun release(id: String) =
        Release(checkNotNull(ReleaseId.parse(id)), LocalDate.of(2026, 1, 1), "Title", listOf("One"))

    @Before fun setUp() = Dispatchers.setMain(StandardTestDispatcher())
    @After fun tearDown() = Dispatchers.resetMain()

    @Test fun failuresKeepTheirCauseAndCannotTriggerNavigation() = runTest {
        for (failure in listOf(Failure.SourceUnavailable, Failure.MalformedData, Failure.InvalidCatalog)) {
            val model = ReleaseViewModel(ReleaseRepository { failure }, saved)
            assertSame(ReleaseUiState.Loading, model.state.value)
            model.select(first.id)
            launchSelected(model, unexpectedLaunch, LaunchMode.DEFAULT)
            runCurrent()
            model.showList()
            launchSelected(model, unexpectedLaunch, LaunchMode.DEFAULT)
            assertEquals(ReleaseUiState.Unavailable(failure), model.state.value)
        }
    }

    @Test fun retryRestoresSelectionAndIgnoresRepeatedRequests() = runTest {
        saved["selection"] = second.id.value
        var attempts = 0
        val intermittent = ReleaseRepository {
            if (++attempts == 1) Failure.SourceUnavailable else repository.load()
        }
        val model = ReleaseViewModel(intermittent, saved)
        model.retry()
        runCurrent()
        assertEquals(ReleaseUiState.Unavailable(Failure.SourceUnavailable), model.state.value)
        model.retry()
        model.retry()
        assertSame(ReleaseUiState.Loading, model.state.value)
        runCurrent()
        assertSame(second, model.detail.release)
        model.retry()
        runCurrent()
        assertEquals(2, attempts)
    }

    @Test fun onlyKnownSelectionsSurviveRecreationAndBackClearsTheId() = runTest {
        val model = ReleaseViewModel(repository, saved)
        runCurrent()
        val unknown = checkNotNull(ReleaseId.parse("v9.9.9"))
        model.select(unknown)
        assertEquals(ReleaseUiState.Overview(listOf(first, second)), model.state.value)
        launchSelected(model, unexpectedLaunch, LaunchMode.DEFAULT)
        model.select(second.id)
        model.select(unknown)
        assertEquals(second.id.value, saved.get<String>("selection"))
        val restored = ReleaseViewModel(repository, saved)
        runCurrent()
        assertSame(second, restored.detail.release)
        restored.showList()
        assertTrue(saved.keys().isEmpty())
        assertTrue(restored.state.value is ReleaseUiState.Overview)
    }

    @Test fun removedOrMalformedIdsAreDiscardedOnRestore() = runTest {
        val reduced = ReleaseRepository { Success(ReleaseCatalog(listOf(first))) }
        for (id in listOf(second.id.value, "v1.0.0&x=y")) {
            saved["selection"] = id
            val restored = ReleaseViewModel(reduced, saved)
            runCurrent()
            assertEquals(ReleaseUiState.Overview(listOf(first)), restored.state.value)
            assertTrue(saved.keys().isEmpty())
        }
    }

    @Test fun launchUsesTheSelectionAndFailureClearsOnRetryOrBack() = runTest {
        val model = ReleaseViewModel(repository, saved)
        runCurrent()
        model.select(second.id)
        for (mode in LaunchMode.entries) {
            val failed = CompanionLauncher { id, actual ->
                assertEquals(mode, actual)
                assertEquals(second.id, id)
                false
            }
            launchSelected(model, failed, mode)
            assertEquals(mode, model.detail.failedLaunch)
            launchSelected(model, CompanionLauncher { _, _ -> true }, mode)
            assertNull(model.detail.failedLaunch)
        }
        model.onLaunchResult(second.id, LaunchMode.DEFAULT, false)
        model.showList()
        model.select(first.id)
        assertNull(model.detail.failedLaunch)
        model.onLaunchResult(second.id, LaunchMode.FULL_BROWSER, false)
        assertNull(model.detail.failedLaunch)
    }

    private val ReleaseViewModel.detail get() = state.value as ReleaseUiState.Detail
}
