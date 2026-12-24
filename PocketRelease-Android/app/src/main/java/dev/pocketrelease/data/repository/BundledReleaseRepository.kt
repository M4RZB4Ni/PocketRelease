package dev.pocketrelease.data.repository

import dev.pocketrelease.domain.repository.ReleaseLoadResult
import dev.pocketrelease.domain.repository.ReleaseLoadResult.Failure
import dev.pocketrelease.domain.repository.ReleaseRepository
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal class BundledReleaseRepository(
    private val parse: (String) -> ReleaseLoadResult,
    private val readText: () -> String,
) : ReleaseRepository {
    override suspend fun load(): ReleaseLoadResult = withContext(Dispatchers.IO) {
        val source = try {
            readText()
        } catch (_: IOException) {
            return@withContext Failure.SourceUnavailable
        }
        parse(source)
    }
}
