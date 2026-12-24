plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.compose.compiler)
}

// Keep generated Java string literals safe. The route builder checks the HTTPS origin.
val companionOrigin = providers.gradleProperty("companionOrigin").orElse("").get()
require(companionOrigin.matches(Regex("[a-zA-Z0-9.:/-]*"))) { "Invalid companionOrigin" }
val releaseCatalog = rootProject.file("../PocketRelease-Shared").absolutePath

android {
    namespace = "dev.pocketrelease"
    compileSdk {
        version = release(37) { minorApiLevel = 1 }
    }

    defaultConfig {
        applicationId = "dev.pocketrelease"
        minSdk = 29
        targetSdk = 37
        versionCode = 1
        versionName = "1.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        buildConfigField("String", "COMPANION_ORIGIN", "\"$companionOrigin\"")
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    sourceSets["main"].assets.directories.add(releaseCatalog)
    sourceSets["test"].resources.directories.add(releaseCatalog)

    buildTypes {
        release {
            optimization {
                enable = true
                packageScope = setOf("androidx.**", "kotlin.**", "kotlinx.**")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    val compose = platform(libs.androidx.compose.bom)
    implementation(compose)
    implementation(libs.coroutines.android)
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.compose.foundation)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.savedstate)
    implementation(libs.androidx.browser)

    testImplementation(libs.asm.commons)
    testImplementation(libs.junit)
    testImplementation(libs.coroutines.test)
    testImplementation(libs.json)
    androidTestImplementation(compose)
    androidTestImplementation(libs.androidx.compose.test)
    androidTestImplementation(libs.androidx.espresso.intents)
    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.runner)
}
