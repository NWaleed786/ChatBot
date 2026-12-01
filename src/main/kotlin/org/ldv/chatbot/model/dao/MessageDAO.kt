package org.ldv.chatbot.model.dao

import org.ldv.chatbot.model.entity.Message
import org.ldv.chatbot.model.entity.ModeleIA
import org.springframework.data.jpa.repository.JpaRepository

interface MessageDAO : JpaRepository<Message, Long> {

    // Nombre de réponses produites par un modèle
    fun countByModeleIA(modeleIA: ModeleIA): Long

}
