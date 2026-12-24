package dev.pocketrelease.presentation.release.components

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.pocketrelease.R
import dev.pocketrelease.domain.companion.LaunchMode

@Composable
internal fun QuestionActions(failedLaunch: LaunchMode?, onOpen: ((LaunchMode) -> Unit)?) {
    val canAsk = onOpen != null
    Text(
        stringResource(if (canAsk) R.string.handoff else R.string.needs_host),
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    Button(
        onClick = { onOpen?.invoke(LaunchMode.DEFAULT) },
        enabled = canAsk,
        modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp),
    ) { Text(stringResource(R.string.ask_release)) }
    if (failedLaunch != null) {
        val message = when (failedLaunch) {
            LaunchMode.DEFAULT -> R.string.no_tabs
            LaunchMode.FULL_BROWSER -> R.string.no_browser
        }
        Text(
            stringResource(message),
            Modifier.semantics { liveRegion = LiveRegionMode.Polite },
            color = MaterialTheme.colorScheme.error,
        )
    }
    if (canAsk) {
        TextButton(
            onClick = { onOpen(LaunchMode.FULL_BROWSER) },
            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
        ) { Text(stringResource(R.string.full_browser)) }
    }
}
