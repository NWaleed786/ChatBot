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

    @ManyToOne(optional = false)
    @JoinColumn(name = "utilisateur_id", nullable = false)
    var utilisateur: Utilisateur,

    @OneToMany(mappedBy = "conversation", cascade = [CascadeType.REMOVE])
    var messages: MutableList<Message> = mutableListOf()

)
