package org.ldv.chatbot.controller

import org.ldv.chatbot.model.dao.RoleDAO
import org.ldv.chatbot.model.dao.UtilisateurDAO
import org.ldv.chatbot.model.entity.Utilisateur
import org.springframework.security.core.Authentication
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Controller
import org.springframework.ui.Model
import org.springframework.web.bind.annotation.*

@Controller
class MainController(
    private val utilisateurDAO: UtilisateurDAO,
    private val roleDAO: RoleDAO,
    private val passwordEncoder: PasswordEncoder
) {

    @GetMapping("/login")
    fun login(model: Model): String {
        model.addAttribute("mode", "connexion")
        return "auth/login"
    }

    @GetMapping("/inscription")
    fun inscription(authentication: Authentication?, model: Model): String {
        if (authentication != null) return "redirect:/"
        model.addAttribute("mode", "inscription")
        return "auth/login"
    }

    @PostMapping("/inscription")
    fun creerCompte(
        @RequestParam prenom: String,
        @RequestParam nom: String,
        @RequestParam email: String,
        @RequestParam password: String,
        model: Model
    ): String {
        val adresse = email.trim()
        val erreur = when {
            prenom.isBlank() || nom.isBlank() -> "Le prénom et le nom sont obligatoires."
            password.length < 6 -> "Le mot de passe doit contenir au moins 6 caractères."
            utilisateurDAO.existsByEmailIgnoreCase(adresse) -> "Cette adresse e-mail est déjà utilisée."
            else -> null
        }
        if (erreur != null) {
            model.addAttribute("mode", "inscription")
            model.addAttribute("erreur", erreur)
            return "auth/login"
        }
        utilisateurDAO.save(
            Utilisateur(
                prenom = prenom.trim(),
                nom = nom.trim(),
                email = adresse,
                motDePasse = passwordEncoder.encode(password)!!,
                role = roleDAO.findAll().first { it.nomLogique == "ROLE_USER" }
            )
        )
        return "redirect:/login?inscrit"
    }

    @GetMapping("/exemple")
    fun exemple(): String {
        return "exemple"
    }
}
