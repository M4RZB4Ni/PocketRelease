package dev.pocketrelease.domain.repository

import dev.pocketrelease.domain.model.ReleaseCatalog

internal fun interface ReleaseRepository {
    /** Safe to call from the main thread. Cancellation propagates to the caller. */
    suspend fun load(): ReleaseLoadResult
}

internal sealed interface ReleaseLoadResult {
    data class Success(val catalog: ReleaseCatalog) : ReleaseLoadResult

    sealed interface Failure : ReleaseLoadResult {
        data object SourceUnavailable : Failure
        data object MalformedData : Failure
        data object InvalidCatalog : Failure
    }
}
