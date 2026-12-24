package dev.pocketrelease.data.parser

import org.json.JSONException

// Android's JSONObject.getString coerces numbers and JSON null to strings.
internal fun Any?.asJsonText(): String = this as? String ?: throw JSONException("Expected a string")
