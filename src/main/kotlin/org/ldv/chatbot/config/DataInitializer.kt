package org.ldv.chatbot.config

import org.ldv.chatbot.model.dao.FournisseurIADAO
import org.ldv.chatbot.model.dao.ModeleIADAO
import org.ldv.chatbot.model.dao.RoleDAO
import org.ldv.chatbot.model.dao.UtilisateurDAO
import org.ldv.chatbot.model.entity.FournisseurIA
import org.ldv.chatbot.model.entity.ModeleIA
import org.ldv.chatbot.model.entity.Role
import org.ldv.chatbot.model.entity.Utilisateur
import org.springframework.boot.CommandLineRunner
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.security.crypto.password.PasswordEncoder

@Configuration
class DataInitializer(
    private val fournisseurIADAO: FournisseurIADAO,
    private val modeleIADAO: ModeleIADAO,
    private val roleDAO: RoleDAO,
    private val utilisateurDAO: UtilisateurDAO,
    private val passwordEncoder: PasswordEncoder
) {

    @Bean
    fun initData() = CommandLineRunner {

        // Les rôles
        val roles = roleDAO.findAll()
        if (roles.isEmpty()) {
            roleDAO.save(Role(nom = "Utilisateur", nomLogique ="ROLE_USER" ))
            roleDAO.save(Role(nom = "Administrateur", nomLogique ="ROLE_ADMIN"))
        }
        val roleAdmin = roleDAO.findAll().first { it.nomLogique == "ROLE_ADMIN" }
        val roleUser = roleDAO.findAll().first { it.nomLogique == "ROLE_USER" }

        // Les utilisateurs
        val utilisateurs = utilisateurDAO.findAll()
        if (utilisateurs.isEmpty()) {
            utilisateurDAO.save(
                Utilisateur(
                    prenom = "Timothée",
                    nom = "Moulin",
                    email = "admin@email.com",
                    motDePasse = passwordEncoder.encode("admin123")!!,
                    role = roleAdmin
                )
            )
            utilisateurDAO.save(
                Utilisateur(
                    nom = "Prane",
                    prenom = "Doli",
                    email = "utilisateur@email.com",
                    motDePasse = passwordEncoder.encode("utilisateur123")!!,
                    role = roleUser)
            )
        }

        // Création du fournisseur Mistral

        val mistral = fournisseurIADAO.findByNom("Mistral")
            ?: fournisseurIADAO.save(
                FournisseurIA(
                    nom = "Mistral",
                    cheminLogo = "/img/Mistral.png",
                    description = "Fournisseur français de modèles d'intelligence artificielle."
                )
            )

        if (mistral.cheminLogo != "/img/Mistral.png") {
            mistral.cheminLogo = "/img/Mistral.png"
            fournisseurIADAO.save(mistral)
        }

        // Création du fournisseur Gemini

        val gemini = fournisseurIADAO.findByNom("Gemini")
            ?: fournisseurIADAO.save(
                FournisseurIA(
                    nom = "Gemini",
                    cheminLogo = "/img/Gemini.png",
                    description = "Fournisseur de modèles d'intelligence artificielle de Google."
                )
            )

        // Liste des modèles

        val modeles = listOf(

            ModeleIA(
                nom = "gemini-3.8-flash",
                urlAPI = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
                description = "Modèle rapide et polyvalent.",
                cheminLogo = "/img/Gemini.png",
                fournisseurIA = gemini
            ),

            ModeleIA(
                nom = "gemini-3.5-flash-lite",
                urlAPI = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
                description = "Modèle rapide pour les tâches simples.",
                cheminLogo = "/img/Gemini.png",
                fournisseurIA = gemini
            ),

            ModeleIA(
                nom = "mistral-small-latest",
                urlAPI = "https://api.mistral.ai/v1/chat/completions",
                description = "Modèle léger pour les conversations.",
                cheminLogo = "/img/Mistral.png",
                fournisseurIA = mistral
            ),

            ModeleIA(
                nom = "mistral-medium-latest",
                urlAPI = "https://api.mistral.ai/v1/chat/completions",
                description = "Modèle avancé pour les tâches complexes.",
                cheminLogo = "/img/Mistral.png",
                fournisseurIA = mistral
            )
        )

        // Enregistrement sans doublons

        modeles.forEach { modele ->

            val existant = modeleIADAO.findByNom(modele.nom)
            if (existant == null) {
                modeleIADAO.save(modele)
            } else if (existant.cheminLogo != modele.cheminLogo) {
                existant.cheminLogo = modele.cheminLogo
                modeleIADAO.save(existant)
            }

        }

        println("NWT : fournisseurs et modèles initialisés !")
    }
}
