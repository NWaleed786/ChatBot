package org.ldv.chatbot.config
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import jakarta.servlet.Filter
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.web.client.RestClient

@Configuration
class RestClientConfig {

    @Bean
    fun restClientBuilder(): RestClient.Builder {
        return RestClient.builder()
    }

    // Protège /conversations et /admin : connexion obligatoire (l'administration est réservée au rôle ADMIN)
    @Bean
    fun filtreConnexion(): Filter = Filter { req, res, chain ->
        val requete = req as HttpServletRequest
        val reponse = res as HttpServletResponse
        val chemin = requete.requestURI
        val session = requete.getSession(false)
        val connecte = session?.getAttribute("utilisateurId") != null

        val protege = listOf("/conversations", "/admin").any { chemin == it || chemin.startsWith("$it/") }

        if (protege && !connecte) {
            reponse.sendRedirect("/login")
        } else if (chemin.startsWith("/admin") && session?.getAttribute("role") != "ADMIN") {
            reponse.sendRedirect("/")
        } else {
            chain.doFilter(req, res)
        }
    }
}
