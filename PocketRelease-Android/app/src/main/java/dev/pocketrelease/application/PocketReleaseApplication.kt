package dev.pocketrelease.application

import android.app.Application
import dev.pocketrelease.BuildConfig
import dev.pocketrelease.application.di.AppContainer

class PocketReleaseApplication : Application() {
    internal val container by lazy { AppContainer(assets, BuildConfig.COMPANION_ORIGIN) }
}
