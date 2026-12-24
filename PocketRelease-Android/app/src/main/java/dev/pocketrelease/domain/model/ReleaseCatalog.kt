package dev.pocketrelease.domain.model

internal class ReleaseCatalog(releases: List<Release>) {
    val releases = releases.toList()
    private val byId = this.releases.associateBy(Release::id)

    init {
        require(byId.isNotEmpty()) { "Empty release catalog" }
        require(byId.size == this.releases.size) { "Duplicate release ID" }
    }

    fun find(id: ReleaseId): Release? = byId[id]
}
