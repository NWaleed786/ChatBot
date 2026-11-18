package org.ldv.chatbot.model.entity

import jakarta.persistence.*

@Entity
class ModeleIA(

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(nullable = false)
    var id: Long? = null,

    @Column(nullable = false, unique = true)
    var nom: String,

    @Column(nullable = false)
    var urlAPI: String,

    @Column(columnDefinition = "TEXT")
    var description: String,

    @Column(nullable = false)
    var cheminLogo: String,

    @ManyToOne
    @JoinColumn(name = "fournisseur_ia_id", nullable = false)
    var fournisseurIA: FournisseurIA? = null

)
