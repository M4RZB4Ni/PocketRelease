package dev.pocketrelease.application.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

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
internal fun PocketReleaseTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = if (isSystemInDarkTheme()) Dark else Light, content = content)
}
