package org.ldv.chatbot.controller

import org.ldv.chatbot.model.dao.ConversationDAO
import org.ldv.chatbot.model.dao.MessageDAO
import org.ldv.chatbot.model.dao.ModeleIADAO
import org.ldv.chatbot.model.dao.UtilisateurDAO
import org.ldv.chatbot.model.entity.Conversation
import org.ldv.chatbot.model.entity.Message
import org.ldv.chatbot.model.entity.TypeMessage
import org.ldv.chatbot.model.entity.Utilisateur
import org.ldv.chatbot.service.IAServiceFactory
import org.springframework.http.HttpStatus
import org.springframework.security.core.Authentication
import org.springframework.security.core.userdetails.UsernameNotFoundException
import org.springframework.stereotype.Controller
import org.springframework.ui.Model
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.server.ResponseStatusException
import org.springframework.web.servlet.mvc.support.RedirectAttributes
import java.time.LocalDateTime

@Controller
class ChatController(
    private val iaServiceFactory: IAServiceFactory,
    private val conversationDAO: ConversationDAO,
    private val messageDAO: MessageDAO,
    private val modeleIADAO: ModeleIADAO,
    private val utilisateurDAO: UtilisateurDAO
) {

    // Entité de l'utilisateur connecté, retrouvée à partir de son adresse e-mail
    fun getUtilisateurConnecte(authentication: Authentication): Utilisateur {
        val email = authentication.name
        val utilisateur = utilisateurDAO
            .findByEmailIgnoreCase(email)
            ?: throw UsernameNotFoundException("Utilisateur introuvable")
        return utilisateur
    }

    // Conversation appartenant à l'utilisateur connecté, sinon 404
    private fun conversationDe(id: Long, authentication: Authentication): Conversation {
        val conversation = conversationDAO.findById(id)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND) }
        if (conversation.utilisateur.id != getUtilisateurConnecte(authentication).id) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND)
        }
        return conversation
    }

    // Page d'accueil : présentation pour un visiteur, chat pour un utilisateur connecté
    @GetMapping("/")
    fun accueil(authentication: Authentication?, model: Model): String {
        if (authentication == null) return "home"

        // Récupère l'utilisateur de la session et l'ajoute à la vue
        val utilisateur = getUtilisateurConnecte(authentication)
        model.addAttribute("utilisateur", utilisateur)

        // Retire la conversation courante
        model.addAttribute("conversation", null)
        model.addAttribute("modeles", modeleIADAO.findAll())
        model.addAttribute("messages", emptyList<Message>())
        model.addAttribute(
            "conversations",
            conversationDAO.findAllByUtilisateurOrderByDateDerniereModificationDesc(utilisateur)
        )
        return "utilisateur/chat"
    }

    // Création d'une nouvelle conversation
    @PostMapping("/conversations")
    fun creerConversation(
        @RequestParam prompt: String,
        @RequestParam idModele: Long,
        authentication: Authentication,
        redirectAttributes: RedirectAttributes
    ): String {
        // Récupère l'utilisateur
        val utilisateur = getUtilisateurConnecte(authentication)

        // Récupération du modèle sélectionné
        val modele = modeleIADAO.findById(idModele)
            .orElseThrow {
                ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Modèle IA introuvable"
                )
            }

        // Création de la conversation
        val conversation = Conversation(
            titre = prompt.take(50),
            dateCreation = LocalDateTime.now(),
            modeleIA = modele,
            utilisateur = utilisateur
        )

        val conversationEnregistree =
            conversationDAO.save(conversation)

        // Enregistrement du premier message
        val messageUtilisateur = Message(
            contenu = prompt,
            dateCreation = LocalDateTime.now(),
            typeMessage = TypeMessage.UTILISATEUR,
            conversation = conversationEnregistree
        )
        messageDAO.save(messageUtilisateur)

        try {
            // Sélection automatique du service
            val iaService = iaServiceFactory.getService(modele)

            // Appel du fournisseur correspondant
            val reponse = iaService.envoyerPrompt(prompt, modele)

            val messageAssistant = Message(
                contenu = reponse,
                dateCreation = LocalDateTime.now(),
                typeMessage = TypeMessage.IA,
                conversation = conversationEnregistree,
                modeleIA = modele
            )
            messageDAO.save(messageAssistant)

            // Demande de lecture automatique de la réponse
            redirectAttributes.addFlashAttribute("lectureAuto", true)

        } catch (e: Exception) {
            println("Erreur lors de l’appel au modèle ${modele.nom} : ${e.message}")
        }

        conversationEnregistree.dateDerniereModification =
            LocalDateTime.now()
        conversationDAO.save(conversationEnregistree)

        return "redirect:/conversations/${conversationEnregistree.id}"
    }

    // Affichage d'une conversation
    @GetMapping("/conversations/{id}")
    fun afficherConversation(
        @PathVariable id: Long,
        authentication: Authentication,
        model: Model
    ): String {
        val conversation = conversationDe(id, authentication)

        model.addAttribute(
            "conversations",
            conversationDAO.findAllByUtilisateurOrderByDateDerniereModificationDesc(
                getUtilisateurConnecte(authentication)
            )
        )
        model.addAttribute("conversation", conversation)
        model.addAttribute("modeles", modeleIADAO.findAll())
        model.addAttribute(
            "messages",
            conversation.messages.sortedBy { it.dateCreation }
        )
        return "utilisateur/chat"
    }

    // Envoi d'un nouveau message dans une conversation existante
    @PostMapping("/conversations/{id}/messages")
    fun envoyerMessage(
        @PathVariable id: Long,
        @RequestParam prompt: String,
        @RequestParam(required = false) idModele: Long?,
        authentication: Authentication,
        redirectAttributes: RedirectAttributes
    ): String {
        val conversation = conversationDe(id, authentication)

        // Changement d'IA possible à chaque message
        if (idModele != null && idModele != conversation.modeleIA?.id) {
            conversation.modeleIA = modeleIADAO.findById(idModele)
                .orElseThrow {
                    ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Modèle IA introuvable"
                    )
                }
        }

        // Enregistrement du message utilisateur
        val messageUtilisateur = Message(
            contenu = prompt,
            dateCreation = LocalDateTime.now(),
            typeMessage = TypeMessage.UTILISATEUR,
            conversation = conversation
        )
        messageDAO.save(messageUtilisateur)

        try {
            val modele = conversation.modeleIA!!

            // Sélection automatique du service
            val iaService = iaServiceFactory.getService(modele)

            // Appel du fournisseur correspondant
            val reponse = iaService.envoyerPrompt(prompt, modele)

            val messageAssistant = Message(
                contenu = reponse,
                dateCreation = LocalDateTime.now(),
                typeMessage = TypeMessage.IA,
                conversation = conversation,
                modeleIA = modele
            )
            messageDAO.save(messageAssistant)

            // Demande de lecture automatique de la réponse
            redirectAttributes.addFlashAttribute("lectureAuto", true)

        } catch (e: Exception) {
            println("Erreur lors de l'appel à ${conversation.modeleIA?.nom} : ${e.message}")
        }

        conversation.dateDerniereModification = LocalDateTime.now()
        conversationDAO.save(conversation)

        return "redirect:/conversations/$id"
    }

    // Suppression d'une conversation (et de ses messages)
    @PostMapping("/conversations/{id}/supprimer")
    fun supprimerConversation(
        @PathVariable id: Long,
        @RequestParam(required = false) courante: Long?,
        authentication: Authentication
    ): String {
        conversationDAO.delete(conversationDe(id, authentication))

        // Si on supprime une autre conversation que celle affichée, on reste sur celle-ci
        return if (courante != null && courante != id) "redirect:/conversations/$courante" else "redirect:/"
    }
}
