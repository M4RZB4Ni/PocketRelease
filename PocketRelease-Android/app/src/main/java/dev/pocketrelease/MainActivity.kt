package dev.pocketrelease

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import dev.pocketrelease.browser.openCompanion
import dev.pocketrelease.data.loadReleases
import dev.pocketrelease.ui.ReleaseScreen
import dev.pocketrelease.ui.ReleaseViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class MainActivity : ComponentActivity() {
    private val model by viewModels<ReleaseViewModel> {
        val catalog = application.assets
        viewModelFactory {
            initializer {
                ReleaseViewModel(createSavedStateHandle(), BuildConfig.COMPANION_ORIGIN) {
                    withContext(Dispatchers.IO) {
                        loadReleases {
                            catalog.open("releases.json").bufferedReader().use { it.readText() }
                        }
                    }
                }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val state = model.state
            BackHandler(enabled = state.selected != null, onBack = model::showList)
            ReleaseScreen(
                state = state,
                onSelect = model::select,
                onBack = model::showList,
                onRetry = model::retry,
                onOpen = { mode -> state.companion?.let { openCompanion(it, mode) } ?: false },
            )
        }
    }
}
