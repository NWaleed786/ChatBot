package org.ldv.chatbot.controller.admin

import org.ldv.chatbot.model.dao.ConversationDAO
import org.ldv.chatbot.model.dao.MessageDAO
import org.ldv.chatbot.model.dao.ModeleIADAO
import org.ldv.chatbot.model.dao.UtilisateurDAO
import org.springframework.stereotype.Controller
import org.springframework.ui.Model
import org.springframework.web.bind.annotation.GetMapping

@Controller
class AdminController(
    private val utilisateurDAO: UtilisateurDAO,
    private val conversationDAO: ConversationDAO,
    private val messageDAO: MessageDAO,
    private val modeleIADAO: ModeleIADAO
) {

    // Chiffres communs au tableau de bord et aux statistiques
    private fun ajouterCompteurs(model: Model) {
        model.addAttribute("nbUtilisateurs", utilisateurDAO.count())
        model.addAttribute("nbConversations", conversationDAO.count())
        model.addAttribute("nbMessages", messageDAO.count())
        model.addAttribute("nbModeles", modeleIADAO.count())
    }

    @GetMapping("/admin")
    fun dashboard(model: Model): String {
        ajouterCompteurs(model)
        model.addAttribute("modeles", modeleIADAO.findAll())
        return "admin/dashboard"
    }

    @GetMapping("/admin/utilisateurs")
    fun utilisateurs(model: Model): String {
        model.addAttribute("utilisateurs", utilisateurDAO.findAll())
        return "admin/utilisateurs"
    }

    @GetMapping("/admin/statistiques")
    fun statistiques(model: Model): String {
        ajouterCompteurs(model)
        // Nombre de réponses produites par chaque modèle
        val reponses = modeleIADAO.findAll().associate { it.nom to messageDAO.countByModeleIA(it) }
        model.addAttribute("reponsesParModele", reponses)
        model.addAttribute("maximum", maxOf(reponses.values.maxOrNull() ?: 0, 1))
        return "admin/statistiques"
    }

    @GetMapping("/admin/parametres")
    fun parametres(): String {
        return "admin/parametres"
    }
}
