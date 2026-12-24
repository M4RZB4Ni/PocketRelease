package dev.pocketrelease.domain.model

@JvmInline
internal value class ReleaseId private constructor(val value: String) {
    companion object {
        private val pattern = Regex("""v[0-9]+\.[0-9]+\.[0-9]+""")

        fun parse(value: String): ReleaseId? = value.takeIf(pattern::matches)?.let(::ReleaseId)
    }
}
