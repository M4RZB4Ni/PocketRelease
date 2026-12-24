package dev.pocketrelease.application.navigation

import dev.pocketrelease.domain.model.ReleaseId
import java.net.URI
import java.net.URISyntaxException

internal class CompanionRoute private constructor(private val origin: URI) {
    fun urlFor(id: ReleaseId): URI =
        URI("https", null, origin.host, origin.port, "/", "release=${id.value}", null)

    companion object {
        fun from(origin: String): CompanionRoute? {
            val uri = try {
                URI(origin)
            } catch (_: URISyntaxException) {
                return null
            }
            if (uri.scheme != "https" || uri.host.isNullOrBlank() || uri.rawUserInfo != null ||
                uri.rawPath !in listOf("", "/") || uri.rawQuery != null || uri.rawFragment != null ||
                uri.rawAuthority.endsWith(':') || (uri.port != -1 && uri.port !in 1..65535)
            ) return null
            return CompanionRoute(uri)
        }
    }
}
