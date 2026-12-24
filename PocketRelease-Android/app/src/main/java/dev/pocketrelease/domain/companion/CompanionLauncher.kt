package dev.pocketrelease.domain.companion

import dev.pocketrelease.domain.model.ReleaseId

internal enum class LaunchMode { DEFAULT, FULL_BROWSER }

internal fun interface CompanionLauncher {
    /** A successful launch does not imply account approval. */
    fun launch(id: ReleaseId, mode: LaunchMode): Boolean
}
