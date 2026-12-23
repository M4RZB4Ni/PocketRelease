package dev.pocketrelease.browser

import dev.pocketrelease.data.Release
import dev.pocketrelease.data.releaseIdPattern

import java.net.URI
import java.net.URISyntaxException

// No intent extra, deep link or model output can supply a destination.
internal fun companionUrl(origin: String, id: String, releases: List<Release>): URI? {
    if (!releaseIdPattern.matches(id) || releases.none { it.id == id }) return null
    val uri = try {
        URI(origin)
    } catch (_: URISyntaxException) {
        return null
    }
    if (uri.scheme != "https" || uri.host.isNullOrBlank() || uri.rawUserInfo != null ||
        uri.rawPath !in listOf("", "/") || uri.rawQuery != null || uri.rawFragment != null ||
        uri.rawAuthority.endsWith(':') || (uri.port != -1 && uri.port !in 1..65535)
    ) return null

    return URI("https", null, uri.host, uri.port, "/", "release=$id", null)
}
