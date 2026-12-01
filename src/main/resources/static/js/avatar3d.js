// Avatar 3D (three.js) : bot à tête ronde qui suit la souris, cligne des yeux et parle avec la voix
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
    renderer.outputEncoding = THREE.sRGBEncoding;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, canvas.width / canvas.height, 0.1, 50);
    camera.position.set(0, 0, 9.6);

    // Lumières : lueur violette et bleue sur les côtés
    scene.add(new THREE.HemisphereLight(0xcfc8ff, 0x140c30, 0.75));
    [[0xffffff, 0.75, 3, 4, 5], [0x7655ff, 1.5, -5, 1, -1], [0x4fa8ff, 1.1, 5, -1, -2]].forEach(([couleur, force, x, y, z]) => {
        const l = new THREE.DirectionalLight(couleur, force);
        l.position.set(x, y, z);
        scene.add(l);
    });

    const matiere = (color, options) =>
        new THREE.MeshStandardMaterial(Object.assign({color: color, roughness: 0.28, metalness: 0.35}, options));
    const coque = matiere(0x2a2150);
    const noir = matiere(0x05040c, {roughness: 0.08, metalness: 0.6});
    const violet = matiere(0x8a6bff, {emissive: 0x3a1fa8});

    // Pavé aux arêtes arrondies (socle)
    function paveArrondi(w, h, d, r) {
        const g = new THREE.BoxGeometry(w, h, d, 20, 12, 12);
        const p = g.attributes.position, n = g.attributes.normal;
        const v = new THREE.Vector3(), c = new THREE.Vector3();
        for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i);
            c.set(THREE.MathUtils.clamp(v.x, -w / 2 + r, w / 2 - r),
                THREE.MathUtils.clamp(v.y, -h / 2 + r, h / 2 - r),
                THREE.MathUtils.clamp(v.z, -d / 2 + r, d / 2 - r));
            v.sub(c).normalize();
            n.setXYZ(i, v.x, v.y, v.z);
            v.multiplyScalar(r).add(c);
            p.setXYZ(i, v.x, v.y, v.z);
        }
        return g;
    }

    // Tête : crâne, visière et casque
    const tete = new THREE.Group();
    scene.add(tete);
    tete.add(new THREE.Mesh(new THREE.SphereGeometry(1.4, 64, 48), coque));
    tete.add(new THREE.Mesh(new THREE.SphereGeometry(1.42, 64, 48, Math.PI / 2 - 1.08, 2.16, Math.PI / 2 - 0.82, 1.68), noir));
    [-1, 1].forEach((s) => {
        const oreillette = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 40), violet);
        oreillette.rotation.z = Math.PI / 2;
        oreillette.position.x = s * 1.42;
        tete.add(oreillette);
        const liseré = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.035, 12, 40), new THREE.MeshBasicMaterial({color: 0xd8ceff}));
        liseré.rotation.y = Math.PI / 2;
        liseré.position.x = s * 1.55;
        tete.add(liseré);
    });

    // Visage dessiné en direct sur la visière : yeux, bouche « NWT » et barres de son
    const toile = document.createElement("canvas");
    toile.width = 512;
    toile.height = 384;
    const g = toile.getContext("2d");
    const texture = new THREE.CanvasTexture(toile);
    tete.add(new THREE.Mesh(
        new THREE.SphereGeometry(1.436, 48, 32, Math.PI / 2 - 0.9, 1.8, Math.PI / 2 - 0.68, 1.4),
        new THREE.MeshBasicMaterial({map: texture, transparent: true, depthWrite: false})
    ));

    const LETTRES = [
        [198, 34, [[0, 1], [0, 0], [1, 1], [1, 0]]],
        [245, 54, [[0, 0], [0.25, 1], [0.5, 0.3], [0.75, 1], [1, 0]]],
        [312, 34, [[0, 0], [1, 0], [0.5, 0], [0.5, 1]]]
    ];

    function dessinerVisage(regard, ouvertureYeux, voix, t) {
        g.clearRect(0, 0, 512, 384);
        g.shadowColor = "#a58cff";
        g.shadowBlur = 28;
        g.fillStyle = g.strokeStyle = "#fff";
        [160, 352].forEach((x) => {
            g.beginPath();
            g.ellipse(x + regard.x * 14, 138 + regard.y * 10, 38, Math.max(4, 38 * ouvertureYeux), 0, 0, Math.PI * 2);
            g.fill();
        });
        g.shadowBlur = 14;
        g.lineWidth = 13;
        g.lineCap = g.lineJoin = "round";
        LETTRES.forEach(([x, largeur, points], i) => {
            const saut = voix * Math.sin(t * 18 + i * 1.9) * 13;
            const courbe = i === 1 ? 0 : -12;
            const etirement = 1 + voix * 0.35 * Math.abs(Math.sin(t * 13 + i));
            g.beginPath();
            points.forEach(([a, b], k) => {
                g[k ? "lineTo" : "moveTo"](x + a * largeur, 291 + courbe + saut + (b - 0.5) * 46 * etirement);
            });
            g.stroke();
        });
        if (voix > 0.02) {
            for (let i = 0; i < 13; i++) {
                const hauteur = 6 + Math.abs(Math.sin(t * 11 + i * 0.8)) * 26 * voix;
                g.fillRect(142 + i * 18, 358 - hauteur / 2, 8, hauteur);
            }
        }
        texture.needsUpdate = true;
    }

    // Cou, socle et anneau en orbite
    const cou = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.5, 32), noir);
    cou.position.y = -1.5;
    scene.add(cou);
    const socle = new THREE.Mesh(paveArrondi(2, 0.46, 1, 0.22), coque);
    socle.position.y = -1.92;
    scene.add(socle);
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.018, 10, 160), new THREE.MeshBasicMaterial({color: 0x7655ff}));
    anneau.position.y = -0.82;
    const satellite = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({color: 0xffffff}));
    satellite.position.x = 2.05;
    anneau.add(satellite);
    scene.add(anneau);

    // Niveau sonore : analyseur audio (Piper) ou niveau nul sinon
    let analyseur = null, donnees = null, niveau = 0;

    function niveauActuel() {
        if (!analyseur) return 0;
        analyseur.getByteTimeDomainData(donnees);
        let somme = 0;
        for (let i = 0; i < donnees.length; i++) somme += Math.abs(donnees[i] - 128);
        return Math.min(1, (somme / donnees.length) / 30);
    }

    // Souris : la tête suit le curseur ; après 3 s sans mouvement, elle regarde seule autour d'elle
    const souris = {x: 0, y: 0, instant: -Infinity};
    window.addEventListener("mousemove", (e) => {
        souris.x = e.clientX;
        souris.y = e.clientY;
        souris.instant = performance.now();
    });
    let survol = false;
    canvas.addEventListener("mouseenter", () => { survol = true; });
    canvas.addEventListener("mouseleave", () => { survol = false; });
    canvas.addEventListener("click", () => {
        const b = document.getElementById("btnEcouter");
        if (b && !b.hidden && !b.disabled) b.click();
    });

    const borne = (v) => Math.max(-1, Math.min(1, v));
    const horloge = new THREE.Clock();
    let prochainClignement = 2;

    function boucle() {
        requestAnimationFrame(boucle);
        const t = horloge.getElapsedTime();
        const r = canvas.getBoundingClientRect();
        const regard = performance.now() - souris.instant < 3000
            ? {
                x: borne((souris.x - (r.left + r.width / 2)) / window.innerWidth * 1.8),
                y: borne((souris.y - (r.top + r.height / 2)) / window.innerHeight * 1.8)
            }
            : {x: Math.sin(t * 0.7) * 0.8, y: Math.sin(t * 1.1) * 0.25};

        niveau += (niveauActuel() - niveau) * 0.35;

        // Tête : tourne vers le regard, hoche quand elle parle
        tete.rotation.y += (regard.x * 0.75 - tete.rotation.y) * 0.07;
        tete.rotation.x += (regard.y * 0.38 + niveau * Math.sin(t * 6) * 0.12 - tete.rotation.x) * 0.07;
        tete.rotation.z += (-regard.x * 0.09 - tete.rotation.z) * 0.05;
        tete.position.y = Math.sin(t * 1.6) * 0.045;
        const echelle = survol ? 1.05 : 1;
        tete.scale.setScalar(tete.scale.x + (echelle - tete.scale.x) * 0.1);

        // Clignement des yeux à intervalles irréguliers
        let ouvertureYeux = 1;
        if (t > prochainClignement) {
            ouvertureYeux = Math.min(1, Math.abs(t - prochainClignement - 0.09) / 0.09);
            if (t > prochainClignement + 0.18) prochainClignement = t + 2 + Math.random() * 3;
        }
        dessinerVisage(regard, ouvertureYeux, niveau, t);

        anneau.rotation.set(1.46 + Math.sin(t * 0.5) * 0.05, 0.08, t * 0.6);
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
        }
    };
})();
