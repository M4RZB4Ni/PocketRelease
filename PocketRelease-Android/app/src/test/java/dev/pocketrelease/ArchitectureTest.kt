package dev.pocketrelease

import dev.pocketrelease.domain.model.Release
import java.io.File
import java.util.jar.JarFile
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.objectweb.asm.ClassReader
import org.objectweb.asm.ClassWriter
import org.objectweb.asm.Opcodes
import org.objectweb.asm.commons.ClassRemapper
import org.objectweb.asm.commons.Remapper

private const val ROOT = "dev/pocketrelease/"

class ArchitectureTest {
    private val allowed = mapOf(
        "domain" to setOf("domain"),
        "data" to setOf("data", "domain"),
        "presentation" to setOf("presentation", "domain"),
        "application" to setOf("application", "presentation", "data", "domain"),
    )

    @Test fun productionClassesRespectLayerBoundaries() {
        val scanned = mutableSetOf<String>()
        val violations = sortedSetOf<String>()
        forEachClass { reader ->
            val owner = reader.className.removePrefix(ROOT)
            val layer = owner.substringBefore('/')
            if (isGenerated(owner)) return@forEachClass
            scanned += layer
            // Inspect signatures and method bodies, including Kotlin's generated lambda classes.
            val references = object : Remapper(Opcodes.ASM9) {
                override fun map(internalName: String): String {
                    if (!permitted(owner, internalName)) violations += "$owner -> $internalName"
                    return internalName
                }
            }
            reader.accept(ClassRemapper(ClassWriter(0), references), ClassReader.SKIP_DEBUG)
        }
        assertEquals("Unexpected or missing production packages", allowed.keys, scanned)
        assertTrue(violations.joinToString("\n"), violations.isEmpty())
    }

    private fun permitted(owner: String, name: String): Boolean {
        val layer = owner.substringBefore('/')
        if (name.startsWith(ROOT)) {
            val target = name.removePrefix(ROOT)
            if (isGenerated(target)) {
                return layer == "application" || (layer == "presentation" && target != "BuildConfig")
            }
            if (layer == "presentation" && target.startsWith("presentation/")) {
                return feature(owner) == feature(target)
            }
            return target.substringBefore('/') in allowed.getValue(layer)
        }
        return when {
            // Compose emits this annotation on ordinary Kotlin classes in the app module.
            name == "androidx/compose/runtime/internal/StabilityInferred" -> true
            name.startsWith("org/json/") -> layer == "data"
            name.startsWith("androidx/browser/") -> layer == "application"
            name.startsWith("androidx/compose/") -> layer == "presentation" || layer == "application"
            name.startsWith("android/") || name.startsWith("androidx/") -> layer != "domain"
            else -> true
        }
    }

    private fun feature(name: String) = name.substringAfter("presentation/").substringBefore('/')

    private fun isGenerated(name: String) = name == "BuildConfig" || name == "R" || name.startsWith("R$")

    // Gradle may put compiled production classes in a directory or in a JAR.
    private fun forEachClass(visit: (ClassReader) -> Unit) {
        val source = checkNotNull(Release::class.java.protectionDomain?.codeSource)
        val output = File(source.location.toURI())
        if (output.isDirectory) {
            output.resolve(ROOT).walkTopDown().filter { it.extension == "class" }.forEach {
                visit(ClassReader(it.readBytes()))
            }
        } else {
            JarFile(output).use { jar ->
                for (entry in jar.entries()) {
                    if (entry.name.startsWith(ROOT) && entry.name.endsWith(".class")) {
                        jar.getInputStream(entry).use { visit(ClassReader(it)) }
                    }
                }
            }
        }
    }
}
