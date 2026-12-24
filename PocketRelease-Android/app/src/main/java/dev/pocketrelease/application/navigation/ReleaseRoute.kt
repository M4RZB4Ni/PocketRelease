package dev.pocketrelease.application.navigation

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.pocketrelease.domain.companion.CompanionLauncher
import dev.pocketrelease.domain.companion.LaunchMode
import dev.pocketrelease.presentation.release.ReleaseUiState
import dev.pocketrelease.presentation.release.ReleaseViewModel
import dev.pocketrelease.presentation.release.screen.ReleaseScreen

@Composable
internal fun ReleaseRoute(model: ReleaseViewModel, launcher: CompanionLauncher?) {
    val state by model.state.collectAsStateWithLifecycle()
    val onOpen: ((LaunchMode) -> Unit)? = when (launcher) {
        null -> null
        else -> { mode -> launchSelected(model, launcher, mode) }
    }
    ReleaseScreen(
        state = state,
        onSelect = model::select,
        onBack = model::showList,
        onRetry = model::retry,
        onOpen = onOpen,
    )
}

// A launch is a click effect. Recollecting state after rotation must never replay it.
internal fun launchSelected(model: ReleaseViewModel, launcher: CompanionLauncher, mode: LaunchMode) {
    val detail = model.state.value as? ReleaseUiState.Detail ?: return
    val id = detail.release.id
    model.onLaunchResult(id, mode, launcher.launch(id, mode))
}
