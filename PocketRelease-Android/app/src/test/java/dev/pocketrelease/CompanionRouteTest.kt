package dev.pocketrelease

import dev.pocketrelease.application.navigation.CompanionRoute
import dev.pocketrelease.domain.model.ReleaseId
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CompanionRouteTest {
    @Test fun permitsExplicitHttpsPortsAndNewVersions() {
        val id = checkNotNull(ReleaseId.parse("v10.22.333"))
        val route = checkNotNull(CompanionRoute.from("https://localhost:4173"))
        assertEquals("https://localhost:4173/?release=v10.22.333", route.urlFor(id).toString())
    }

    @Test fun rejectsInvalidReleaseIdsBeforeRouting() {
        for (id in listOf("", "v1", "v1.0.0&x=y", "//evil.example", "../", "v1.0.0#", "v1.0.0\n")) {
            assertNull(id, ReleaseId.parse(id))
        }
    }

    @Test fun rejectsInvalidConfiguration() {
        for (origin in listOf(
            "", "http://notes.example", "//notes.example", "https:notes.example", "https://",
            "https://notes.example@evil.example", "https://notes.example#x",
            "https://notes.example?release=v1.1.0", "https://notes.example/path",
            "https://notes.example:99999", "https://notes.example:0", "https://x\\@evil.example",
        )) assertNull(origin, CompanionRoute.from(origin))
    }
}
