package dev.pocketrelease

import dev.pocketrelease.application.navigation.CompanionRoute
import dev.pocketrelease.data.parser.ReleaseJsonParser
import dev.pocketrelease.data.repository.BundledReleaseRepository
import dev.pocketrelease.domain.model.ReleaseId
import dev.pocketrelease.domain.repository.ReleaseLoadResult.Failure
import dev.pocketrelease.domain.repository.ReleaseLoadResult.Success
import java.io.IOException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.test.runTest
import org.json.JSONArray
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class BundledReleaseRepositoryTest {
    private fun repository(readText: () -> String) =
        BundledReleaseRepository(ReleaseJsonParser::parse, readText)

    private val source = checkNotNull(javaClass.getResourceAsStream("/releases.json"))
        .bufferedReader().use { it.readText() }

    @Test fun packagedIdsMapToTheirNotesAndRoutes() = runTest {
        val catalog = (repository { source }.load() as Success).catalog
        val records = JSONArray(source)
        assertEquals(records.length(), catalog.releases.size)
        val route = checkNotNull(CompanionRoute.from("https://notes.example/"))
        for ((index, release) in catalog.releases.withIndex()) {
            val record = records.getJSONObject(index)
            assertEquals(record.getString("id"), release.id.value)
            assertEquals(record.getString("title"), release.title)
            assertEquals(record.getString("date"), release.date.toString())
            val changes = record.getJSONArray("changes")
            assertEquals(List(changes.length(), changes::getString), release.changes)
            assertSame(release, catalog.find(release.id))
            assertEquals("https://notes.example/?release=${release.id.value}", route.urlFor(release.id).toString())
        }
    }

    @Test fun theNotesToolBelongsToTheIntegrationMilestoneAndNotTheOfflineReader() = runTest {
        val catalog = (repository { source }.load() as Success).catalog
        fun changesFor(id: String) = checkNotNull(catalog.find(checkNotNull(ReleaseId.parse(id)))).changes
        assertTrue(changesFor("v1.1.0").any { "read_release_notes" in it })
        assertTrue(changesFor("v1.0.0").none { "read_release_notes" in it })
    }

    @Test fun invalidRecordsRejectTheWholeBundle() = runTest {
        val first = """{"id":"v2.0.0","date":"2026-01-01","title":"First","changes":["One"]}"""
        val second = first.replace("v2.0.0", "v1.0.0")
        for (invalid in listOf(
            first, second.replace("v1.0.0", "v1.0.0&x=y"), second.replace("2026-01-01", "2026-02-29"),
            second.replace("First", " "), second.replace("\"One\"", ""),
        )) {
            assertEquals(invalid, Failure.InvalidCatalog, repository { "[$first,$invalid]" }.load())
        }
        assertEquals(Failure.InvalidCatalog, repository { "[]" }.load())
        val nullTitle = second.replace("\"First\"", "null")
        assertEquals(Failure.MalformedData, repository { "[$first,$nullTitle]" }.load())
        val wrongType = second.replace("\"One\"", "null")
        assertEquals(Failure.MalformedData, repository { "[$first,$wrongType]" }.load())
    }

    @Test fun distinguishesMissingAssetsFromMalformedData() = runTest {
        assertEquals(Failure.MalformedData, repository { "not an array" }.load())
        assertEquals(Failure.SourceUnavailable, repository { throw IOException() }.load())
    }

    @Test fun anUnavailableSourceSkipsParsing() = runTest {
        val offline = BundledReleaseRepository(
            parse = { error("Unexpected parse") },
            readText = { throw IOException() },
        )
        assertEquals(Failure.SourceUnavailable, offline.load())
    }

    @Test(expected = CancellationException::class)
    fun propagatesCancellation() = runTest {
        repository { throw CancellationException() }.load()
    }
}
