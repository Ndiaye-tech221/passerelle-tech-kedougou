
(() => {
    "use strict";

    const clientPTK = window.ptkSupabase;

    // =====================================================
    // 1. CHARGER LA PRÉSENTATION DU CAMP
    // =====================================================

    async function chargerPresentationCamp() {
        const presentation = document.getElementById("camp-presentation");

        if (!presentation || !clientPTK) {
            console.error("Présentation ou connexion Supabase introuvable.");
            return;
        }

        const { data, error } = await clientPTK
            .from("contenus_pages")
            .select("contenu")
            .eq("page", "camp_technologique")
            .eq("cle", "camp_presentation")
            .eq("est_publie", true)
            .maybeSingle();

        if (error) {
            console.error("Erreur de chargement de la présentation :", error);
            return;
        }

        if (data?.contenu) {
            presentation.textContent = data.contenu;
        }
    }

    // =====================================================
    // 2. CRÉER UNE CARTE
    // =====================================================

    function creerCarteCamp(element, type, index) {
        const carte = document.createElement("article");

        carte.className = type === "module"
            ? "card module-card"
            : "card";

        if (type !== "pedagogie") {
            const icone = document.createElement("span");

            icone.className = type === "module"
                ? "module-icon"
                : "card-icon";

            icone.setAttribute("aria-hidden", "true");

            icone.textContent = type === "module"
                ? element.icone || "•"
                : element.icone || String(index + 1).padStart(2, "0");

            carte.appendChild(icone);
        }

        const titre = document.createElement("h3");
        titre.textContent = element.titre || "";

        const description = document.createElement("p");
        description.textContent = element.description || "";

        carte.append(titre, description);

        return carte;
    }

    // =====================================================
    // 3. CHARGER OBJECTIFS, MODULES ET PÉDAGOGIE
    // =====================================================

    async function chargerElementsCamp() {
        if (!clientPTK) {
            console.error("Connexion Supabase introuvable.");
            return;
        }

        const { data, error } = await clientPTK
            .from("elements_programme")
            .select("programme,type_element,titre,description,icone,ordre")
            .eq("programme", "camp_technologique")
            .eq("est_publie", true)
            .order("ordre", { ascending: true });

        if (error) {
            console.error("Erreur de chargement des éléments du Camp :", error);
            return;
        }

        if (!data || data.length === 0) {
            console.warn("Aucun élément publié pour le Camp technologique.");
            return;
        }

        const zones = {
            objectif: document.getElementById("camp-objectifs"),
            module: document.getElementById("camp-modules"),
            pedagogie: document.getElementById("camp-pedagogie")
        };

        const categories = {
            objectif: [],
            module: [],
            pedagogie: []
        };

        data.forEach(element => {
            if (categories[element.type_element]) {
                categories[element.type_element].push(element);
            }
        });

        Object.keys(categories).forEach(type => {
            const zone = zones[type];
            const elements = categories[type];

            if (!zone || elements.length === 0) return;

            zone.replaceChildren();

            elements.forEach((element, index) => {
                zone.appendChild(
                    creerCarteCamp(element, type, index)
                );
            });
        });

        console.log("Contenus pédagogiques du Camp chargés.");
    }

    // =====================================================
    // 4. LANCER LE CHARGEMENT
    // =====================================================

    async function chargerContenuCamp() {
        if (!clientPTK) {
            console.error("Configuration Supabase indisponible.");
            return;
        }

        await Promise.all([
            chargerPresentationCamp(),
            chargerElementsCamp()
        ]);
    }

    document.addEventListener("DOMContentLoaded", chargerContenuCamp);

})();
