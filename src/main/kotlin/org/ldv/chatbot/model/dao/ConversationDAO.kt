package org.ldv.chatbot.model.dao

import org.ldv.chatbot.model.entity.Conversation
import org.springframework.data.jpa.repository.JpaRepository

interface ConversationDAO : JpaRepository<Conversation, Long> {

    // Historique de l'utilisateur connecté, trié par dernière modification
    fun findAllByUtilisateurIdOrderByDateDerniereModificationDesc(utilisateurId: Long): List<Conversation>

}
