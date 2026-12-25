package dev.pocketrelease.presentation.release.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import dev.pocketrelease.R
import dev.pocketrelease.domain.model.Release
import dev.pocketrelease.domain.model.ReleaseId
import dev.pocketrelease.domain.repository.ReleaseLoadResult.Failure
import dev.pocketrelease.presentation.release.ReleaseUiState

@Composable
internal fun ReleaseList(
    state: ReleaseUiState.ListState,
    listState: LazyListState,
    onSelect: (ReleaseId) -> Unit,
    onRetry: () -> Unit,
    modifier: Modifier = Modifier,
) {
    LazyColumn(
        modifier = modifier,
        state = listState,
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item { AppHeader() }
        item { HorizontalDivider() }
        item { ReleaseHeading(stringResource(R.string.releases)) }
        when (state) {
            is ReleaseUiState.Unavailable -> item {
                val message = when (state.reason) {
                    Failure.SourceUnavailable -> R.string.missing_notes
                    Failure.MalformedData, Failure.InvalidCatalog -> R.string.invalid_notes
                }
                Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    Text(stringResource(message))
                    Button(onClick = onRetry) { Text(stringResource(R.string.retry)) }
                }
            }
            is ReleaseUiState.Overview -> items(state.releases, key = { it.id.value }) { release ->
                ReleaseCard(release, onSelect)
            }
        }
    }
}

@Composable
private fun ReleaseCard(release: Release, onSelect: (ReleaseId) -> Unit) {
    Card(onClick = { onSelect(release.id) }, modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            ReleaseInfo(release)
            Text(release.title, style = MaterialTheme.typography.titleLarge)
        }
    }
}

@Composable
private fun AppHeader() {
    Row(
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Image(painterResource(R.drawable.ic_release_history), contentDescription = null)
        Column {
            Text(stringResource(R.string.app_name), style = MaterialTheme.typography.titleLarge)
            Text(
                stringResource(R.string.release_history),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}
