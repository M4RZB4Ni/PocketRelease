package dev.pocketrelease.presentation.release.screen

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.pocketrelease.R
import dev.pocketrelease.domain.companion.LaunchMode
import dev.pocketrelease.presentation.release.ReleaseUiState
import dev.pocketrelease.presentation.release.components.QuestionActions
import dev.pocketrelease.presentation.release.components.ReleaseHeading
import dev.pocketrelease.presentation.release.components.ReleaseInfo

@Composable
internal fun ReleaseDetail(
    state: ReleaseUiState.Detail,
    onBack: () -> Unit,
    onOpen: ((LaunchMode) -> Unit)?,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier.verticalScroll(rememberScrollState()).padding(horizontal = 20.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        TextButton(onClick = onBack) { Text(stringResource(R.string.all_releases)) }
        ReleaseInfo(state.release)
        ReleaseHeading(state.release.title)
        HorizontalDivider()
        ChangeList(state.release.changes)
        HorizontalDivider()
        QuestionActions(state.failedLaunch, onOpen)
    }
}

@Composable
private fun ChangeList(changes: List<String>) {
    Text(
        stringResource(R.string.what_changed),
        Modifier.semantics { heading() },
        style = MaterialTheme.typography.titleMedium,
    )
    changes.forEachIndexed { index, change ->
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            Text(
                (index + 1).toString().padStart(2, '0'),
                color = MaterialTheme.colorScheme.primary,
                style = MaterialTheme.typography.titleMedium,
            )
            Text(change, style = MaterialTheme.typography.bodyLarge)
        }
    }
}
