package dev.pocketrelease.data.source

import android.content.res.AssetManager

internal class AssetReleaseDataSource(private val assets: AssetManager) {
    fun readText(): String = assets.open("releases.json").bufferedReader().use { it.readText() }
}
