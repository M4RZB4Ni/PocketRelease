package dev.pocketrelease.presentation.release.components

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import dev.pocketrelease.R
import dev.pocketrelease.domain.model.Release
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

@Composable
internal fun ReleaseHeading(label: String) {
    Text(label, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineLarge)
}

@Composable
internal fun ReleaseInfo(item: Release) {
    val date = item.date.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM))
    Text(
        stringResource(R.string.release_info, item.id.value, date),
        style = MaterialTheme.typography.labelLarge,
        color = MaterialTheme.colorScheme.primary,
    )
}
