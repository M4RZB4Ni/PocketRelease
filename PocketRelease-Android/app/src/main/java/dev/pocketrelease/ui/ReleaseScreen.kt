package dev.pocketrelease.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.pocketrelease.R
import dev.pocketrelease.browser.BrowserMode
import dev.pocketrelease.data.Release
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

private val Light = lightColorScheme(
    primary = Color(0xFF075D52), onPrimary = Color.White,
    surface = Color(0xFFF5F9F8), surfaceContainerHighest = Color(0xFFE2EFEB),
    onSurface = Color(0xFF142B26), onSurfaceVariant = Color(0xFF405954),
)
private val Dark = darkColorScheme(
    primary = Color(0xFF81E3C9), onPrimary = Color(0xFF00382D),
    surface = Color(0xFF101816), surfaceContainerHighest = Color(0xFF20342F),
    onSurface = Color(0xFFE1EFEB), onSurfaceVariant = Color(0xFFB4C9C4),
)

@Composable
internal fun ReleaseScreen(
    state: ReleaseUiState,
    onSelect: (String) -> Unit,
    onBack: () -> Unit,
    onRetry: () -> Unit,
    onOpen: (BrowserMode) -> Boolean,
) {
    val listScroll = rememberScrollState()
    MaterialTheme(colorScheme = if (isSystemInDarkTheme()) Dark else Light) {
        Surface(Modifier.fillMaxSize()) {
            Box(Modifier.safeDrawingPadding(), contentAlignment = Alignment.TopCenter) {
                val content = Modifier.widthIn(max = 620.dp).fillMaxWidth()
                val selected = state.selected
                when {
                    state.loading -> CircularProgressIndicator(Modifier.align(Alignment.Center))
                    selected == null -> ReleaseList(
                        state.releases, onSelect, onRetry, content.verticalScroll(listScroll),
                    )
                    else -> ReleaseDetail(
                        selected, state.companion != null, onBack, onOpen, content,
                    )
                }
            }
        }
    }
}

@Composable
private fun ReleaseList(
    releases: List<Release>,
    onSelect: (String) -> Unit,
    onRetry: () -> Unit,
    modifier: Modifier,
) {
    Column(modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Image(painterResource(R.drawable.ic_trails), contentDescription = null)
            Column {
                Text(stringResource(R.string.app_name), style = MaterialTheme.typography.titleLarge)
                Text(
                    stringResource(R.string.trail_app),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        HorizontalDivider()
        Title(stringResource(R.string.releases))
        if (releases.isEmpty()) {
            Text(stringResource(R.string.missing_notes))
            Button(onClick = onRetry) { Text(stringResource(R.string.retry)) }
        }
        releases.forEach { release ->
            Card(onClick = { onSelect(release.id) }, modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    ReleaseInfo(release)
                    Text(release.title, style = MaterialTheme.typography.titleLarge)
                }
            }
        }
    }
}

@Composable
private fun ReleaseDetail(
    release: Release,
    canAsk: Boolean,
    onBack: () -> Unit,
    onOpen: (BrowserMode) -> Boolean,
    modifier: Modifier,
) {
    Column(
        modifier.verticalScroll(rememberScrollState()).padding(horizontal = 20.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        TextButton(onClick = onBack) { Text(stringResource(R.string.all_releases)) }
        ReleaseInfo(release)
        Title(release.title)
        HorizontalDivider()
        Text(
            stringResource(R.string.what_changed),
            Modifier.semantics { heading() },
            style = MaterialTheme.typography.titleMedium,
        )
        release.changes.forEachIndexed { index, change ->
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                Text(
                    (index + 1).toString().padStart(2, '0'),
                    color = MaterialTheme.colorScheme.primary,
                    style = MaterialTheme.typography.titleMedium,
                )
                Text(change, style = MaterialTheme.typography.bodyLarge)
            }
        }
        HorizontalDivider()
        QuestionActions(canAsk, onOpen)
    }
}

@Composable
private fun Title(label: String) {
    Text(label, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineLarge)
}

@Composable
private fun ReleaseInfo(item: Release) {
    val date = item.date.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM))
    Text(
        stringResource(R.string.release_info, item.id, date),
        style = MaterialTheme.typography.labelLarge,
        color = MaterialTheme.colorScheme.primary,
    )
}

@Composable
private fun QuestionActions(canAsk: Boolean, onOpen: (BrowserMode) -> Boolean) {
    var error by remember { mutableStateOf<Int?>(null) }
    fun open(mode: BrowserMode) {
        error = when {
            onOpen(mode) -> null
            mode == BrowserMode.FULL_BROWSER -> R.string.no_browser
            else -> R.string.no_tabs
        }
    }

    Text(
        stringResource(if (canAsk) R.string.handoff else R.string.needs_host),
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    Button(
        onClick = { open(BrowserMode.CUSTOM_TAB) },
        enabled = canAsk,
        modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp),
    ) { Text(stringResource(R.string.ask_release)) }
    error?.let {
        Text(
            stringResource(it),
            Modifier.semantics { liveRegion = LiveRegionMode.Polite },
            color = MaterialTheme.colorScheme.error,
        )
    }
    if (canAsk) {
        TextButton(
            onClick = { open(BrowserMode.FULL_BROWSER) },
            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
        ) { Text(stringResource(R.string.full_browser)) }
    }
}
