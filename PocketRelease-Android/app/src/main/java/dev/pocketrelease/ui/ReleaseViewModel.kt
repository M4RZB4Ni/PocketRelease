package dev.pocketrelease.ui

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dev.pocketrelease.browser.companionUrl
import dev.pocketrelease.data.Release
import java.net.URI
import kotlinx.coroutines.launch

internal data class ReleaseUiState(
    val loading: Boolean = true,
    val releases: List<Release> = emptyList(),
    val selected: Release? = null,
    val companion: URI? = null,
)

internal class ReleaseViewModel(
    private val savedState: SavedStateHandle,
    private val origin: String,
    private val load: suspend () -> List<Release>,
) : ViewModel() {
    var state by mutableStateOf(ReleaseUiState())
        private set

    init {
        readCatalog()
    }

    fun retry() {
        if (!state.loading && state.releases.isEmpty()) readCatalog()
    }

    private fun readCatalog() {
        state = ReleaseUiState()
        viewModelScope.launch {
            val releases = load()
            val id = savedState.get<String>(SELECTION)
            state = ReleaseUiState(loading = false, releases = releases)
            if (id != null && releases.isNotEmpty()) {
                if (releases.any { it.id == id }) select(id) else showList()
            }
        }
    }

    fun select(id: String) {
        val selected = state.releases.firstOrNull { it.id == id } ?: return
        savedState[SELECTION] = id
        state = state.copy(
            selected = selected,
            companion = companionUrl(origin, id, state.releases),
        )
    }

    fun showList() {
        savedState.remove<String>(SELECTION)
        state = state.copy(selected = null, companion = null)
    }

    private companion object {
        const val SELECTION = "selection"
    }
}
