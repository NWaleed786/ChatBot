package org.ldv.chatbot.model.dao

import org.ldv.chatbot.model.entity.Conversation
import org.ldv.chatbot.model.entity.Utilisateur
import org.springframework.data.jpa.repository.JpaRepository

interface ConversationDAO : JpaRepository<Conversation, Long> {

    // Historique de l'utilisateur connecté, trié par dernière modification
    fun findAllByUtilisateurOrderByDateDerniereModificationDesc(utilisateur: Utilisateur): List<Conversation>

    // Renvoie null si la conversation n'existe pas ou appartient à un autre utilisateur
    fun findByIdAndUtilisateur(id: Long, utilisateur: Utilisateur): Conversation?

}
