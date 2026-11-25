package org.ldv.chatbot.controller

import org.springframework.beans.factory.annotation.Value
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.stereotype.Controller
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseBody
import java.nio.file.Files
import java.util.concurrent.TimeUnit

// Synthèse vocale avec Piper et la voix masculine fr_FR-tom-medium
@Controller
class TtsController(
    @Value("\${tts.piper:/home/wd/piper-venv/bin/piper}") private val piper: String,
    @Value("\${tts.modele:/home/wd/piper-voix/fr_FR-tom-medium.onnx}") private val modele: String
) {

    @PostMapping("/conversations/tts")
    @ResponseBody
    fun parler(
        @RequestParam texte: String
    ): ResponseEntity<ByteArray> {
        val sortie = Files.createTempFile("tts", ".wav")
        try {
            val processus = ProcessBuilder(
                piper, "-m", modele, "--length-scale", "0.91", "-f", sortie.toString()
            ).redirectErrorStream(true)
                .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                .start()
            processus.outputStream.use { it.write(texte.take(5000).toByteArray()) }
            if (!processus.waitFor(120, TimeUnit.SECONDS) || processus.exitValue() != 0) {
                processus.destroyForcibly()
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build()
            }
            return ResponseEntity.ok().contentType(MediaType.parseMediaType("audio/wav"))
                .body(Files.readAllBytes(sortie))
        } finally {
            Files.deleteIfExists(sortie)
        }
    }
}
