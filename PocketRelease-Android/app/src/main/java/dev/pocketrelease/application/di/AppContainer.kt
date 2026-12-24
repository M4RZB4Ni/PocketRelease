package dev.pocketrelease.application.di

import android.content.res.AssetManager
import dev.pocketrelease.application.navigation.CompanionRoute
import dev.pocketrelease.data.parser.ReleaseJsonParser
import dev.pocketrelease.data.repository.BundledReleaseRepository
import dev.pocketrelease.data.source.AssetReleaseDataSource
import dev.pocketrelease.domain.repository.ReleaseRepository

/** Process-scoped dependencies. Activity-bound launchers stay in MainActivity. */
internal class AppContainer(assets: AssetManager, companionOrigin: String) {
    val releases: ReleaseRepository = BundledReleaseRepository(
        parse = ReleaseJsonParser::parse,
        readText = AssetReleaseDataSource(assets)::readText,
    )
    val companionRoute = CompanionRoute.from(companionOrigin)
}
