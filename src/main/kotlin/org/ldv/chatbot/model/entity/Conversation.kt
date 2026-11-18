package org.ldv.chatbot.model.entity

import jakarta.persistence.*
import java.time.LocalDateTime

@Entity
class Conversation(

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(nullable = false)
    var id: Long? = null,

    @Column(nullable = false)
    var titre: String,

    var dateCreation: LocalDateTime = LocalDateTime.now(),

    var dateDerniereModification: LocalDateTime = LocalDateTime.now(),

    @ManyToOne
    @JoinColumn(name = "modele_ia_id")
    var modeleIA: ModeleIA? = null,

    @ManyToOne
    @JoinColumn(name = "utilisateur_id")
    var utilisateur: Utilisateur? = null,

    @OneToMany(mappedBy = "conversation", cascade = [CascadeType.REMOVE])
    var messages: MutableList<Message> = mutableListOf()

)
