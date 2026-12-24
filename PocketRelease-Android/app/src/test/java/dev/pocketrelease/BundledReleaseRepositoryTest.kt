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
        assertEquals(listOf("v1.2.0", "v1.1.0", "v1.0.0"), catalog.releases.map { it.id.value })
        val route = checkNotNull(CompanionRoute.from("https://notes.example/"))
        for (release in catalog.releases) {
            assertSame(release, catalog.find(release.id))
            assertEquals("https://notes.example/?release=${release.id.value}", route.urlFor(release.id).toString())
        }
        fun changesFor(id: String): List<String> {
            val parsed = checkNotNull(ReleaseId.parse(id))
            return checkNotNull(catalog.find(parsed)).changes
        }
        assertTrue(changesFor("v1.2.0").any { "crash" in it })
        for (id in listOf("v1.0.0", "v1.1.0")) {
            assertTrue(changesFor(id).none { "crash" in it })
        }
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
