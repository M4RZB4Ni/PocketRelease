package dev.pocketrelease.application

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import dev.pocketrelease.application.infrastructure.AndroidCompanionLauncher
import dev.pocketrelease.application.navigation.ReleaseRoute
import dev.pocketrelease.application.theme.PocketReleaseTheme
import dev.pocketrelease.presentation.release.ReleaseViewModel

class MainActivity : ComponentActivity() {
    private val container get() = (application as PocketReleaseApplication).container

    private val model by viewModels<ReleaseViewModel> {
        val repository = container.releases
        viewModelFactory {
            initializer { ReleaseViewModel(repository, createSavedStateHandle()) }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val launcher = container.companionRoute?.let { AndroidCompanionLauncher(this, it) }
        setContent {
            PocketReleaseTheme { ReleaseRoute(model, launcher) }
        }
    }
}
