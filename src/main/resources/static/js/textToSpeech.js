// Lecture vocale (Piper) de la dernière réponse de l'IA
document.addEventListener("DOMContentLoaded", function () {

    let audio = null;
    const bouton = () => document.getElementById("btnEcouter");
    const reponses = () => document.querySelectorAll(".chat-page .message-assistant");

    function texteLisible() {
        const liste = reponses();
        if (liste.length === 0) return "";
        return liste[liste.length - 1].innerText
            .replace(/[*_`#>~|]/g, " ").replace(/\s+/g, " ").trim();
    }

    async function lire() {
        const texte = texteLisible();
        const btn = bouton();
        if (!texte) return;

        if (audio) { audio.pause(); audio = null; }
        if (btn) { btn.disabled = true; btn.textContent = "⏳ Chargement..."; }

        try {
            const reponse = await fetch("/conversations/tts", {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                    [document.querySelector('meta[name="_csrf_header"]').content]:
                        document.querySelector('meta[name="_csrf"]').content
                },
                body: new URLSearchParams({texte: texte})
            });
            if (!reponse.ok) throw new Error("Erreur serveur " + reponse.status);
            const nouveau = new Audio(URL.createObjectURL(await reponse.blob()));
            audio = nouveau;
            if (window.NWTAvatar) window.NWTAvatar.attacher(nouveau);
            await nouveau.play();
        } catch (e) {
            // NotAllowedError : lecture auto bloquée, le bouton « Écouter » suffit
            console.warn("Lecture impossible :", e);
        } finally {
            const b = bouton();
            if (b) { b.disabled = false; b.textContent = "🔊 Écouter"; }
        }
    }

    // Appelé au chargement et après chaque envoi de message (contenu remplacé sans rechargement)
    function maj() {
        const btn = bouton();
        if (btn) btn.hidden = reponses().length === 0;
        const page = document.querySelector(".chat-page");
        if (page && page.dataset.lectureAuto === "true") {
            page.dataset.lectureAuto = "false";
            lire();
        }
    }

    document.addEventListener("click", function (e) {
        if (e.target.closest("#btnEcouter")) lire();
    });

    window.NWTChat = {maj: maj};
    maj();
});
