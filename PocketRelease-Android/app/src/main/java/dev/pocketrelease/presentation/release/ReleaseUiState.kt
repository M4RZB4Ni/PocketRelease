package dev.pocketrelease.presentation.release

import dev.pocketrelease.domain.companion.LaunchMode
import dev.pocketrelease.domain.model.Release
import dev.pocketrelease.domain.repository.ReleaseLoadResult

internal sealed interface ReleaseUiState {
    data object Loading : ReleaseUiState
    sealed interface ListState : ReleaseUiState
    data class Unavailable(val reason: ReleaseLoadResult.Failure) : ListState
    data class Overview(val releases: List<Release>) : ListState
    data class Detail(
        val release: Release,
        val failedLaunch: LaunchMode? = null,
    ) : ReleaseUiState
}
