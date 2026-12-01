# NWT : chatbot IA

Application web permettant de dialoguer avec des modèles Mistral et Gemini.
Kotlin, Spring Boot, Spring Security, Spring Data JPA, Thymeleaf, MariaDB.

## Installation

1. Copier `src/main/resources/application-copy.properties` vers `src/main/resources/application.properties`.
2. Renseigner la base MariaDB et les clés API Mistral et Gemini.
3. Lancer l'application : `./gradlew bootRun`
4. Ouvrir http://localhost:8080 (ou le port défini par `server.port`).

## Comptes de démonstration

Ils sont créés au premier démarrage, si la table des utilisateurs est vide.

| Rôle           | E-mail                 | Mot de passe |
|----------------|------------------------|--------------|
| Administrateur | `admin@email.com`      | `admin123`   |
| Utilisateur    | `doli.prane@email.com` | `user123`    |

## Lecture vocale (facultatif)

La lecture des réponses utilise [Piper](https://github.com/OHF-Voice/piper1-gpl).
Indiquer dans `application.properties` les chemins de l'installation :

```properties
tts.piper=/chemin/vers/piper
tts.modele=/chemin/vers/fr_FR-tom-medium.onnx
```
