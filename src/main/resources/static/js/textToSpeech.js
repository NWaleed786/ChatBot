// Lecture vocale (Piper) de la dernière réponse de l'IA
document.addEventListener("DOMContentLoaded", function () {

    let audio = null;
    let lecture = null;   // lecture en cours (AbortController), null si le bot se tait
    const bouton = () => document.getElementById("btnEcouter");
    const reponses = () => document.querySelectorAll(".chat-page .message-assistant");

    function texteLisible() {
        const liste = reponses();
        if (liste.length === 0) return "";
        return liste[liste.length - 1].innerText.replace(/[*_`#>~|]/g, " ").trim();
    }

    // Découpe en morceaux : le premier est court pour que le bot commence à parler tout de suite
    function decouper(texte) {
        const phrases = texte.slice(0, 5000)
            .split(/\n+|(?<=[.!?…:;])\s+/)
            .map(p => p.replace(/\s+/g, " ").trim())
            .filter(p => p.length > 0);
        const morceaux = [];
        phrases.forEach(function (phrase) {
            const dernier = morceaux.length - 1;
            const limite = dernier === 1 ? 90 : 220;   // le deuxième reste court aussi
            if (dernier > 0 && morceaux[dernier].length + phrase.length < limite) {
                morceaux[dernier] += " " + phrase;
            } else {
                morceaux.push(phrase);
            }
        });
        return morceaux;
    }

    function afficherBouton(enLecture) {
        const btn = bouton();
        if (!btn) return;
        btn.textContent = enLecture ? "⏹ Arrêter" : "🔊 Écouter";
        btn.classList.toggle("btn-stop", enLecture);
    }

    function arreter() {
        if (lecture) lecture.abort();
        lecture = null;
        if (audio) { audio.pause(); audio = null; }
        afficherBouton(false);
    }

    // Demande au serveur le son d'un morceau de texte
    async function synthetiser(texte, signal) {
        const reponse = await fetch("/conversations/tts", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                [document.querySelector('meta[name="_csrf_header"]').content]:
                    document.querySelector('meta[name="_csrf"]').content
            },
            body: new URLSearchParams({texte: texte}),
            signal: signal
        });
        if (!reponse.ok) throw new Error("Erreur serveur " + reponse.status);
        return URL.createObjectURL(await reponse.blob());
    }

    // Joue un morceau et attend la fin (ou l'arrêt)
    async function jouer(url, signal) {
        const nouveau = new Audio(url);
        audio = nouveau;
        if (window.NWTAvatar) window.NWTAvatar.attacher(nouveau);
        const fin = new Promise(function (resolve) {
            nouveau.addEventListener("ended", resolve);
            signal.addEventListener("abort", resolve);
        });
        await nouveau.play();
        await fin;
        URL.revokeObjectURL(url);
    }

    async function lire() {
        arreter();
        const morceaux = decouper(texteLisible());
        if (morceaux.length === 0) return;

        const courante = new AbortController();
        lecture = courante;
        afficherBouton(true);

        // Les morceaux sont préparés avec deux d'avance sur la lecture, pour éviter les silences
        const sons = [];
        function preparer(i) {
            if (i < morceaux.length && !sons[i]) {
                sons[i] = synthetiser(morceaux[i], courante.signal);
                sons[i].catch(() => {});
            }
        }

        try {
            for (let i = 0; i < morceaux.length && !courante.signal.aborted; i++) {
                preparer(i);
                preparer(i + 1);
                if (i > 0) preparer(i + 2);   // au départ, la priorité va au premier morceau
                const url = await sons[i];
                if (!courante.signal.aborted) await jouer(url, courante.signal);
            }
        } catch (e) {
            // NotAllowedError : lecture auto bloquée, le bouton « Écouter » suffit
            if (e.name !== "AbortError") console.warn("Lecture impossible :", e);
        } finally {
            if (lecture === courante) {
                lecture = null;
                afficherBouton(false);
            }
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
        if (!e.target.closest("#btnEcouter")) return;
        if (lecture) arreter(); else lire();
    });

    window.NWTChat = {maj: maj, arreter: arreter};
    maj();
});
