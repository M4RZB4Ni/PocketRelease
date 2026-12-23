package dev.pocketrelease.data

import java.io.IOException
import java.time.LocalDate
import java.time.format.DateTimeParseException
import org.json.JSONArray
import org.json.JSONException

internal data class Release(
    val id: String,
    val date: LocalDate,
    val title: String,
    val changes: List<String>,
)

internal val releaseIdPattern = Regex("""v\d+\.\d+\.\d+""")

// The entire release history is a small, read-only asset. An empty list means the bundle is unusable.
internal fun loadReleases(readText: () -> String): List<Release> = try {
    val items = JSONArray(readText())
    val seen = mutableSetOf<String>()
    List(items.length()) { index ->
        val item = items.getJSONObject(index)
        val changes = item.getJSONArray("changes")
        Release(
            id = item.get("id").asText(),
            date = LocalDate.parse(item.get("date").asText()),
            title = item.get("title").asText(),
            changes = List(changes.length()) { changes.get(it).asText() },
        ).also {
            require(releaseIdPattern.matches(it.id) && seen.add(it.id))
            require(it.title.isNotBlank() && it.changes.isNotEmpty() && it.changes.none(String::isBlank))
        }
    }
} catch (_: IOException) {
    emptyList()
} catch (_: JSONException) {
    emptyList()
} catch (_: DateTimeParseException) {
    emptyList()
} catch (_: IllegalArgumentException) {
    emptyList()
}

// Android's JSON getters can coerce null and numeric values to strings.
private fun Any?.asText(): String {
    require(this is String)
    return this
}
