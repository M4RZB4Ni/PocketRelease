package dev.pocketrelease.presentation.release

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dev.pocketrelease.domain.companion.LaunchMode
import dev.pocketrelease.domain.model.ReleaseCatalog
import dev.pocketrelease.domain.model.ReleaseId
import dev.pocketrelease.domain.repository.ReleaseLoadResult
import dev.pocketrelease.domain.repository.ReleaseRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

private const val SELECTION = "selection"

internal class ReleaseViewModel(
    private val repository: ReleaseRepository,
    private val savedState: SavedStateHandle,
) : ViewModel() {
    private val mutableState = MutableStateFlow<ReleaseUiState>(ReleaseUiState.Loading)
    val state = mutableState.asStateFlow()
    private var catalog: ReleaseCatalog? = null

    init {
        readCatalog()
    }

    fun retry() {
        if (state.value is ReleaseUiState.Unavailable) readCatalog()
    }

    private fun readCatalog() {
        mutableState.value = ReleaseUiState.Loading
        viewModelScope.launch {
            when (val result = repository.load()) {
                is ReleaseLoadResult.Success -> restore(result.catalog)
                is ReleaseLoadResult.Failure -> mutableState.value = ReleaseUiState.Unavailable(result)
            }
        }
    }

    private fun restore(loaded: ReleaseCatalog) {
        catalog = loaded
        val id = savedState.get<String>(SELECTION)?.let(ReleaseId::parse)
        val selected = id?.let(loaded::find)
        if (selected == null) showList() else mutableState.value = ReleaseUiState.Detail(selected)
    }

    fun select(id: ReleaseId) {
        val release = catalog?.find(id) ?: return
        savedState[SELECTION] = id.value
        mutableState.value = ReleaseUiState.Detail(release)
    }

    fun showList() {
        val loaded = catalog ?: return
        savedState.remove<String>(SELECTION)
        mutableState.value = ReleaseUiState.Overview(loaded.releases)
    }

    fun onLaunchResult(id: ReleaseId, mode: LaunchMode, launched: Boolean) {
        val detail = state.value as? ReleaseUiState.Detail ?: return
        if (detail.release.id != id) return
        mutableState.value = detail.copy(failedLaunch = if (launched) null else mode)
    }
}
