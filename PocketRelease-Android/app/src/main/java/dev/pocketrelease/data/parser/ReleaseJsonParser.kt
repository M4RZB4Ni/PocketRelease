package dev.pocketrelease.data.parser

import dev.pocketrelease.domain.model.Release
import dev.pocketrelease.domain.model.ReleaseCatalog
import dev.pocketrelease.domain.model.ReleaseId
import dev.pocketrelease.domain.repository.ReleaseLoadResult
import dev.pocketrelease.domain.repository.ReleaseLoadResult.Failure
import java.time.LocalDate
import java.time.format.DateTimeParseException
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

internal object ReleaseJsonParser {
    fun parse(text: String): ReleaseLoadResult = try {
        val items = JSONArray(text)
        val releases = List(items.length()) { parseRelease(items.getJSONObject(it)) }
        ReleaseLoadResult.Success(ReleaseCatalog(releases))
    } catch (_: JSONException) {
        Failure.MalformedData
    } catch (_: DateTimeParseException) {
        Failure.InvalidCatalog
    } catch (_: IllegalArgumentException) {
        Failure.InvalidCatalog
    }

    private fun parseRelease(item: JSONObject): Release {
        val changes = item.getJSONArray("changes")
        return Release(
            id = requireNotNull(ReleaseId.parse(item.get("id").asJsonText())) { "Invalid release ID" },
            date = LocalDate.parse(item.get("date").asJsonText()),
            title = item.get("title").asJsonText(),
            changes = List(changes.length()) { changes.get(it).asJsonText() },
        )
    }
}
