package org.ldv.chatbot.controller

import jakarta.servlet.http.HttpSession
import org.ldv.chatbot.model.dao.UtilisateurDAO
import org.ldv.chatbot.model.entity.Role
import org.ldv.chatbot.model.entity.Utilisateur
import org.springframework.stereotype.Controller
import org.springframework.ui.Model
import org.springframework.web.bind.annotation.*
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

@Controller
class MainController(
    private val utilisateurDAO: UtilisateurDAO
) {

    // ---------- Inscription / connexion ----------

    @GetMapping("/login")
    fun connexion(session: HttpSession, model: Model): String {
        if (session.getAttribute("utilisateurId") != null) return "redirect:/"
        model.addAttribute("mode", "connexion")
        return "auth/login"
    }

    @GetMapping("/inscription")
    fun inscription(session: HttpSession, model: Model): String {
        if (session.getAttribute("utilisateurId") != null) return "redirect:/"
        model.addAttribute("mode", "inscription")
        return "auth/login"
    }

    @PostMapping("/login")
    fun connecter(@RequestParam username: String, @RequestParam password: String,
                  session: HttpSession, model: Model): String {
        val u = utilisateurDAO.findByNom(username.trim())
        if (u == null || !verifier(password, u.motDePasse)) {
            model.addAttribute("mode", "connexion")
            model.addAttribute("erreur", "Nom d'utilisateur ou mot de passe incorrect.")
            return "auth/login"
        }
        ouvrirSession(session, u)
        return "redirect:/"
    }

    @PostMapping("/inscription")
    fun creerCompte(@RequestParam username: String, @RequestParam password: String,
                    session: HttpSession, model: Model): String {
        val nom = username.trim()
        val erreur = when {
            nom.length < 3 -> "Le nom d'utilisateur doit contenir au moins 3 caractères."
            password.length < 6 -> "Le mot de passe doit contenir au moins 6 caractères."
            utilisateurDAO.findByNom(nom) != null -> "Ce nom d'utilisateur est déjà pris."
            else -> null
        }
        if (erreur != null) {
            model.addAttribute("mode", "inscription")
            model.addAttribute("erreur", erreur)
            return "auth/login"
        }
        // L'e-mail est obligatoire en base : on génère une valeur interne car l'inscription se fait sans e-mail
        val u = utilisateurDAO.save(
            Utilisateur(nom = nom, email = "$nom@nwt.local", motDePasse = hasher(password), role = Role.UTILISATEUR)
        )
        ouvrirSession(session, u)
        return "redirect:/"
    }

    @PostMapping("/logout")
    fun deconnecter(session: HttpSession): String {
        session.invalidate()
        return "redirect:/"
    }

    private fun ouvrirSession(session: HttpSession, u: Utilisateur) {
        session.setAttribute("utilisateurId", u.id)
        session.setAttribute("username", u.nom)
        session.setAttribute("role", u.role.name)
    }

    // Hachage PBKDF2 avec sel aléatoire (format "sel:hash" en Base64)
    private fun pbkdf2(mdp: String, sel: ByteArray): ByteArray =
        SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
            .generateSecret(PBEKeySpec(mdp.toCharArray(), sel, 120_000, 256)).encoded

    private fun hasher(mdp: String): String {
        val sel = ByteArray(16).also { SecureRandom().nextBytes(it) }
        val b64 = Base64.getEncoder()
        return b64.encodeToString(sel) + ":" + b64.encodeToString(pbkdf2(mdp, sel))
    }

    private fun verifier(mdp: String, stocke: String): Boolean {
        val parties = stocke.split(":")
        if (parties.size != 2) return false
        val b64 = Base64.getDecoder()
        return java.security.MessageDigest.isEqual(pbkdf2(mdp, b64.decode(parties[0])), b64.decode(parties[1]))
    }

    @GetMapping("/exemple")
    fun exemple(): String {
        return "exemple"
    }
}
