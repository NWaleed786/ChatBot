package org.ldv.chatbot.controller

import org.springframework.stereotype.Controller
import org.springframework.ui.Model
import org.springframework.web.bind.annotation.GetMapping

@Controller
class MainController {

    // Affichage seul : le POST /login est traité par Spring Security
    @GetMapping("/login")
    fun login(model: Model): String {
        // Masque la barre de navigation sur la page de connexion
        model.addAttribute("pageConnexion", true)
        return "auth/login"
    }

    @GetMapping("/exemple")
    fun exemple(): String {
        return "exemple"
    }
}
