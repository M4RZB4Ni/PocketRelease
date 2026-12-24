package dev.pocketrelease.domain.model

import java.time.LocalDate

internal class Release(
    val id: ReleaseId,
    val date: LocalDate,
    val title: String,
    changes: List<String>,
) {
    val changes = changes.toList()

    init {
        require(title.isNotBlank()) { "Missing release title" }
        require(this.changes.isNotEmpty() && this.changes.none(String::isBlank)) { "Invalid changelog" }
    }
}
