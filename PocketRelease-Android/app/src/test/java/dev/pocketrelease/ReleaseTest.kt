package dev.pocketrelease

import dev.pocketrelease.browser.companionUrl
import dev.pocketrelease.data.loadReleases
import java.io.IOException
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ReleaseTest {
    private val source = checkNotNull(javaClass.getResourceAsStream("/releases.json"))
        .bufferedReader().use { it.readText() }
    private val releases = loadReleases { source }

    @Test fun packagedIdsMapToTheirNotesAndRoutes() {
        assertEquals(listOf("v1.2.0", "v1.1.0", "v1.0.0"), releases.map { it.id })
        assertTrue(releases.first().changes.any { "crash" in it })
        assertTrue(releases.drop(1).none { release -> release.changes.any { "crash" in it } })
        for (release in releases) {
            val url = companionUrl("https://notes.example/", release.id, releases)
            assertEquals("https://notes.example/?release=${release.id}", url.toString())
        }
        assertEquals(
            "https://localhost:4173/?release=v1.1.0",
            companionUrl("https://localhost:4173", "v1.1.0", releases).toString(),
        )
    }

    @Test fun rejectsMalformedConfigurationAndUntrustedIds() {
        for (origin in listOf(
            "", "http://notes.example", "//notes.example", "https:notes.example", "https://",
            "https://notes.example@evil.example", "https://notes.example#x",
            "https://notes.example?release=v1.1.0", "https://notes.example/path",
            "https://notes.example:99999", "https://notes.example:0", "https://x\\@evil.example",
        )) assertNull(origin, companionUrl(origin, "v1.2.0", releases))
        for (id in listOf("", "v9.9.9", "v1.2.0&x=y", "//evil.example", "../", "v1.2.0#")) {
            assertNull(id, companionUrl("https://notes.example", id, releases))
        }
    }

    @Test fun corruptOrMissingDataIsRecoverable() {
        assertTrue(loadReleases { "not an array" }.isEmpty())
        assertTrue(loadReleases { throw IOException() }.isEmpty())
        assertTrue(loadReleases { source.replace("v1.1.0", "v1.2.0") }.isEmpty())
        assertTrue(loadReleases { source.replace("2026-12-16", "not a date") }.isEmpty())
        assertTrue(loadReleases { source.replace("\"Offline field notes\"", "null") }.isEmpty())
    }
}
