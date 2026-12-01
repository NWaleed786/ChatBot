// Markdown -> HTML, puis nettoyage (XSS) avant insertion dans la page (réponses de l'IA uniquement)
function rendreMarkdown(racine) {
    racine.querySelectorAll(".msg-ia .message-content").forEach(function (element) {
        element.innerHTML = DOMPurify.sanitize(marked.parse(element.textContent));
    });
}

function defiler() {
    const zone = document.querySelector(".chat-messages");
    if (zone) zone.scrollTop = zone.scrollHeight;
}

// --- Sélecteur de modèle IA personnalisé ---

function choisirModele(option) {
    const picker = option.closest(".model-picker");
    picker.querySelector("input[name=idModele]").value = option.dataset.id;
    picker.querySelector(".model-trigger-logo").src = option.dataset.logo;
    picker.querySelector(".model-trigger-name").textContent = option.dataset.nom;
    picker.querySelectorAll(".model-option").forEach(o => {
        o.classList.toggle("selected", o === option);
        o.setAttribute("aria-selected", o === option ? "true" : "false");
    });
    localStorage.setItem("nwt-modele", option.dataset.id);
}

function fermerMenus() {
    document.querySelectorAll(".model-menu").forEach(m => { m.hidden = true; });
    document.querySelectorAll(".model-trigger").forEach(t => t.setAttribute("aria-expanded", "false"));
}

// Nouvelle conversation : présélectionne le dernier modèle utilisé
function initialiserModele() {
    const picker = document.querySelector(".model-picker[data-restore=true]");
    if (!picker) return;
    const memorise = localStorage.getItem("nwt-modele");
    const option = Array.from(picker.querySelectorAll(".model-option")).find(o => o.dataset.id === memorise);
    if (option) choisirModele(option);
}

function ajusterZone(textarea) {
    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 160) + "px";
}

// Construit une bulle de message (texte injecté avec textContent : aucun HTML non fiable)
function creerBulle(type, texte, auteur, logo) {
    const bulle = document.createElement("div");
    bulle.className = "msg " + (type === "user" ? "msg-user" : "msg-ia");
    if (type !== "user" && logo) {
        const img = document.createElement("img");
        img.className = "msg-avatar";
        img.src = logo;
        img.alt = "";
        bulle.appendChild(img);
    }
    const corps = document.createElement("div");
    corps.className = "msg-body";
    if (type !== "user" && auteur) {
        const a = document.createElement("small");
        a.className = "msg-author";
        a.textContent = auteur;
        corps.appendChild(a);
    }
    const contenu = document.createElement("div");
    contenu.className = "message message-content";
    contenu.textContent = texte;
    corps.appendChild(contenu);
    bulle.appendChild(corps);
    return bulle;
}

let envoiEnCours = false;

async function envoyer(formulaire) {
    if (envoiEnCours) return;
    const zoneTexte = formulaire.querySelector("textarea[name=prompt]");
    const prompt = zoneTexte.value.trim();
    if (!prompt) return;

    // Modèle utilisé pour cette réponse
    const auteur = formulaire.querySelector(".model-trigger-name").textContent.trim();
    const logo = formulaire.querySelector(".model-trigger-logo").getAttribute("src");

    if (window.NWTChat) window.NWTChat.arreter();
    envoiEnCours = true;
    const bouton = formulaire.querySelector("button[type=submit]");
    bouton.disabled = true;
    const donnees = new URLSearchParams(new FormData(formulaire));

    // Affichage immédiat de la question + indicateur de réponse en cours
    const zone = document.querySelector(".chat-messages");
    const accueil = document.getElementById("chatWelcome");
    if (accueil) accueil.remove();
    zone.appendChild(creerBulle("user", prompt));
    const attente = creerBulle("ia", "", auteur, logo);
    attente.querySelector(".message-content").innerHTML =
        '<span class="typing"><span></span><span></span><span></span></span>';
    zone.appendChild(attente);
    zoneTexte.value = "";
    ajusterZone(zoneTexte);
    defiler();

    try {
        // Le serveur enregistre, appelle l'IA puis redirige vers la conversation
        const reponse = await fetch(formulaire.action, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: donnees
        });
        if (!reponse.ok) throw new Error("HTTP " + reponse.status);
        if (new URL(reponse.url).pathname === "/login") {   // session expirée
            window.location.href = reponse.url;
            return;
        }

        const doc = new DOMParser().parseFromString(await reponse.text(), "text/html");
        const page = document.querySelector(".chat-page");
        const nouvelle = doc.querySelector(".chat-page");
        if (!nouvelle) throw new Error("Page inattendue");

        page.innerHTML = nouvelle.innerHTML;
        page.dataset.lectureAuto = nouvelle.dataset.lectureAuto || "false";
        const historique = doc.querySelector(".chat-sidebar");
        if (historique) document.querySelector(".chat-sidebar").innerHTML = historique.innerHTML;
        if (new URL(reponse.url).pathname !== window.location.pathname) {
            history.pushState(null, "", reponse.url);
        }

        initialiserModele();
        rendreMarkdown(page);
        defiler();
        if (window.NWTChat) window.NWTChat.maj();   // avatar : bouton + lecture de la réponse

        // Aucune réponse de l'IA enregistrée : on l'indique sans perdre la question
        const dernier = page.querySelector(".chat-messages .msg:last-child");
        if (dernier && dernier.classList.contains("msg-user")) {
            page.querySelector(".chat-messages").appendChild(
                creerBulle("ia", "⚠ L'IA n'a pas pu répondre. Réessayez dans un instant.", auteur, logo)
            );
            defiler();
        }
    } catch (e) {
        attente.querySelector(".message-content").textContent =
            "⚠ Impossible de joindre le serveur. Réessayez.";
        attente.classList.add("msg-error");
        zoneTexte.value = prompt;
        bouton.disabled = false;
    } finally {
        envoiEnCours = false;
        const champ = document.querySelector(".chat-input textarea");
        if (champ) champ.focus();
    }
}

document.addEventListener("DOMContentLoaded", function () {
    const page = document.querySelector(".chat-page");
    if (!page) return;

    rendreMarkdown(page);
    initialiserModele();
    defiler();

    // Envoi du formulaire sans rechargement
    document.addEventListener("submit", function (e) {
        if (e.target.closest(".chat-input")) {
            e.preventDefault();
            envoyer(e.target);
        } else if (e.target.matches(".history-delete-form")) {
            if (!confirm("Supprimer définitivement cette conversation ?")) e.preventDefault();
        }
    });

    // Menu de choix du modèle
    document.addEventListener("click", function (e) {
        const option = e.target.closest(".model-option");
        const declencheur = e.target.closest(".model-trigger");
        if (option) {
            choisirModele(option);
            fermerMenus();
            const champ = document.querySelector(".chat-input textarea");
            if (champ) champ.focus();
        } else if (declencheur) {
            const menu = declencheur.parentElement.querySelector(".model-menu");
            const ouvrir = menu.hidden;
            fermerMenus();
            menu.hidden = !ouvrir;
            declencheur.setAttribute("aria-expanded", String(ouvrir));
        } else {
            fermerMenus();
        }
    });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") fermerMenus();
    });

    // Entrée = envoyer ; Maj+Entrée = retour à la ligne
    document.addEventListener("keydown", function (e) {
        if (e.target.matches(".chat-input textarea") && e.key === "Enter" && !e.shiftKey && !e.isComposing) {
            e.preventDefault();
            const formulaire = e.target.closest("form");
            if (formulaire.reportValidity()) formulaire.requestSubmit();
        }
    });

    document.addEventListener("input", function (e) {
        if (e.target.matches(".chat-input textarea")) ajusterZone(e.target);
    });

    // Bouton précédent / suivant : recharge la bonne conversation
    window.addEventListener("popstate", function () { window.location.reload(); });

    const champ = document.querySelector(".chat-input textarea");
    if (champ) champ.focus();
});
