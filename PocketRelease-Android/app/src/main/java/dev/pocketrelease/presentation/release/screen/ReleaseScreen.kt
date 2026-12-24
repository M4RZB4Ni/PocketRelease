package dev.pocketrelease.presentation.release.screen

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.pocketrelease.domain.companion.LaunchMode
import dev.pocketrelease.domain.model.ReleaseId
import dev.pocketrelease.presentation.release.ReleaseUiState
import dev.pocketrelease.presentation.release.components.ReleaseList

@Composable
internal fun ReleaseScreen(
    state: ReleaseUiState,
    onSelect: (ReleaseId) -> Unit,
    onBack: () -> Unit,
    onRetry: () -> Unit,
    onOpen: ((LaunchMode) -> Unit)?,
) {
    BackHandler(enabled = state is ReleaseUiState.Detail, onBack = onBack)
    val listState = rememberLazyListState()
    Surface(Modifier.fillMaxSize()) {
        Box(Modifier.safeDrawingPadding(), contentAlignment = Alignment.TopCenter) {
            val content = Modifier.widthIn(max = 620.dp).fillMaxWidth()
            when (state) {
                ReleaseUiState.Loading -> CircularProgressIndicator(Modifier.align(Alignment.Center))
                is ReleaseUiState.ListState -> ReleaseList(state, listState, onSelect, onRetry, content)
                is ReleaseUiState.Detail -> ReleaseDetail(state, onBack, onOpen, content)
            }
        }
    }
}
