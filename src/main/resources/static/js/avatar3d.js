// Avatar 3D (three.js) : vraie tête en 3D, yeux lumineux, mâchoire animée par la voix
(function () {
    // L'avatar vit dans <body>, hors de .chat-page (dont le contenu est remplacé après chaque envoi)
    if (!document.querySelector(".chat-page") || typeof THREE === "undefined") return;
    if (document.getElementById("avatar3d")) return;
    const conteneur = document.createElement("div");
    conteneur.className = "tts-avatar";
    conteneur.innerHTML = '<canvas id="avatar3d" width="520" height="580"></canvas>' +
        '<button type="button" id="btnEcouter" class="btn btn-primary btn-sm" hidden>🔊 Écouter</button>';
    document.body.appendChild(conteneur);
    const canvas = document.getElementById("avatar3d");

    const renderer = new THREE.WebGLRenderer({canvas: canvas, alpha: true, antialias: true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.width / 2, canvas.height / 2, false);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, canvas.width / canvas.height, 0.1, 50);
    camera.position.set(0, -0.1, 8.6);

    // Lumières : lueur violette sur les côtés, comme le logo
    scene.add(new THREE.AmbientLight(0x2a2250, 1.2));
    const l1 = new THREE.PointLight(0x7a5cff, 2.2, 20); l1.position.set(-3, 1, 3); scene.add(l1);
    const l2 = new THREE.PointLight(0x5a8cff, 1.6, 20); l2.position.set(3, 0.5, 2); scene.add(l2);
    const l3 = new THREE.PointLight(0xb9a8ff, 1.2, 20); l3.position.set(0, 3, 3); scene.add(l3);

    const matPeau = new THREE.MeshStandardMaterial({color: 0x14102b, roughness: 0.35, metalness: 0.55});
    const matBord = new THREE.MeshBasicMaterial({color: 0x8f78ff, transparent: true, opacity: 0.35, wireframe: true});

    const tete = new THREE.Group();
    scene.add(tete);

    // Crâne
    const cr = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 40), matPeau);
    cr.scale.set(0.95, 1.1, 0.95);
    tete.add(cr);
    // Maillage lumineux léger (effet « hologramme »)
    const grille = new THREE.Mesh(new THREE.SphereGeometry(1.015, 20, 16), matBord);
    grille.scale.copy(cr.scale);
    tete.add(grille);
    // Menton / bas du visage
    const menton = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 24), matPeau);
    menton.position.set(0, -0.78, 0.25);
    menton.scale.set(0.95, 0.85, 0.85);
    tete.add(menton);
    // Oreilles
    [-1, 1].forEach((s) => {
        const o = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), matPeau);
        o.scale.set(0.45, 1, 0.7);
        o.position.set(s * 0.98, -0.05, 0);
        tete.add(o);
    });
    // Nez
    const nez = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 16), matPeau);
    nez.position.set(0, -0.28, 0.97);
    nez.rotation.x = 0.25;
    tete.add(nez);
    // Cou
    const cou = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.6, 24), matPeau);
    cou.position.set(0, -1.45, 0);
    scene.add(cou);

    // Yeux lumineux
    const matOeil = new THREE.MeshBasicMaterial({color: 0xcfc4ff});
    function lueur() {
        const c = document.createElement("canvas");
        c.width = c.height = 64;
        const g = c.getContext("2d");
        const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        d.addColorStop(0, "rgba(190,170,255,1)");
        d.addColorStop(1, "rgba(120,90,255,0)");
        g.fillStyle = d; g.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
    }
    const texLueur = lueur();
    const yeux = [-0.34, 0.34].map((x) => {
        const g = new THREE.Group();
        g.position.set(x, 0.12, 0.9);
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), matOeil));
        const s = new THREE.Sprite(new THREE.SpriteMaterial({
            map: texLueur, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
        }));
        s.scale.set(0.55, 0.55, 1);
        g.add(s);
        tete.add(g);
        return g;
    });

    // Bouche : ellipse sombre qui s'ouvre + zigzag lumineux (forme d'onde du son)
    const bouche = new THREE.Group();
    bouche.position.set(0, -0.62, 0.9);
    const ouverture = new THREE.Mesh(
        new THREE.CircleGeometry(0.22, 32),
        new THREE.MeshBasicMaterial({color: 0x020108})
    );
    ouverture.scale.set(1, 0.08, 1);
    bouche.add(ouverture);
    const cB = document.createElement("canvas");
    cB.width = 256; cB.height = 64;
    const gB = cB.getContext("2d");
    const texB = new THREE.CanvasTexture(cB);
    const zig = new THREE.Mesh(
        new THREE.PlaneGeometry(0.6, 0.15),
        new THREE.MeshBasicMaterial({map: texB, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})
    );
    zig.position.z = 0.02;
    bouche.add(zig);
    tete.add(bouche);

    // Anneau (cercle du logo) + lettres NWT
    const anneau = new THREE.Mesh(
        new THREE.TorusGeometry(1.85, 0.016, 12, 120),
        new THREE.MeshBasicMaterial({color: 0x8a72ff})
    );
    anneau.position.set(0, -0.25, -0.6);
    scene.add(anneau);
    const cT = document.createElement("canvas");
    cT.width = 256; cT.height = 96;
    const gT = cT.getContext("2d");
    gT.font = "bold 72px sans-serif"; gT.textAlign = "center"; gT.textBaseline = "middle";
    gT.fillStyle = "#b9b0e8"; gT.fillText("NWT", 128, 50);
    const nwt = new THREE.Mesh(
        new THREE.PlaneGeometry(1.3, 0.49),
        new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(cT), transparent: true, depthWrite: false})
    );
    nwt.position.set(0, -1.62, 0.5);
    scene.add(nwt);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: texLueur, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    halo.position.z = -1;
    scene.add(halo);

    // Niveau sonore : analyseur audio (Piper) ou niveau nul sinon
    let analyseur = null, donnees = null, niveau = 0, simule = false;

    function niveauActuel(t) {
        if (analyseur) {
            analyseur.getByteTimeDomainData(donnees);
            let s = 0;
            for (let i = 0; i < donnees.length; i++) s += Math.abs(donnees[i] - 128);
            return Math.min(1, (s / donnees.length) / 30);
        }
        if (simule) return 0.35 + 0.35 * Math.abs(Math.sin(t * 11)) * (0.6 + 0.4 * Math.sin(t * 3.3));
        return 0;
    }

    function dessinerZigzag() {
        gB.clearRect(0, 0, 256, 64);
        gB.lineWidth = 4; gB.lineJoin = "round"; gB.lineCap = "round";
        gB.strokeStyle = "rgb(190,170,255)"; gB.shadowColor = "rgb(130,100,255)"; gB.shadowBlur = 12;
        gB.beginPath();
        const n = 32;
        for (let i = 0; i <= n; i++) {
            const x = 6 + (244 * i) / n;
            let y = 32;
            if (analyseur) {
                y += ((donnees[Math.floor((i / n) * (donnees.length - 1))] - 128) / 128) * 70;
            } else if (niveau > 0.02) {
                y += (i % 2 ? 1 : -1) * 22 * niveau;
            }
            y = Math.max(4, Math.min(60, y));
            i ? gB.lineTo(x, y) : gB.moveTo(x, y);
        }
        gB.stroke();
        texB.needsUpdate = true;
    }

    // Souris : la tête suit le curseur
    const cible = {x: 0, y: 0};
    window.addEventListener("mousemove", (e) => {
        cible.x = (e.clientX / window.innerWidth) * 2 - 1;
        cible.y = (e.clientY / window.innerHeight) * 2 - 1;
    });
    let survol = false;
    canvas.addEventListener("mouseenter", () => { survol = true; });
    canvas.addEventListener("mouseleave", () => { survol = false; });
    canvas.addEventListener("click", () => {
        const b = document.getElementById("btnEcouter");
        if (b && !b.hidden && !b.disabled) b.click();
    });

    const horloge = new THREE.Clock();
    function boucle() {
        requestAnimationFrame(boucle);
        const t = horloge.getElapsedTime();
        const r = canvas.getBoundingClientRect();
        const dx = (cible.x * window.innerWidth / 2 + window.innerWidth / 2 - (r.left + r.width / 2)) / window.innerWidth;
        const dy = (cible.y * window.innerHeight / 2 + window.innerHeight / 2 - (r.top + r.height / 2)) / window.innerHeight;
        const ry = Math.max(-0.7, Math.min(0.7, dx * 1.8));
        const rx = Math.max(-0.45, Math.min(0.45, dy * 1.2));

        const cible_n = niveauActuel(t);
        niveau += (cible_n - niveau) * 0.35;

        // Tête : suit la souris, balance quand elle parle
        tete.rotation.y += (ry + Math.sin(t * 0.8) * 0.06 + niveau * Math.sin(t * 5) * 0.08 - tete.rotation.y) * 0.1;
        tete.rotation.x += (rx + Math.cos(t * 0.6) * 0.03 + niveau * 0.1 - tete.rotation.x) * 0.1;
        tete.rotation.z = Math.sin(t * 0.7) * 0.03 + niveau * Math.sin(t * 4) * 0.03;
        tete.position.y = Math.sin(t * 1.4) * 0.04;
        const echelle = survol ? 1.05 : 1;
        tete.scale.setScalar(tete.scale.x + (echelle - tete.scale.x) * 0.1);

        // Mâchoire : le menton descend et la bouche s'ouvre avec la voix
        menton.position.y = -0.78 - niveau * 0.14;
        ouverture.scale.y = 0.08 + niveau * 1.1;
        bouche.position.y = -0.62 - niveau * 0.07;
        dessinerZigzag();

        // Yeux : clignement + lueur selon le son, suivent la souris
        const clin = (t % 4) < 0.12 ? 0.1 : 1;
        yeux.forEach((g) => {
            g.scale.set(1 + niveau * 0.4, clin * (1 + niveau * 0.4), 1);
            g.children[0].position.x = Math.max(-1, Math.min(1, dx * 4)) * 0.02;
            g.children[0].position.y = -Math.max(-1, Math.min(1, dy * 4)) * 0.015;
        });
        l1.intensity = 2.2 + niveau * 2;
        anneau.rotation.z = t * 0.15;
        const h = 3.6 + niveau * 0.4 + Math.sin(t * 2) * 0.08;
        halo.scale.set(h, h, 1);
        renderer.render(scene, camera);
    }
    boucle();

    let contexte = null;
    window.NWTAvatar = {
        attacher: function (audio) {
            try {
                contexte = contexte || new (window.AudioContext || window.webkitAudioContext)();
                if (contexte.state === "suspended") contexte.resume();
                const source = contexte.createMediaElementSource(audio);
                const an = contexte.createAnalyser();
                an.fftSize = 512;
                source.connect(an);
                an.connect(contexte.destination);
                analyseur = an;
                donnees = new Uint8Array(an.fftSize);
                audio.addEventListener("ended", () => { analyseur = null; });
                audio.addEventListener("pause", () => { analyseur = null; });
            } catch (e) { analyseur = null; }
        },
        // Voix du navigateur (pas de signal audio accessible) : mouvement simulé
    };
})();
